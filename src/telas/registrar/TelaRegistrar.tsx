import { useId, useState } from 'react';
import { useExcecoes, useProgresso, type ProgressoDia } from '../../armazenamento/progresso';
import { CampoNumero } from '../../componentes/CampoNumero';
import { useDados } from '../../dados/contexto';
import { hojeISO, somarDias } from '../../dados/datas';
import { rotuloData } from '../../dominio/formato';
import { planoDoDia, tituloItem } from '../../dominio/plano';
import { itensNaoFeitos, montarRegistros, paraCsv, paraTexto, paraTsv } from '../../dominio/resumo';

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = texto;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

function baixar(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const BOTAO = 'flex min-h-12 w-full items-center justify-center rounded-xl px-4 font-semibold';

export function TelaRegistrar({ data }: { data?: string }) {
  const hoje = data ?? hojeISO();
  const [diaEscolhido, setDiaEscolhido] = useState<'hoje' | 'ontem'>('hoje');
  const iso = diaEscolhido === 'ontem' ? somarDias(hoje, -1) : hoje;
  const dados = useDados();
  const [excecoes] = useExcecoes();
  const [progresso, atualizar] = useProgresso(iso);
  const [aviso, setAviso] = useState('');
  const idObs = useId();
  const { itens } = planoDoDia(dados, iso, excecoes);
  const regs = montarRegistros(dados, iso, itens, progresso);
  const texto = paraTexto(regs);
  const naoFeitos = itensNaoFeitos(itens, progresso);
  const temMedidas = itens.some((i) => i.tipo === 'roteiro' || i.tipo === 'atividade');

  const mudar =
    (campo: keyof Omit<ProgressoDia, 'itens' | 'observacoes'>) => (n: number | undefined) =>
      atualizar((p) => ({ ...p, [campo]: n }));
  const avisar = (msg: string) => {
    setAviso(msg);
    setTimeout(() => setAviso(''), 2500);
  };

  return (
    <section className="space-y-4 lg:max-w-2xl">
      <header>
        <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{rotuloData(iso)}</p>
        <h1 className="text-2xl font-bold">Registrar o dia</h1>
      </header>

      <div role="group" aria-label="Dia do registro" className="grid grid-cols-2 gap-2">
        {(['hoje', 'ontem'] as const).map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={diaEscolhido === d}
            onClick={() => setDiaEscolhido(d)}
            className="min-h-11 rounded-xl border border-zinc-300 font-semibold aria-pressed:border-emerald-600 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-800 dark:border-zinc-700 dark:aria-pressed:border-emerald-500 dark:aria-pressed:bg-emerald-950 dark:aria-pressed:text-emerald-200"
          >
            {d === 'hoje' ? 'Hoje' : 'Ontem'}
          </button>
        ))}
      </div>

      <div key={iso} className="grid grid-cols-2 gap-3">
        <CampoNumero rotulo="Peso (kg)" valor={progresso.pesoKg} onMudar={mudar('pesoKg')} />
        <CampoNumero
          rotulo="Álcool (doses)"
          valor={progresso.alcoolDoses}
          onMudar={mudar('alcoolDoses')}
        />
        {temMedidas && (
          <>
            <CampoNumero
              rotulo="Duração (min)"
              valor={progresso.duracaoMin}
              onMudar={mudar('duracaoMin')}
            />
            <CampoNumero
              rotulo="Distância (km)"
              valor={progresso.distanciaKm}
              onMudar={mudar('distanciaKm')}
            />
          </>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={idObs} className="text-sm font-medium">
          Observações
        </label>
        <textarea
          id={idObs}
          rows={3}
          value={progresso.observacoes ?? ''}
          onChange={(e) => atualizar((p) => ({ ...p, observacoes: e.target.value || undefined }))}
          className="rounded-xl border border-zinc-300 bg-white p-3 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      {naoFeitos.length > 0 && (
        <p
          role="note"
          className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"
        >
          Nada marcado em {naoFeitos.map(tituloItem).join(' + ')}. Fica fora do registro, para não
          contar como treino. Se você fez, marque os exercícios na tela Hoje
          {naoFeitos.some((i) => i.tipo === 'roteiro') ? ' ou informe a duração' : ''}.
        </p>
      )}

      <h2 className="text-lg font-bold">Resumo</h2>
      <pre
        data-testid="resumo-texto"
        className="whitespace-pre-wrap rounded-xl border border-zinc-200 bg-white p-3 font-sans text-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        {texto}
      </pre>

      <div className="space-y-2">
        <button
          type="button"
          className={`${BOTAO} bg-emerald-700 text-white active:bg-emerald-800`}
          onClick={async () =>
            avisar((await copiar(texto)) ? 'Copiado' : 'Não foi possível copiar')
          }
        >
          Copiar texto
        </button>
        <button
          type="button"
          className={`${BOTAO} bg-zinc-200 active:bg-zinc-300 dark:bg-zinc-800 dark:active:bg-zinc-700`}
          onClick={async () =>
            avisar(
              (await copiar(paraTsv(regs)))
                ? 'Copiado: cole na primeira célula vazia da coluna Data'
                : 'Não foi possível copiar',
            )
          }
        >
          Copiar linha para a planilha
        </button>
        <button
          type="button"
          className={`${BOTAO} border border-zinc-300 dark:border-zinc-700`}
          onClick={() => baixar(`treino-${iso}.csv`, paraCsv(regs))}
        >
          Baixar CSV
        </button>
        <p role="status" aria-live="polite" className="min-h-6 text-center text-sm font-medium">
          {aviso}
        </p>
      </div>
    </section>
  );
}
