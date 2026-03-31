// @ts-check

import { describe, expect, it } from 'vitest';

import { TicketEstacionamento } from '../../src/entities/ticket-estacionamento.js';
import { DescontoClienteFrequente } from '../../src/services/desconto-cliente-frequente.js';

describe('DescontoClienteFrequente', () => {
  it('não aplica desconto antes de 3 usos na janela de 5 dias', () => {
    const desconto = new DescontoClienteFrequente();
    const tickets = [
      new TicketEstacionamento({
        placa: 'AAA1A11',
        tipoCliente: 'Avulso',
        clienteId: 'AAA1A11',
        dataEntrada: new Date('2026-03-25T10:00:00Z'),
      }),
      new TicketEstacionamento({
        placa: 'AAA1A11',
        tipoCliente: 'Avulso',
        clienteId: 'AAA1A11',
        dataEntrada: new Date('2026-03-27T10:00:00Z'),
      }),
    ];

    expect(desconto.aplicar(tickets, 'AAA1A11', new Date('2026-03-29T10:00:00Z'), 50)).toEqual({
      descontoId: 'nenhum',
      valorDesconto: 0,
      valorDevido: 50,
    });
  });

  it('aplica 20% a partir do terceiro uso na janela e usa o identificador correto', () => {
    const desconto = new DescontoClienteFrequente();
    const tickets = [
      new TicketEstacionamento({
        placa: 'AAA1A11',
        tipoCliente: 'Avulso',
        clienteId: 'AAA1A11',
        dataEntrada: new Date('2026-03-25T10:00:00Z'),
      }),
      new TicketEstacionamento({
        placa: 'AAA1A11',
        tipoCliente: 'Avulso',
        clienteId: 'AAA1A11',
        dataEntrada: new Date('2026-03-27T10:00:00Z'),
      }),
      new TicketEstacionamento({
        placa: 'AAA1A11',
        tipoCliente: 'Avulso',
        clienteId: 'AAA1A11',
        dataEntrada: new Date('2026-03-29T09:00:00Z'),
      }),
    ];

    expect(desconto.aplicar(tickets, 'AAA1A11', new Date('2026-03-29T12:00:00Z'), 50)).toEqual({
      descontoId: 'ClienteFrequente',
      valorDesconto: 10,
      valorDevido: 40,
    });
  });
});
