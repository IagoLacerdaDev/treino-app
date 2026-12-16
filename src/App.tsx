import brutos, { midia as midiaDados } from 'virtual:dados';
import { useMemo } from 'react';
import { BarraInferior } from './componentes/BarraInferior';
import { ErroDados } from './componentes/ErroDados';
import { carregarDados, type Brutos, type Midia } from './dados/carregar';
import { ProvedorDados } from './dados/contexto';
import { useHoje } from './dados/useHoje';
import { useRota, type Rota } from './rotas';
import { TelaFichas } from './telas/fichas/TelaFichas';
import { TelaHistorico } from './telas/historico/TelaHistorico';
import { TelaHoje } from './telas/hoje/TelaHoje';
import { TelaRegistrar } from './telas/registrar/TelaRegistrar';
import { TelaSemana } from './telas/semana/TelaSemana';

function Tela({ rota, hoje }: { rota: Rota; hoje: string }) {
  switch (rota) {
    case 'hoje':
      return <TelaHoje key={hoje} data={hoje} />;
    case 'semana':
      return <TelaSemana key={hoje} hoje={hoje} />;
    case 'fichas':
      return <TelaFichas />;
    case 'historico':
      return <TelaHistorico />;
    case 'registrar':
      return <TelaRegistrar key={hoje} data={hoje} />;
  }
}

export default function App({
  dados = brutos,
  midia = midiaDados,
}: {
  dados?: Brutos;
  midia?: Midia;
}) {
  const resultado = useMemo(() => carregarDados(dados, midia), [dados, midia]);
  const rota = useRota();
  const hoje = useHoje();
  if (!resultado.ok) return <ErroDados erros={resultado.erros} />;
  return (
    <ProvedorDados dados={resultado.dados}>
      <main className="mx-auto min-h-dvh max-w-xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28 lg:ml-56 lg:max-w-none lg:px-10 lg:pt-8 lg:pb-24">
        <div className="lg:mx-auto lg:max-w-6xl">
          <Tela rota={rota} hoje={hoje} />
        </div>
      </main>
      <BarraInferior atual={rota} />
    </ProvedorDados>
  );
}
