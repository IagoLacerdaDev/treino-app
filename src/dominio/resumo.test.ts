import { describe, expect, test } from 'vitest';
import { chaveItem, type ProgressoDia } from '../armazenamento/progresso';
import { dadosTeste } from '../teste/dados';
import { idItem, planoDoDia } from './plano';
import {
  COLUNAS_TREINOS,
  itensNaoFeitos,
  montarRegistros,
  paraAssistente,
  paraCsv,
  paraTexto,
  paraTsv,
} from './resumo';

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

  test('exercício trocado pela alternativa sai com o nome da alternativa', () => {
    const item = planoDoDia(dados, '2026-12-14', {}).itens[0]!;
    const [reg] = montarRegistros(dados, '2026-12-14', [item], {
      itens: { [chaveItem(item, 'Leg press')]: { feito: true, cargaKg: 80, trocado: true } },
    });
    expect(reg!.detalhes).toContain(': Agachamento no smith 80 kg');
    expect(reg!.observacoes).not.toContain('Agachamento no smith');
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
      itens: { [chaveItem(itens[0]!, 'Leg press')]: { feito: true } },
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

  test('ficha sem nenhum exercício marcado não vira treino: o dia sai como descanso', () => {
    const itens = planoDoDia(dados, '2026-12-14', {}).itens;
    expect(
      montarRegistros(dados, '2026-12-14', itens, {
        itens: {},
        pesoKg: 88,
        observacoes: 'Gripado',
      }),
    ).toEqual([
      {
        data: '2026-12-14',
        atividade: 'Descanso',
        detalhes: 'Sem treino (planejado: Ficha A: pernas, core e cardio)',
        pesoKg: 88,
        observacoes: 'Gripado',
      },
    ]);
  });

  test('marcar e depois desmarcar tudo também conta como não feito', () => {
    const itens = planoDoDia(dados, '2026-12-14', {}).itens;
    const p = { itens: { [chaveItem(itens[0]!, 'Leg press')]: { feito: false, cargaKg: 80 } } };
    expect(montarRegistros(dados, '2026-12-14', itens, p)[0]?.atividade).toBe('Descanso');
  });

  test('dia com dois treinos: o não feito sai do registro e fica anotado', () => {
    const itens = planoDoDia(dados, '2026-12-14', { '2026-12-14': ['A', 'corrida'] }).itens;
    const regs = montarRegistros(dados, '2026-12-14', itens, {
      itens: {},
      pesoKg: 90,
      duracaoMin: 30,
    });
    expect(regs).toEqual([
      {
        data: '2026-12-14',
        atividade: 'Corrida',
        duracaoMin: 30,
        pesoKg: 90,
        observacoes: 'Não feito: Ficha A: pernas, core e cardio',
      },
    ]);
  });

  test('roteiro sem marcação mas com duração informada conta como feito', () => {
    const itens = planoDoDia(dados, '2026-12-15', {}).itens; // terça: futevôlei (roteiro)
    const regs = montarRegistros(dados, '2026-12-15', itens, { itens: {}, duracaoMin: 90 });
    expect(regs[0]).toMatchObject({ atividade: 'Futevôlei', duracaoMin: 90 });
    expect(itensNaoFeitos(itens, { itens: {}, duracaoMin: 90 })).toEqual([]);
    expect(itensNaoFeitos(itens, { itens: {} })).toEqual(itens);
  });

  test('atividade sem exercícios (ex.: Baba) continua contando como feita', () => {
    const itens = planoDoDia(dados, '2026-12-19', {}).itens;
    expect(montarRegistros(dados, '2026-12-19', itens, { itens: {} })[0]?.atividade).toBe(
      'Futebol',
    );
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

describe('o que foi feito, por treino', () => {
  test('"Fiz" numa ficha sem exercícios marcados registra o treino', () => {
    const itens = planoDoDia(dados, '2026-12-14', {}).itens;
    const p = { itens: {}, medidas: { [idItem(itens[0]!)]: { feito: true } } };
    expect(itensNaoFeitos(itens, p)).toEqual([]);
    expect(montarRegistros(dados, '2026-12-14', itens, p)).toEqual([
      { data: '2026-12-14', atividade: 'Musculação', detalhes: 'Ficha A: pernas, core e cardio' },
    ]);
  });

  test('duração e distância de cada treino vão para o registro dele, com pace', () => {
    const itens = planoDoDia(dados, '2026-12-17', {
      '2026-12-17': ['corrida-intervalada', 'futevolei'],
    }).itens;
    const p = {
      itens: {},
      medidas: {
        [idItem(itens[0]!)]: { duracaoMin: 30, distanciaKm: 5 },
        [idItem(itens[1]!)]: { duracaoMin: 90 },
      },
    };
    const [corrida, futevolei] = montarRegistros(dados, '2026-12-17', itens, p);
    expect(corrida).toMatchObject({
      atividade: 'Corrida',
      duracaoMin: 30,
      distanciaKm: 5,
      paceMinKm: '6:00',
    });
    expect(futevolei).toMatchObject({ atividade: 'Futevôlei', duracaoMin: 90 });
    expect(futevolei!.distanciaKm).toBeUndefined();
  });

  test('atividade sem exercícios marcada como "Não fiz" sai do registro', () => {
    const itens = planoDoDia(dados, '2026-12-19', {}).itens;
    const p = { itens: {}, medidas: { [idItem(itens[0]!)]: { feito: false } } };
    expect(itensNaoFeitos(itens, p)).toEqual(itens);
    expect(montarRegistros(dados, '2026-12-19', itens, p)[0]?.atividade).toBe('Descanso');
  });

  test('outra atividade, fora do plano, entra no registro', () => {
    const itens = planoDoDia(dados, '2026-12-15', {}).itens; // futevôlei planejado, não feito
    const regs = montarRegistros(dados, '2026-12-15', itens, {
      itens: {},
      pesoKg: 90,
      extras: [{ atividade: 'corrida', duracaoMin: 20, distanciaKm: 3 }],
    });
    expect(regs).toEqual([
      {
        data: '2026-12-15',
        atividade: 'Corrida',
        duracaoMin: 20,
        distanciaKm: 3,
        paceMinKm: '6:40',
        pesoKg: 90,
        observacoes: 'Não feito: Futevôlei: aquecimento e hidratação',
      },
    ]);
  });

  test('texto para mandar a um assistente: pede para adicionar ao historico.csv, com as linhas', () => {
    const regs = montarRegistros(dados, '2026-12-19', planoDoDia(dados, '2026-12-19', {}).itens, {
      itens: {},
    });
    const texto = paraAssistente(regs);
    expect(texto).toContain('historico.csv');
    expect(texto).toContain('19/12/2026;Futebol;');
    expect(texto).not.toContain('Data;Atividade');
  });
});
