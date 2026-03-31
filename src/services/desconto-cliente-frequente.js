// @ts-check

import { validate } from 'bycontract';

export class DescontoClienteFrequente {
  static ID = 'ClienteFrequente';

  /**
   * @param {import('../entities/ticket-estacionamento.js').TicketEstacionamento[]} tickets
   * @param {string} placa
   * @param {Date} dataReferencia
   * @param {number} custo
   */
  aplicar(tickets, placa, dataReferencia, custo) {
    validate(arguments, ['Array', 'string', 'Date', 'number']);

    const inicioJanela = new Date(dataReferencia);
    inicioJanela.setDate(inicioJanela.getDate() - 5);

    const usos = tickets.filter(ticket => {
      return (
        ticket.placa === placa &&
        ticket.dataEntrada >= inicioJanela &&
        ticket.dataEntrada <= dataReferencia
      );
    }).length;

    if (usos >= 3) {
      const valorDesconto = Number((custo * 0.2).toFixed(2));
      return {
        descontoId: DescontoClienteFrequente.ID,
        valorDesconto,
        valorDevido: Number((custo - valorDesconto).toFixed(2)),
      };
    }

    return {
      descontoId: 'nenhum',
      valorDesconto: 0,
      valorDevido: custo,
    };
  }
}
