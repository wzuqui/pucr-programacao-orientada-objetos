// @ts-check

import { validate } from 'bycontract';

export class RelatoriosGerenciais {
  #registroEntradasSaidas;
  #cadastroClientes;

  /**
   * @param {import('./registro-entradas-saidas.js').RegistroEntradasSaidas} registroEntradasSaidas
   * @param {import('./cadastro-clientes.js').CadastroClientes} cadastroClientes
   */
  constructor(registroEntradasSaidas, cadastroClientes) {
    validate(arguments, ['Object', 'Object']);
    this.#registroEntradasSaidas = registroEntradasSaidas;
    this.#cadastroClientes = cadastroClientes;
  }

  /**
   * @param {Date} inicio
   * @param {Date} fim
   * @param {string[]} tipos
   */
  totalArrecadadoPorPeriodo(inicio, fim, tipos = []) {
    validate(inicio, 'Date');
    validate(fim, 'Date');
    validate(tipos, 'Array');
    let total = 0;

    for (const ticket of this.#registroEntradasSaidas) {
      if (!ticket.dataSaida || ticket.dataSaida < inicio || ticket.dataSaida > fim) {
        continue;
      }

      if (tipos.length > 0 && !tipos.includes(ticket.tipoCliente)) {
        continue;
      }

      total += ticket.valorPago;
    }

    return total;
  }

  /**
   * @param {string} cpfCnpj
   */
  situacaoCliente(cpfCnpj) {
    validate(arguments, ['string']);
    const cliente = this.#cadastroClientes.consultarPorCpfCnpj(cpfCnpj);

    if (!cliente) {
      throw new Error('Cliente não encontrado.');
    }

    const placasEstacionadas = [];

    for (const ticket of this.#registroEntradasSaidas) {
      if (ticket.clienteId === cpfCnpj && ticket.estaAberto) {
        placasEstacionadas.push(ticket.placa);
      }
    }

    const saldoOuDebito = 'saldo' in cliente ? cliente.saldo : 'debito' in cliente ? cliente.debito : 0;

    return {
      cliente: cliente.nome,
      tipo: cliente.tipo,
      placasEstacionadas,
      saldoOuDebito,
    };
  }

  /**
   * @param {string} cpfCnpj
   * @param {Date} inicio
   * @param {Date} fim
   */
  registrosClientePorPeriodo(cpfCnpj, inicio, fim) {
    validate(arguments, ['string', 'Date', 'Date']);
    return this.#filtrarTickets(ticket => ticket.clienteId === cpfCnpj && ticket.dataEntrada >= inicio && ticket.dataEntrada <= fim);
  }

  /**
   * @param {string} placa
   * @param {Date} inicio
   * @param {Date} fim
   */
  registrosAvulsoPorPeriodo(placa, inicio, fim) {
    validate(arguments, ['string', 'Date', 'Date']);
    const placaNormalizada = placa.trim().toUpperCase();
    return this.#filtrarTickets(ticket => ticket.tipoCliente === 'Avulso' && ticket.placa === placaNormalizada && ticket.dataEntrada >= inicio && ticket.dataEntrada <= fim);
  }

  listarImpedidos() {
    return this.#registroEntradasSaidas.listarImpedidos();
  }

  /**
   * @param {number} ano
   */
  top10ClientesMaisFrequentes(ano) {
    validate(arguments, ['number']);
    /** @type {Map<string, { nome: string, tipo: string, totalEntradas: number }>} */
    const frequencias = new Map();

    for (const ticket of this.#registroEntradasSaidas) {
      if (ticket.dataEntrada.getFullYear() !== ano) {
        continue;
      }

      if (ticket.tipoCliente === 'Avulso') {
        const atual = frequencias.get(ticket.placa) ?? {
          nome: ticket.placa,
          tipo: 'Avulso',
          totalEntradas: 0,
        };

        atual.totalEntradas += 1;
        frequencias.set(ticket.placa, atual);
        continue;
      }

      const cliente = this.#cadastroClientes.consultarPorCpfCnpj(ticket.clienteId);
      const atual = frequencias.get(ticket.clienteId) ?? {
        nome: cliente?.nome ?? 'Desconhecido',
        tipo: cliente?.tipo ?? ticket.tipoCliente,
        totalEntradas: 0,
      };

      atual.totalEntradas += 1;
      frequencias.set(ticket.clienteId, atual);
    }

    return [...frequencias.entries()]
      .sort((a, b) => b[1].totalEntradas - a[1].totalEntradas)
      .slice(0, 10)
      .map(([clienteId, dados]) => {
        return {
          clienteId,
          nome: dados.nome,
          tipo: dados.tipo,
          totalEntradas: dados.totalEntradas,
        };
      });
  }

  /**
   * @param {(ticket: import('../entities/ticket-estacionamento.js').TicketEstacionamento) => boolean} filtro
   */
  #filtrarTickets(filtro) {
    const tickets = [];

    for (const ticket of this.#registroEntradasSaidas) {
      if (filtro(ticket)) {
        tickets.push(ticket);
      }
    }

    return tickets;
  }
}
