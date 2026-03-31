// @ts-check

import { describe, expect, it } from 'vitest';

import { RelatoriosGerenciais } from '../../src/services/relatorios-gerenciais.js';
import { criarCadastroVazio, criarEmpresa, criarEstudante, criarRegistro } from '../helpers/criar-cenario.js';

describe('RelatoriosGerenciais', () => {
  it('calcula arrecadação por período e por tipo', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarEstudante());
    cadastro.cadastrar(criarEmpresa({ debito: 0 }));
    const registro = criarRegistro(cadastro);
    const relatorios = new RelatoriosGerenciais(registro, cadastro);

    registro.autorizarEntrada('ABC1D23', new Date('2026-03-29T08:00:00Z'));
    registro.processarSaida('ABC1D23', new Date('2026-03-29T09:00:00Z'), 0, false);
    registro.autorizarEntrada('ZZZ1Z99', new Date('2026-03-29T10:00:00Z'));
    registro.processarSaida('ZZZ1Z99', new Date('2026-03-29T12:00:00Z'), 20, false);

    expect(relatorios.totalArrecadadoPorPeriodo(new Date('2026-03-01T00:00:00Z'), new Date('2026-03-31T23:59:59Z'))).toBe(40);
    expect(relatorios.totalArrecadadoPorPeriodo(new Date('2026-03-01T00:00:00Z'), new Date('2026-03-31T23:59:59Z'), ['Avulso'])).toBe(20);
    expect(relatorios.totalArrecadadoPorPeriodo(new Date('2026-03-01T00:00:00Z'), new Date('2026-03-31T23:59:59Z'), ['Avulso', 'Estudante'])).toBe(40);
  });

  it('retorna situação do cliente e veículos estacionados', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarEstudante());
    const registro = criarRegistro(cadastro);
    const relatorios = new RelatoriosGerenciais(registro, cadastro);

    registro.autorizarEntrada('ABC1D23', new Date('2026-03-29T08:00:00Z'));

    expect(relatorios.situacaoCliente('11111111111')).toEqual({
      cliente: 'Ana',
      tipo: 'Estudante',
      placasEstacionadas: ['ABC1D23'],
      saldoOuDebito: 100,
    });
  });

  it('lista histórico por cliente e por avulso', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarEstudante());
    const registro = criarRegistro(cadastro);
    const relatorios = new RelatoriosGerenciais(registro, cadastro);

    registro.autorizarEntrada('ABC1D23', new Date('2026-03-29T08:00:00Z'));
    registro.processarSaida('ABC1D23', new Date('2026-03-29T09:00:00Z'), 0, false);
    registro.autorizarEntrada('ZZZ1Z99', new Date('2026-03-29T10:00:00Z'));
    registro.processarSaida('ZZZ1Z99', new Date('2026-03-29T11:00:00Z'), 10, false);

    expect(relatorios.registrosClientePorPeriodo('11111111111', new Date('2026-03-01T00:00:00Z'), new Date('2026-03-31T23:59:59Z'))).toHaveLength(1);
    expect(relatorios.registrosAvulsoPorPeriodo('ZZZ1Z99', new Date('2026-03-01T00:00:00Z'), new Date('2026-03-31T23:59:59Z'))).toHaveLength(1);
  });

  it('lista impedidos e top 10 apenas de pré-cadastrados', () => {
    const cadastro = criarCadastroVazio();
    const estudante = criarEstudante({ saldo: -5 });
    cadastro.cadastrar(estudante);
    const registro = criarRegistro(cadastro);
    const relatorios = new RelatoriosGerenciais(registro, cadastro);

    registro.autorizarEntrada('ZZZ1Z99', new Date('2026-03-25T08:00:00Z'));
    registro.processarSaida('ZZZ1Z99', new Date('2026-03-25T09:00:00Z'), 0, true);
    expect(relatorios.listarImpedidos().join(' ')).toContain('saldo negativo');

    registro.carregarPlacaAvulsaBloqueada('PPP1P11');

    expect(relatorios.listarImpedidos().join(' ')).toContain('Avulso');
  });

  it('monta o top 10 anual incluindo avulsos', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarEstudante());
    const registro = criarRegistro(cadastro);
    const relatorios = new RelatoriosGerenciais(registro, cadastro);

    registro.autorizarEntrada('ABC1D23', new Date('2026-03-20T08:00:00Z'));
    registro.processarSaida('ABC1D23', new Date('2026-03-20T09:00:00Z'), 0, false);
    registro.autorizarEntrada('ZZZ1Z99', new Date('2026-03-20T10:00:00Z'));
    registro.processarSaida('ZZZ1Z99', new Date('2026-03-20T11:00:00Z'), 10, false);

    expect(relatorios.top10ClientesMaisFrequentes(2026)).toEqual([
      {
        clienteId: '11111111111',
        nome: 'Ana',
        tipo: 'Estudante',
        totalEntradas: 1,
      },
      {
        clienteId: 'ZZZ1Z99',
        nome: 'ZZZ1Z99',
        tipo: 'Avulso',
        totalEntradas: 1,
      },
    ]);
  });
});
