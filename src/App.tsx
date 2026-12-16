import brutos from 'virtual:dados';
import { useMemo } from 'react';
import { BarraInferior } from './componentes/BarraInferior';
import { ErroDados } from './componentes/ErroDados';
import { carregarDados, type Brutos } from './dados/carregar';
import { ProvedorDados } from './dados/contexto';
import { useRota, type Rota } from './rotas';
import { TelaHoje } from './telas/hoje/TelaHoje';

function Tela({ rota }: { rota: Rota }) {
  switch (rota) {
    case 'hoje':
      return <TelaHoje />;
    default:
      return <h1 className="text-2xl font-bold">Em breve</h1>;
  }
}

export default function App({ dados = brutos }: { dados?: Brutos }) {
  const resultado = useMemo(() => carregarDados(dados), [dados]);
  const rota = useRota();
  if (!resultado.ok) return <ErroDados erros={resultado.erros} />;
  return (
    <ProvedorDados dados={resultado.dados}>
      <main className="mx-auto min-h-dvh max-w-xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28">
        <Tela rota={rota} />
      </main>
      <BarraInferior atual={rota} />
    </ProvedorDados>
  );
}
