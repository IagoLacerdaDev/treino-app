import { describe, expect, test } from 'vitest';
import { chaveItem, type ProgressoDia } from '../armazenamento/progresso';
import { dadosTeste } from '../teste/dados';
import { planoDoDia } from './plano';
import { COLUNAS_TREINOS, montarRegistros, paraCsv, paraTexto, paraTsv } from './resumo';

const dados = dadosTeste();

function fichaB(): ProgressoDia {
  // 2026-12-16 é quarta: Ficha B (6 exercícios)
  const item = planoDoDia(dados, '2026-12-16', {}).itens[0]!;
  return {
    itens: {
      [chaveItem(item, 'Puxada frontal')]: { feito: true, cargaKg: 45 },
      [chaveItem(item, 'Remada baixa')]: { feito: true },
      [chaveItem(item, 'Rosca direta')]: { feito: false, cargaKg: 10 },
    },
    pesoKg: 88.4,
    alcoolDoses: 0,
    observacoes: 'Treino bom; ombro ok',
  };
}

describe('montarRegistros', () => {
  test('ficha com feitos, cargas e não marcados', () => {
    const [reg] = montarRegistros(
      dados,
      '2026-12-16',
      planoDoDia(dados, '2026-12-16', {}).itens,
      fichaB(),
    );
    expect(reg).toEqual({
      data: '2026-12-16',
      atividade: 'Musculação',
      detalhes: 'Ficha B: costas, bíceps e cardio: Puxada frontal 45 kg, Remada baixa',
      pesoKg: 88.4,
      alcoolDoses: 0,
      observacoes:
        'Treino bom; ombro ok. Não marcados: Aquecimento: elíptico leve, Rosca direta, Abdominal na máquina, Cardio: bicicleta',
    });
  });

  test('dois treinos no dia viram dois registros e o peso vai só no primeiro', () => {
    const itens = planoDoDia(dados, '2026-12-14', { '2026-12-14': ['corrida', 'futevolei'] }).itens;
    const regs = montarRegistros(dados, '2026-12-14', itens, {
      itens: {},
      pesoKg: 92,
      duracaoMin: 42,
      distanciaKm: 6,
    });
    expect(regs.map((r) => r.atividade)).toEqual(['Corrida', 'Futevôlei']);
    expect(regs[0]).toMatchObject({
      pesoKg: 92,
      duracaoMin: 42,
      distanciaKm: 6,
      paceMinKm: '7:00',
    });
    expect(regs[1]?.pesoKg).toBeUndefined();
    expect(regs[1]?.duracaoMin).toBeUndefined();
  });

  test('duração e distância vão para o treino que não é ficha', () => {
    const itens = planoDoDia(dados, '2026-12-14', { '2026-12-14': ['A', 'corrida'] }).itens;
    const regs = montarRegistros(dados, '2026-12-14', itens, {
      itens: {},
      pesoKg: 90,
      duracaoMin: 40,
      distanciaKm: 5,
    });
    expect(regs[0]).toMatchObject({ atividade: 'Musculação', pesoKg: 90 });
    expect(regs[0]?.distanciaKm).toBeUndefined();
    expect(regs[1]).toMatchObject({
      atividade: 'Corrida',
      duracaoMin: 40,
      distanciaKm: 5,
      paceMinKm: '8:00',
    });
  });

  test('descanso', () => {
    const itens = planoDoDia(dados, '2026-12-20', {}).itens;
    expect(montarRegistros(dados, '2026-12-20', itens, { itens: {}, alcoolDoses: 2 })).toEqual([
      { data: '2026-12-20', atividade: 'Descanso', detalhes: 'Sem treino', alcoolDoses: 2 },
    ]);
  });
});

describe('exportação', () => {
  const regs = () =>
    montarRegistros(dados, '2026-12-16', planoDoDia(dados, '2026-12-16', {}).itens, fichaB());

  test('CSV com BOM, cabeçalho da aba Treinos, aspas e vírgula decimal', () => {
    const csv = paraCsv(regs());
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const [cab, linha] = csv.slice(1).split('\r\n');
    expect(cab).toBe(COLUNAS_TREINOS.join(';'));
    expect(linha).toContain('16/12/2026;Musculação;');
    expect(linha).toContain(';0;88,4;"Treino bom; ombro ok.');
  });

  test('linha para a planilha separada por tabulação, 11 colunas, sem cabeçalho', () => {
    const tsv = paraTsv(regs());
    expect(tsv.split('\t')).toHaveLength(11);
    expect(tsv.startsWith('16/12/2026\tMusculação\t')).toBe(true);
  });

  test('texto legível', () => {
    const texto = paraTexto(regs());
    expect(texto).toContain('16/12/2026');
    expect(texto).toContain('Musculação');
    expect(texto).toContain('Peso: 88,4 kg');
    expect(texto).toContain('Álcool: 0 dose(s)');
  });
});
