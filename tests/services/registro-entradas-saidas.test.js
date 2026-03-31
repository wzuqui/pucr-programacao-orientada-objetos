// @ts-check

import { describe, expect, it } from 'vitest';

import { criarCadastroVazio, criarEmpresa, criarEstudante, criarProfessor, criarRegistro } from '../helpers/criar-cenario.js';

describe('RegistroEntradasSaidas', () => {
  it('autoriza entrada de cliente pré-cadastrado e avulso', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarEstudante());
    const registro = criarRegistro(cadastro);

    const ticketEstudante = registro.autorizarEntrada('ABC1D23', new Date('2026-03-29T08:00:00Z'));
    const ticketAvulso = registro.autorizarEntrada('ZZZ1Z99', new Date('2026-03-29T09:00:00Z'));

    expect(ticketEstudante.tipoCliente).toBe('Estudante');
    expect(ticketAvulso.tipoCliente).toBe('Avulso');
  });

  it('bloqueia estudante com saldo negativo', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarEstudante({ saldo: -1 }));
    const registro = criarRegistro(cadastro);

    expect(() => registro.autorizarEntrada('ABC1D23')).toThrow('saldo negativo');
  });

  it('bloqueia professor com segundo veículo simultâneo', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarProfessor({ placas: ['AAA1A11', 'BBB2B22'] }));
    const registro = criarRegistro(cadastro);

    registro.autorizarEntrada('AAA1A11', new Date('2026-03-29T08:00:00Z'));

    expect(() => registro.autorizarEntrada('BBB2B22', new Date('2026-03-29T09:00:00Z'))).toThrow('Professor já possui um veículo estacionado');
  });

  it('bloqueia empresa inadimplente', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarEmpresa({ debito: 1 }));
    const registro = criarRegistro(cadastro);

    expect(() => registro.autorizarEntrada('GHI3F45')).toThrow('inadimplente');
  });

  it('cobra avulso por hora até seis horas', () => {
    const registro = criarRegistro();

    registro.autorizarEntrada('ZZZ1Z99', new Date('2026-03-29T08:00:00Z'));
    const ticket = registro.processarSaida('ZZZ1Z99', new Date('2026-03-29T12:00:00Z'), 40, false);

    expect(ticket.custo).toBe(40);
    expect(ticket.valorDevido).toBe(40);
  });

  it('cobra diária de avulso acima de seis horas e nova diária por virada', () => {
    const registro = criarRegistro();

    registro.autorizarEntrada('ZZZ1Z99', new Date(2026, 2, 29, 8, 0, 0));
    const ticketDiaria = registro.processarSaida('ZZZ1Z99', new Date(2026, 2, 29, 16, 30, 0), 60, false);

    registro.autorizarEntrada('YYY2Y88', new Date(2026, 2, 29, 23, 0, 0));
    const ticketVirada = registro.processarSaida('YYY2Y88', new Date(2026, 2, 30, 1, 0, 0), 120, false);

    expect(ticketDiaria.custo).toBe(60);
    expect(ticketVirada.custo).toBe(120);
  });

  it('aplica desconto de cliente frequente para avulso elegível', () => {
    const registro = criarRegistro();

    registro.autorizarEntrada('AAA1A11', new Date('2026-03-25T08:00:00Z'));
    registro.processarSaida('AAA1A11', new Date('2026-03-25T10:00:00Z'), 20, false);
    registro.autorizarEntrada('AAA1A11', new Date('2026-03-27T08:00:00Z'));
    registro.processarSaida('AAA1A11', new Date('2026-03-27T10:00:00Z'), 20, false);
    registro.autorizarEntrada('AAA1A11', new Date('2026-03-29T08:00:00Z'));
    const ticket = registro.processarSaida('AAA1A11', new Date('2026-03-29T10:00:00Z'), 16, false);

    expect(ticket.descontoId).toBe('ClienteFrequente');
    expect(ticket.valorDesconto).toBe(4);
    expect(ticket.valorDevido).toBe(16);
  });

  it('permite estudante sair e ficar com saldo negativo', () => {
    const cadastro = criarCadastroVazio();
    const estudante = criarEstudante({ saldo: 10 });
    cadastro.cadastrar(estudante);
    const registro = criarRegistro(cadastro);

    registro.autorizarEntrada('ABC1D23', new Date('2026-03-29T08:00:00Z'));
    const ticket = registro.processarSaida('ABC1D23', new Date('2026-03-29T09:00:00Z'), 0, false);

    expect(ticket.valorDevido).toBe(20);
    expect(estudante.saldo).toBe(-10);
  });

  it('acumula débito e multa para empresa após meia-noite', () => {
    const cadastro = criarCadastroVazio();
    const empresa = criarEmpresa({ debito: 0 });
    cadastro.cadastrar(empresa);
    const registro = criarRegistro(cadastro);

    registro.autorizarEntrada('GHI3F45', new Date('2026-03-29T10:00:00Z'));
    const ticket = registro.processarSaida('GHI3F45', new Date('2026-03-30T09:00:00Z'), 0, false);

    expect(ticket.valorDevido).toBe(170);
    expect(empresa.debito).toBe(170);
  });

  it('bloqueia avulso que recusou pagamento', () => {
    const registro = criarRegistro();

    registro.autorizarEntrada('ZZZ1Z99', new Date('2026-03-29T08:00:00Z'));
    registro.processarSaida('ZZZ1Z99', new Date('2026-03-29T12:00:00Z'), 0, true);

    expect(() => registro.autorizarEntrada('ZZZ1Z99', new Date('2026-03-30T08:00:00Z'))).toThrow('bloqueado');
  });
});
