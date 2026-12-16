import { useId, useState } from 'react';
import {
  contarProgresso,
  useExcecoes,
  useProgresso,
  type ProgressoDia,
} from '../../armazenamento/progresso';
import { CampoNumero } from '../../componentes/CampoNumero';
import { useDados } from '../../dados/contexto';
import { hojeISO, somarDias } from '../../dados/datas';
import { rotuloData } from '../../dominio/formato';
import { idItem, planoDoDia, tituloItem, type ItemPlano } from '../../dominio/plano';
import {
  itemFeito,
  itensNaoFeitos,
  medidasDoItem,
  montarRegistros,
  paraAssistente,
  paraCsv,
  paraTexto,
  paraTsv,
  type MedidasItem,
} from '../../dominio/resumo';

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
const CARTAO =
  'space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900';
const LINK =
  'min-h-11 rounded-lg px-2 text-sm font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950';

type Extra = NonNullable<ProgressoDia['extras']>[number];

function Passo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">{titulo}</h2>
      {children}
    </section>
  );
}

function CaixaFiz({
  rotulo,
  marcado,
  onMudar,
}: {
  rotulo: string;
  marcado: boolean;
  onMudar: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
      <input
        type="checkbox"
        checked={marcado}
        onChange={(e) => onMudar(e.target.checked)}
        aria-label={`Fiz: ${rotulo}`}
        className="h-11 w-11 shrink-0 cursor-pointer accent-emerald-600"
      />
      Fiz
    </label>
  );
}

function CartaoTreino({
  item,
  feito,
  medidas,
  marcados,
  onMudar,
}: {
  item: ItemPlano;
  feito: boolean;
  medidas: MedidasItem;
  marcados?: { feitos: number; total: number };
  onMudar: (m: MedidasItem) => void;
}) {
  const titulo = tituloItem(item);
  return (
    <fieldset className={CARTAO}>
      <legend className="sr-only">{titulo}</legend>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p aria-hidden="true" className="font-semibold leading-snug">
            {titulo}
          </p>
          {marcados && marcados.total > 0 && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {marcados.feitos} de {marcados.total} exercícios marcados na tela Hoje
            </p>
          )}
        </div>
        <CaixaFiz
          rotulo={titulo}
          marcado={feito}
          onMudar={(v) => onMudar({ ...medidas, feito: v })}
        />
      </div>
      {feito && (
        <div className="grid grid-cols-2 gap-3">
          <CampoNumero
            rotulo="Duração (min)"
            valor={medidas.duracaoMin}
            onMudar={(n) => onMudar({ ...medidas, feito: true, duracaoMin: n })}
          />
          {item.tipo !== 'ficha' && (
            <CampoNumero
              rotulo="Distância (km)"
              valor={medidas.distanciaKm}
              onMudar={(n) => onMudar({ ...medidas, feito: true, distanciaKm: n })}
            />
          )}
        </div>
      )}
    </fieldset>
  );
}

