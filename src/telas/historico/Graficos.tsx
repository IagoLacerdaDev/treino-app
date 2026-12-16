import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { useEffect, useState, type ReactNode } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { useDados } from '../../dados/contexto';
import { normalizar } from '../../dados/erros';
import { formatarDataBR, formatarNumeroBR } from '../../dados/texto';
import { porSemana, serieDePeso } from '../../dominio/estatisticas';
import { temaAtual, type Tema } from './cores';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
);

const MAX_SERIES = 8;
const curta = (iso: string) => formatarDataBR(iso).slice(0, 5);

function useTema(): Tema {
  const [tema, setTema] = useState(temaAtual);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const mudar = () => setTema(temaAtual());
    mq?.addEventListener('change', mudar);
    return () => mq?.removeEventListener('change', mudar);
  }, []);
  return tema;
}

function opcoesBase(tema: Tema, unidade: string, legenda = false): ChartOptions<'bar' | 'line'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: legenda,
        position: 'bottom',
        labels: {
          color: tema.texto,
          boxWidth: 12,
          boxHeight: 12,
          useBorderRadius: true,
          borderRadius: 3,
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) =>
            `${ctx.dataset.label ? `${ctx.dataset.label}: ` : ''}${
              ctx.parsed.y === null ? 'sem dado' : `${formatarNumeroBR(ctx.parsed.y)} ${unidade}`
            }`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: tema.textoSecundario, maxRotation: 0, autoSkipPadding: 12 },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: { color: tema.textoSecundario, precision: 0 },
        grid: { color: tema.grade },
        border: { display: false },
      },
    },
  };
}

function Cartao({
  titulo,
  nota,
  children,
}: {
  titulo: string;
  nota?: string;
  children: ReactNode;
}) {
  return (
    <figure className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <figcaption className="mb-2 text-sm font-semibold">{titulo}</figcaption>
      <div className="h-48">{children}</div>
      {nota && <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{nota}</p>}
    </figure>
  );
}

export function Graficos() {
  const { historico, atividades } = useDados();
  const tema = useTema();
  const semanas = porSemana(historico);
  const rotulos = semanas.map((s) => curta(s.semana));
  const pesos = serieDePeso(historico);

  // atividades na ordem de atividades.json; a cor acompanha a atividade
  const presentes = new Set(semanas.flatMap((s) => Object.keys(s.porAtividade)));
  const ordem = atividades.map((a) => a.nome).filter((n) => presentes.has(n));
  const extras = [...presentes].filter((n) => !ordem.includes(n));
  const todas = [...ordem, ...extras];
  const visiveis = todas.length > MAX_SERIES ? todas.slice(0, MAX_SERIES - 1) : todas;
  const dobradas = todas.filter((n) => !visiveis.includes(n));
  const corDe = (nome: string) => {
    const i = atividades.findIndex((a) => normalizar(a.nome) === normalizar(nome));
    return tema.serie[
      i >= 0 && i < tema.serie.length ? i : visiveis.indexOf(nome) % tema.serie.length
    ]!;
  };
  const barra = { borderRadius: 4, borderSkipped: 'start' as const, maxBarThickness: 28 };
  const empilhado = opcoesBase(tema, 'treino(s)', true) as ChartOptions<'bar'>;
  empilhado.scales = {
    x: { ...empilhado.scales!.x, stacked: true },
    y: { ...empilhado.scales!.y, stacked: true },
  };
  const semDoses = semanas.filter((s) => s.doses === null).map((s) => curta(s.semana));

  return (
    <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
      <Cartao titulo="Peso (kg)">
        <Line
          aria-label="Gráfico de peso ao longo do tempo"
          data={{
            labels: pesos.map((p) => curta(p.data)),
            datasets: [
              {
                label: 'Peso',
                data: pesos.map((p) => p.peso),
                borderColor: tema.serie[0],
                backgroundColor: tema.serie[0],
                borderWidth: 2,
                pointRadius: 4,
                pointBorderColor: tema.superficie,
                pointBorderWidth: 2,
                tension: 0.2,
              },
            ],
          }}
          options={
            {
              ...opcoesBase(tema, 'kg'),
              scales: {
                ...opcoesBase(tema, 'kg').scales,
                y: {
                  ...opcoesBase(tema, 'kg').scales!.y,
                  beginAtZero: false,
                  ticks: { color: tema.textoSecundario },
                },
              },
            } as ChartOptions<'line'>
          }
        />
      </Cartao>
      <Cartao titulo="Treinos por semana, por atividade">
        <Bar
          aria-label="Gráfico de treinos por semana, por atividade"
          data={{
            labels: rotulos,
            datasets: [
              ...visiveis.map((nome) => ({
                label: nome,
                data: semanas.map((s) => s.porAtividade[nome] ?? 0),
                backgroundColor: corDe(nome),
                borderColor: tema.superficie,
                borderWidth: { top: 2 },
                ...barra,
                borderRadius: 0,
              })),
              ...(dobradas.length > 0
                ? [
                    {
                      label: 'Outras',
                      data: semanas.map((s) =>
                        dobradas.reduce((t, n) => t + (s.porAtividade[n] ?? 0), 0),
                      ),
                      backgroundColor: tema.outros,
                      borderColor: tema.superficie,
                      borderWidth: { top: 2 },
                    },
                  ]
                : []),
            ],
          }}
          options={empilhado}
        />
      </Cartao>
      <Cartao titulo="Km corridos por semana">
        <Bar
          aria-label="Gráfico de km por semana"
          data={{
            labels: rotulos,
            datasets: [
              {
                label: 'Km',
                data: semanas.map((s) => s.km),
                backgroundColor: tema.serie[0],
                ...barra,
              },
            ],
          }}
          options={opcoesBase(tema, 'km') as ChartOptions<'bar'>}
        />
      </Cartao>
      <Cartao
        titulo="Doses de álcool por semana"
        nota={
          semDoses.length === 0
            ? undefined
            : `Sem dado ${semDoses.length === 1 ? 'na semana' : 'nas semanas'} de ${semDoses.join(', ')}.`
        }
      >
        <Bar
          aria-label="Gráfico de doses de álcool por semana"
          data={{
            labels: rotulos,
            datasets: [
              {
                label: 'Doses',
                data: semanas.map((s) => s.doses),
                backgroundColor: tema.serie[1],
                ...barra,
              },
            ],
          }}
          options={opcoesBase(tema, 'dose(s)') as ChartOptions<'bar'>}
        />
      </Cartao>
    </div>
  );
}
