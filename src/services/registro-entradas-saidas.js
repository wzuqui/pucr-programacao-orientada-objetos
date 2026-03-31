// @ts-check
import { validate } from 'bycontract';

import { Cliente } from '../entities/cliente.js';
import { Empresa } from '../entities/empresa.js';
import { Estudante } from '../entities/estudante.js';
import { Professor } from '../entities/professor.js';
import { TicketEstacionamento } from '../entities/ticket-estacionamento.js';

import { DescontoClienteFrequente } from './desconto-cliente-frequente.js';

export class RegistroEntradasSaidas {
  /** @type {TicketEstacionamento[]} */
  #tickets;
  /** @type {Map<string, TicketEstacionamento>} */
  #ticketsAbertosPorPlaca;
  /** @type {Set<string>} */
  #placasAvulsasBloqueadas;
  #cadastroClientes;
  #tarifas;
  #descontoClienteFrequente;

  /**
   * @param {import('./cadastro-clientes.js').CadastroClientes} cadastroClientes
   * @param {{ valorHoraAvulso: number, diariaAvulso: number, ingressoEstudante: number, diariaEmpresa: number, multaEmpresaPorDia: number }} tarifas
   */
  constructor(cadastroClientes, tarifas) {
    validate(arguments, ['Object', 'Object']);
    this.#tickets = [];
    this.#ticketsAbertosPorPlaca = new Map();
    this.#placasAvulsasBloqueadas = new Set();
    this.#cadastroClientes = cadastroClientes;
    this.#tarifas = tarifas;
    this.#descontoClienteFrequente = new DescontoClienteFrequente();
  }

  /**
   * @param {TicketEstacionamento} ticket
   */
  carregarTicket(ticket) {
    validate(arguments, ['Object']);
    this.#tickets.push(ticket);

    if (ticket.estaAberto) {
      this.#ticketsAbertosPorPlaca.set(ticket.placa, ticket);
    }
  }

  /**
   * @param {string} placa
   * @param {Date} dataEntrada
   */
  autorizarEntrada(placa, dataEntrada = new Date()) {
    validate(placa, 'string');
    validate(dataEntrada, 'Date');
    const placaNormalizada = placa.trim().toUpperCase();

    if (this.#ticketsAbertosPorPlaca.has(placaNormalizada)) {
      throw new Error('Veículo já está no estacionamento.');
    }

    const cliente = this.#cadastroClientes.consultarPorPlaca(placaNormalizada);

    if (cliente) {
      this.#validarEntradaPreCadastrado(cliente, placaNormalizada);
      const ticket = new TicketEstacionamento({
        placa: placaNormalizada,
        tipoCliente: cliente.tipo,
        clienteId: cliente.cpfCnpj,
        dataEntrada,
      });
      this.#tickets.push(ticket);
      this.#ticketsAbertosPorPlaca.set(placaNormalizada, ticket);
      return ticket;
    }

    if (this.#placasAvulsasBloqueadas.has(placaNormalizada)) {
      throw new Error('Cliente avulso bloqueado por recusa de pagamento anterior.');
    }

    const ticket = new TicketEstacionamento({
      placa: placaNormalizada,
      tipoCliente: 'Avulso',
      clienteId: placaNormalizada,
      dataEntrada,
    });

    this.#tickets.push(ticket);
    this.#ticketsAbertosPorPlaca.set(placaNormalizada, ticket);
    return ticket;
  }

  /**
   * @param {string} placa
   * @param {Date} dataSaida
   * @param {number} valorPago
   * @param {boolean} recusaPagamento
   */
  processarSaida(placa, dataSaida = new Date(), valorPago = 0, recusaPagamento = false) {
    validate(placa, 'string');
    validate(dataSaida, 'Date');
    validate(valorPago, 'number');
    validate(recusaPagamento, 'boolean');
    const placaNormalizada = placa.trim().toUpperCase();
    const ticket = this.#ticketsAbertosPorPlaca.get(placaNormalizada);

    if (!ticket) {
      throw new Error('Não existe ticket aberto para a placa informada.');
    }

    const cobranca =
      ticket.tipoCliente === 'Avulso' ? this.#calcularCobrancaAvulso(ticket, dataSaida, valorPago, recusaPagamento) : this.#calcularCobrancaCliente(ticket, dataSaida);

    ticket.registrarSaida({
      dataSaida,
      custo: cobranca.custo,
      descontoId: cobranca.descontoId,
      valorDesconto: cobranca.valorDesconto,
      valorDevido: cobranca.valorDevido,
      valorPago: cobranca.valorPago,
    });

    this.#ticketsAbertosPorPlaca.delete(placaNormalizada);
    return ticket;
  }

