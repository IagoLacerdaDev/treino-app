import { describe, expect, test } from 'vitest';
import { carregarDados, type Brutos, type Midia } from './carregar';

const CAB = 'Exercício;Séries x repetições;Alternativa;Dicas de execução';

function brutos(sobrescrever: Partial<Brutos> = {}): Brutos {
  return {
    'fichas.csv': ['Ficha A (segunda): pernas', CAB, 'Leg press;2 x 12;;'].join('\n'),
    'historico.csv': [
      'Data;Atividade;Detalhes',
      '14/12/2026;Musculação;Ficha A',
      '15/12/2026;Descanso;',
    ].join('\n'),
    'semana.json': JSON.stringify({
      dias: {
        segunda: 'A',
        terca: 'futevolei',
        quarta: 'descanso',
        quinta: ['corrida', 'futevolei'],
        sexta: 'A',
        sabado: 'descanso',
        domingo: 'descanso',
      },
      excecoes: { '2026-12-16': 'avulso' },
    }),
    'roteiros.json': JSON.stringify([
      {
        id: 'futevolei-aquecimento',
        titulo: 'Futevôlei',
        atividade: 'futevolei',
        exercicios: [{ nome: 'Trote', seriesReps: '5 min' }],
      },
      {
        id: 'avulso',
        titulo: 'Pernas',
        atividade: 'musculacao',
        exercicios: [{ nome: 'Agachamento', seriesReps: '3 x 10' }],
      },
    ]),
    'atividades.json': JSON.stringify([
      { id: 'musculacao', nome: 'Musculação' },
      { id: 'corrida', nome: 'Corrida' },
      { id: 'futevolei', nome: 'Futevôlei', roteiro: 'futevolei-aquecimento' },
    ]),
    ...sobrescrever,
  };
}

