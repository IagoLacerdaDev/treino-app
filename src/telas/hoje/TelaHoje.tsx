import {
  useExcecoes,
  useProgresso,
  chaveItem,
  contarProgresso,
} from '../../armazenamento/progresso';
import { BarraProgresso } from '../../componentes/BarraProgresso';
import { CartaoExercicio } from '../../componentes/CartaoExercicio';
import { Cronometro } from '../../componentes/Cronometro';
import { useDados } from '../../dados/contexto';
import { hojeISO } from '../../dados/datas';
import { ATIVIDADE_FICHAS } from '../../dados/schemas';
import { rotuloData } from '../../dominio/formato';
import { useTelaAcesa } from '../../dominio/telaAcesa';
import {
  exerciciosItem,
  idItem,
  planoDoDia,
  tituloItem,
  type ItemPlano,
} from '../../dominio/plano';
import { linkRota } from '../../rotas';

const temCarga = (item: ItemPlano) =>
  item.tipo === 'ficha' || (item.tipo === 'roteiro' && item.roteiro.atividade === ATIVIDADE_FICHAS);

export function TelaHoje({ data }: { data?: string }) {
  const iso = data ?? hojeISO();
  const dados = useDados();
  const [excecoes] = useExcecoes();
  const [progresso, atualizar] = useProgresso(iso);
  const { itens } = planoDoDia(dados, iso, excecoes);
  const { feitos, total } = contarProgresso(itens, progresso);
  useTelaAcesa(total > 0 && feitos < total);

  const marcar = (
    item: ItemPlano,
    nome: string,
    mudanca: { feito?: boolean; cargaKg?: number | undefined; trocado?: boolean },
  ) =>
    atualizar((p) => {
      const chave = chaveItem(item, nome);
      const atual = p.itens[chave] ?? { feito: false };
      return { ...p, itens: { ...p.itens, [chave]: { ...atual, ...mudanca } } };
    });

  return (
    <section className="space-y-5">
      <header>
        <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{rotuloData(iso)}</p>
        <h1 className="text-2xl font-bold">Treino de hoje</h1>
      </header>

      {total > 0 && <BarraProgresso feitos={feitos} total={total} />}

      {itens.map((item) => (
        <article key={idItem(item)} className="space-y-3">
          <h2 className="text-lg font-bold leading-tight">{tituloItem(item)}</h2>
          {item.tipo === 'roteiro' && item.roteiro.descricao && (
            <p className="text-sm text-zinc-700 dark:text-zinc-300">{item.roteiro.descricao}</p>
          )}
          {item.tipo === 'descanso' && (
            <p className="rounded-xl bg-sky-50 p-4 text-sky-900 dark:bg-sky-950 dark:text-sky-100">
              Hoje é dia de descanso. Recuperar também faz parte do treino.
            </p>
          )}
          {item.tipo === 'atividade' && (
            <p className="rounded-xl bg-amber-50 p-4 text-amber-900 dark:bg-amber-950 dark:text-amber-100">
              Hoje é dia de {tituloItem(item)}. Depois, registre como foi.
            </p>
          )}
          {exerciciosItem(item).length > 0 && (
            <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
              {exerciciosItem(item).map((ex) => {
                const salvo = progresso.itens[chaveItem(item, ex.nome)];
                return (
                  <CartaoExercicio
                    key={ex.nome}
                    exercicio={ex}
                    feito={salvo?.feito ?? false}
                    cargaKg={salvo?.cargaKg}
                    trocado={salvo?.trocado ?? false}
                    onTrocar={(trocado) => marcar(item, ex.nome, { trocado })}
                    comCarga={temCarga(item)}
                    onFeito={(feito) => marcar(item, ex.nome, { feito })}
                    onCarga={(cargaKg) => marcar(item, ex.nome, { cargaKg })}
                  />
                );
              })}
            </ul>
          )}
        </article>
      ))}

      <a
        href={linkRota('registrar')}
        className="flex min-h-12 items-center justify-center rounded-xl bg-emerald-700 px-4 font-semibold text-white active:bg-emerald-800 lg:max-w-sm"
      >
        Terminar e registrar o dia
      </a>
      {total > 0 && (
        <>
          <div className="h-16" aria-hidden="true" />
          <Cronometro />
        </>
      )}
    </section>
  );
}