  /**
   * @param {string} placa
   */
  consultarTicketAbertoPorPlaca(placa) {
    validate(arguments, ['string']);
    return this.#ticketsAbertosPorPlaca.get(placa.trim().toUpperCase()) ?? null;
  }

  listarImpedidos() {
    return [...this.#cadastroClientes.listarImpedidos(), ...[...this.#placasAvulsasBloqueadas].map(placa => `Avulso (${placa}) - recusa de pagamento`)];
  }

  /**
   * @param {string} placa
   */
  carregarPlacaAvulsaBloqueada(placa) {
    validate(arguments, ['string']);
    this.#placasAvulsasBloqueadas.add(placa.trim().toUpperCase());
  }

  listarPlacasAvulsasBloqueadas() {
    return [...this.#placasAvulsasBloqueadas];
  }

  [Symbol.iterator]() {
    return this.#tickets.values();
  }

  toCSVLines() {
    return this.#tickets.map(ticket => ticket.toCSVLine());
  }

  /**
   * @param {Professor | Estudante | Empresa | Cliente} cliente
   * @param {string} placa
   */
  #validarEntradaPreCadastrado(cliente, placa) {
    // Professor tem gratuidade, mas só pode manter um veículo simultaneamente.
    if (cliente instanceof Professor) {
      const jaTemVeiculo = this.#tickets.some(ticket => {
        return ticket.estaAberto && ticket.tipoCliente === 'Professor' && ticket.clienteId === cliente.cpfCnpj;
      });

      if (jaTemVeiculo) {
        throw new Error('Professor já possui um veículo estacionado.');
      }
    }

    if (cliente instanceof Estudante && cliente.estaBloqueado()) {
      throw new Error('Estudante com saldo negativo não pode entrar.');
    }

    // Empresas inadimplentes perdem o acesso até regularização.
    if (cliente instanceof Empresa && cliente.estaInadimplente()) {
      throw new Error('Empresa inadimplente está impedida de entrar.');
    }

    if (!cliente.possuiPlaca(placa)) {
      throw new Error('Placa não pertence ao cliente informado.');
    }
  }

  /**
   * @param {TicketEstacionamento} ticket
   * @param {Date} dataSaida
   * @param {number} valorPago
   * @param {boolean} recusaPagamento
   */
  #calcularCobrancaAvulso(ticket, dataSaida, valorPago, recusaPagamento) {
    // A cobrança de avulso é centralizada aqui para permitir descontos extensíveis.
    const custo = this.#calcularValorAvulso(ticket.dataEntrada, dataSaida);
    const desconto = this.#descontoClienteFrequente.aplicar(this.#tickets, ticket.placa, dataSaida, custo);
    const valorEfetivamentePago = recusaPagamento ? 0 : valorPago;

    if (recusaPagamento) {
      this.#placasAvulsasBloqueadas.add(ticket.placa);
    }

    return {
      custo,
      descontoId: desconto.descontoId,
      valorDesconto: desconto.valorDesconto,
      valorDevido: desconto.valorDevido,
      valorPago: valorEfetivamentePago,
    };
  }

  /**
   * @param {TicketEstacionamento} ticket
   * @param {Date} dataSaida
   */
  #calcularCobrancaCliente(ticket, dataSaida) {
    const cliente = this.#cadastroClientes.consultarPorCpfCnpj(ticket.clienteId);

    if (!cliente) {
      throw new Error('Cliente do ticket não encontrado.');
    }

    return cliente.calcularCobranca(ticket.dataEntrada, dataSaida, this.#tarifas);
  }

  /**
   * @param {Date} dataEntrada
   * @param {Date} dataSaida
   */
  #calcularValorAvulso(dataEntrada, dataSaida) {
    const dias = this.#contarDiariasPorVirada(dataEntrada, dataSaida);

    // Ao virar a data, o cliente avulso paga uma nova diária por dia.
    if (dias > 1) {
      return dias * this.#tarifas.diariaAvulso;
    }

    const horas = Math.ceil((dataSaida.getTime() - dataEntrada.getTime()) / (1000 * 60 * 60));

    if (horas > 6) {
      return this.#tarifas.diariaAvulso;
    }

    return horas * this.#tarifas.valorHoraAvulso;
  }

  /**
   * @param {Date} dataEntrada
   * @param {Date} dataSaida
   */
  #contarDiariasPorVirada(dataEntrada, dataSaida) {
    let dias = 1;
    const cursor = new Date(dataEntrada);

    while (cursor.toDateString() !== dataSaida.toDateString()) {
      cursor.setDate(cursor.getDate() + 1);
      dias += 1;
    }

    return dias;
  }
}
