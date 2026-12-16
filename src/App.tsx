import brutos from 'virtual:dados';
import { ErroDados } from './componentes/ErroDados';
import { carregarDados, type Brutos } from './dados/carregar';
import { ProvedorDados } from './dados/contexto';

export default function App({ dados = brutos }: { dados?: Brutos }) {
  const resultado = carregarDados(dados);
  if (!resultado.ok) return <ErroDados erros={resultado.erros} />;
  return (
    <ProvedorDados dados={resultado.dados}>
      <main className="min-h-dvh p-4">
        <h1 className="text-2xl font-bold">Treino</h1>
      </main>
    </ProvedorDados>
  );
}