function CartaoExtra({
  extra,
  onMudar,
  onRemover,
}: {
  extra: Extra;
  onMudar: (e: Extra) => void;
  onRemover: () => void;
}) {
  const { atividades } = useDados();
  const idSelect = useId();
  return (
    <fieldset className={CARTAO}>
      <legend className="sr-only">Outra atividade</legend>
      <div className="flex items-end gap-2">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor={idSelect} className="text-sm font-medium">
            Atividade
          </label>
          <select
            id={idSelect}
            value={extra.atividade}
            onChange={(e) => onMudar({ ...extra, atividade: e.target.value })}
            className="h-12 rounded-xl border border-zinc-300 bg-white px-3 text-base dark:border-zinc-700 dark:bg-zinc-900"
          >
            {atividades.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        </div>
        <button type="button" onClick={onRemover} className={LINK}>
          Remover
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <CampoNumero
          rotulo="Duração (min)"
          valor={extra.duracaoMin}
          onMudar={(n) => onMudar({ ...extra, duracaoMin: n })}
        />
        <CampoNumero
          rotulo="Distância (km)"
          valor={extra.distanciaKm}
          onMudar={(n) => onMudar({ ...extra, distanciaKm: n })}
        />
      </div>
    </fieldset>
  );
}

function OpcaoSalvar({
  rotulo,
  ajuda,
  estilo,
  onClick,
}: {
  rotulo: string;
  ajuda: string;
  estilo: string;
  onClick: () => void;
}) {
  return (
    <div className="space-y-1">
      <button type="button" className={`${BOTAO} ${estilo}`} onClick={onClick}>
        {rotulo}
      </button>
      <p className="px-1 text-sm text-zinc-600 dark:text-zinc-400">{ajuda}</p>
    </div>
  );
}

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
  const treinos = itens.filter((i) => i.tipo !== 'descanso');
  const extras = progresso.extras ?? [];
  const regs = montarRegistros(dados, iso, itens, progresso);
  const texto = paraTexto(regs);
  const naoFeitos = itensNaoFeitos(itens, progresso);

  const mudar = (campo: 'pesoKg' | 'alcoolDoses') => (n: number | undefined) =>
    atualizar((p) => ({ ...p, [campo]: n }));
  const mudarMedidas = (item: ItemPlano, m: MedidasItem) =>
    atualizar((p) => ({ ...p, medidas: { ...p.medidas, [idItem(item)]: m } }));
  const mudarExtras = (f: (lista: Extra[]) => Extra[]) =>
    atualizar((p) => ({ ...p, extras: f(p.extras ?? []) }));
  const avisar = (msg: string) => {
    setAviso(msg);
    setTimeout(() => setAviso(''), 3000);
  };
  const copiarEAvisar = async (conteudo: string, ok: string) =>
    avisar((await copiar(conteudo)) ? ok : 'Não foi possível copiar');
  const atividadePadrao =
    dados.atividades.find((a) => a.id === 'corrida')?.id ?? dados.atividades[0]!.id;

  return (
    <section className="space-y-6 lg:max-w-2xl">
      <header className="space-y-3">
        <div>
          <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{rotuloData(iso)}</p>
          <h1 className="text-2xl font-bold">Registrar o dia</h1>
        </div>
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
      </header>

      <div key={iso} className="space-y-6">
        <Passo titulo="1. O que você fez">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Marque <strong>Fiz</strong> em cada treino feito. Corrida, futevôlei e outros: informe a
            duração e, se tiver, a distância.
          </p>
          {treinos.length === 0 && extras.length === 0 && (
            <p className="rounded-xl bg-sky-50 p-3 text-sm text-sky-900 dark:bg-sky-950 dark:text-sky-100">
              Dia de descanso. Se treinou mesmo assim, use o botão abaixo.
            </p>
          )}
          {treinos.map((item) => (
            <CartaoTreino
              key={idItem(item)}
              item={item}
              feito={itemFeito(itens, item, progresso)}
              medidas={medidasDoItem(itens, item, progresso)}
              marcados={
                item.tipo === 'ficha' || item.tipo === 'roteiro'
                  ? contarProgresso([item], progresso)
                  : undefined
              }
              onMudar={(m) => mudarMedidas(item, m)}
            />
          ))}
          {extras.map((extra, k) => (
            <CartaoExtra
              key={k}
              extra={extra}
              onMudar={(novo) => mudarExtras((l) => l.map((e, j) => (j === k ? novo : e)))}
              onRemover={() => mudarExtras((l) => l.filter((_, j) => j !== k))}
            />
          ))}
          <button
            type="button"
            onClick={() => mudarExtras((l) => [...l, { atividade: atividadePadrao }])}
            className={`${BOTAO} border border-dashed border-zinc-300 text-sm dark:border-zinc-700`}
          >
            + Fiz outra atividade (fora do plano)
          </button>
          {naoFeitos.length > 0 && (
            <p
              role="note"
              className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"
            >
              Sem <strong>Fiz</strong>: {naoFeitos.map(tituloItem).join(' + ')}. Fica fora do
              registro, para não contar como treino.
            </p>
          )}
        </Passo>

        <Passo titulo="2. Como você está">
          <div className="grid grid-cols-2 gap-3">
            <CampoNumero rotulo="Peso (kg)" valor={progresso.pesoKg} onMudar={mudar('pesoKg')} />
            <CampoNumero
              rotulo="Álcool (doses)"
              valor={progresso.alcoolDoses}
              onMudar={mudar('alcoolDoses')}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={idObs} className="text-sm font-medium">
              Observações
            </label>
            <textarea
              id={idObs}
              rows={3}
              placeholder="Como foi, dores, sono, alimentação..."
              value={progresso.observacoes ?? ''}
              onChange={(e) =>
                atualizar((p) => ({ ...p, observacoes: e.target.value || undefined }))
              }
              className="rounded-xl border border-zinc-300 bg-white p-3 text-base dark:border-zinc-700 dark:bg-zinc-900"
            />
          </div>
        </Passo>
      </div>

      <Passo titulo="3. Salvar no histórico">
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          O app não grava no histórico sozinho (não tem servidor). Confira o resumo e leve o
          registro para o arquivo <code>historico.csv</code> do seu repositório privado por um
          destes caminhos:
        </p>
        <pre
          data-testid="resumo-texto"
          className="whitespace-pre-wrap rounded-xl border border-zinc-200 bg-white p-3 font-sans text-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          {texto}
        </pre>
        <div className="space-y-3">
          <OpcaoSalvar
            rotulo="Copiar para o Claude"
            ajuda="Cole numa conversa com o Claude que tenha acesso ao seu repositório privado. Ele adiciona as linhas ao data/historico.csv e publica."
            estilo="bg-emerald-700 text-white active:bg-emerald-800"
            onClick={() =>
              copiarEAvisar(paraAssistente(regs), 'Copiado: cole na conversa com o Claude')
            }
          />
          <OpcaoSalvar
            rotulo="Copiar linha para a planilha"
            ajuda="Cole na primeira célula vazia da coluna Data, na aba Treinos. Depois salve a aba como data/historico.csv."
            estilo="bg-zinc-200 active:bg-zinc-300 dark:bg-zinc-800 dark:active:bg-zinc-700"
            onClick={() =>
              copiarEAvisar(paraTsv(regs), 'Copiado: cole na primeira célula vazia da coluna Data')
            }
          />
          <OpcaoSalvar
            rotulo="Baixar CSV"
            ajuda="Arquivo com as linhas do dia, para juntar ao historico.csv no computador."
            estilo="border border-zinc-300 dark:border-zinc-700"
            onClick={() => baixar(`treino-${iso}.csv`, paraCsv(regs))}
          />
          <OpcaoSalvar
            rotulo="Copiar resumo"
            ajuda="Só o texto acima, para mandar a alguém (WhatsApp, por exemplo)."
            estilo="border border-zinc-300 dark:border-zinc-700"
            onClick={() => copiarEAvisar(texto, 'Copiado')}
          />
          <p role="status" aria-live="polite" className="min-h-6 text-center text-sm font-medium">
            {aviso}
          </p>
        </div>
        <p className="rounded-xl bg-zinc-100 p-3 text-sm text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          Depois de atualizar o <code>historico.csv</code> (pela planilha ou pelo CSV), faça commit
          e push do repositório privado. Em uns 2 minutos o site publica e a tela Histórico mostra o
          dia. O que você marcou aqui fica salvo neste aparelho, então dá para voltar e copiar de
          novo.
        </p>
      </Passo>
    </section>
  );
}