describe('carregarDados', () => {
  test('dados válidos', () => {
    const r = carregarDados(brutos());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.dados.fichas).toHaveLength(1);
    expect(r.dados.historico).toHaveLength(2);
    expect(r.dados.semana.dias.quinta).toEqual(['corrida', 'futevolei']);
  });

  test('semana apontando para id inexistente', () => {
    const semana = JSON.parse(brutos()['semana.json']);
    semana.dias.segunda = 'Z';
    const r = carregarDados(brutos({ 'semana.json': JSON.stringify(semana) }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erros).toContainEqual(
      expect.objectContaining({ arquivo: 'semana.json', campo: 'dias.segunda' }),
    );
  });

  test('ciclo de semanas: valida os ids de cada semana e exige pelo menos uma', () => {
    const semana = JSON.parse(brutos()['semana.json']);
    semana.ciclo = { inicio: '2027-01-04', semanas: [{ quinta: 'corrida' }, { terca: 'Z' }] };
    const r = carregarDados(brutos({ 'semana.json': JSON.stringify(semana) }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erros).toContainEqual(
      expect.objectContaining({ arquivo: 'semana.json', campo: 'ciclo.semanas.1.terca' }),
    );

    semana.ciclo.semanas = [];
    const vazio = carregarDados(brutos({ 'semana.json': JSON.stringify(semana) }));
    expect(vazio.ok).toBe(false);
  });

  test('JSON quebrado cita o arquivo', () => {
    const r = carregarDados(brutos({ 'roteiros.json': '[{' }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erros[0]).toMatchObject({ arquivo: 'roteiros.json' });
  });

  test('campo obrigatório ausente no JSON vira erro com o caminho', () => {
    const r = carregarDados(brutos({ 'atividades.json': JSON.stringify([{ id: 'musculacao' }]) }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erros).toContainEqual(
      expect.objectContaining({ arquivo: 'atividades.json', campo: '0.nome' }),
    );
  });

  test('ids repetidos entre fichas, roteiros e atividades', () => {
    const atividades = JSON.parse(brutos()['atividades.json']);
    atividades.push({ id: 'A', nome: 'Outra' });
    const r = carregarDados(brutos({ 'atividades.json': JSON.stringify(atividades) }));
    expect(r.ok).toBe(false);
  });

  test('exige a atividade musculacao e proíbe o id reservado descanso', () => {
    const r1 = carregarDados(
      brutos({
        'atividades.json': JSON.stringify([
          { id: 'corrida', nome: 'Corrida' },
          { id: 'futevolei', nome: 'Futevôlei' },
        ]),
      }),
    );
    expect(r1.ok).toBe(false);
    const atividades = JSON.parse(brutos()['atividades.json']);
    atividades.push({ id: 'descanso', nome: 'Descanso' });
    expect(carregarDados(brutos({ 'atividades.json': JSON.stringify(atividades) })).ok).toBe(false);
  });

  test('atividade do histórico precisa existir (sem diferenciar acento e caixa)', () => {
    const ok = carregarDados(
      brutos({ 'historico.csv': 'Data;Atividade\n01/12/2026;musculacao\n02/12/2026;FUTEVOLEI' }),
    );
    expect(ok.ok).toBe(true);
    const r = carregarDados(brutos({ 'historico.csv': 'Data;Atividade\n01/12/2026;Natação' }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erros[0]).toMatchObject({ arquivo: 'historico.csv', linha: 2, campo: 'Atividade' });
  });

  test('usa o nome oficial da atividade mesmo se o CSV vier sem acento', () => {
    const r = carregarDados(
      brutos({
        'historico.csv':
          'Data;Atividade\n01/12/2026;musculacao\n02/12/2026;FUTEVOLEI\n03/12/2026;descanso',
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.dados.historico.map((h) => h.atividade)).toEqual([
      'Musculação',
      'Futevôlei',
      'Descanso',
    ]);
  });

  test('exercício repetido num roteiro vira erro', () => {
    const roteiros = JSON.parse(brutos()['roteiros.json']);
    roteiros[1].exercicios.push({ nome: 'Agachamento', seriesReps: '1 x 1' });
    const r = carregarDados(brutos({ 'roteiros.json': JSON.stringify(roteiros) }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erros[0]).toMatchObject({ arquivo: 'roteiros.json', campo: '1.exercicios' });
  });

  test('roteiro de atividade inexistente', () => {
    const roteiros = JSON.parse(brutos()['roteiros.json']);
    roteiros[0].atividade = 'natacao';
    const r = carregarDados(brutos({ 'roteiros.json': JSON.stringify(roteiros) }));
    expect(r.ok).toBe(false);
  });
  describe('imagens dos exercícios', () => {
    const CAB_IMG = `${CAB};Imagem`;
    const fichaComImagem = (arquivo: string) =>
      ['Ficha A (segunda): pernas', CAB_IMG, `Leg press;2 x 12;;;${arquivo}`].join('\n');
    const midia: Midia = {
      urls: { 'leg-press-1.svg': '/imagens/leg-press-1.svg' },
      creditos: { 'leg-press-1.svg': 'Everkinetic, CC BY-SA 4.0' },
    };

    test('imagem que existe na pasta: ok, e a mídia segue junto com os dados', () => {
      const r = carregarDados(brutos({ 'fichas.csv': fichaComImagem('leg-press-1.svg') }), midia);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.dados.fichas[0]!.exercicios[0]!.imagens).toEqual(['leg-press-1.svg']);
      expect(r.dados.midia).toEqual(midia);
    });

    test('ficha citando imagem que não está na pasta vira erro', () => {
      const r = carregarDados(brutos({ 'fichas.csv': fichaComImagem('leg-pres-1.svg') }), midia);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.erros).toContainEqual({
        arquivo: 'fichas.csv',
        campo: 'Imagem',
        mensagem: 'Ficha A, "Leg press": a imagem "leg-pres-1.svg" não está na pasta imagens.',
      });
    });

    test('roteiro citando imagem que não está na pasta vira erro', () => {
      const roteiros = JSON.parse(brutos()['roteiros.json']);
      roteiros[1].exercicios[0].imagens = ['agachamento.gif'];
      const r = carregarDados(brutos({ 'roteiros.json': JSON.stringify(roteiros) }), midia);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.erros).toContainEqual({
        arquivo: 'roteiros.json',
        campo: '1.exercicios.0.imagens',
        mensagem: 'A imagem "agachamento.gif" não está na pasta imagens.',
      });
    });
  });
});
