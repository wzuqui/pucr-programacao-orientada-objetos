// @ts-check

import { validate } from 'bycontract';

let sequencialTicket = 1;

export class TicketEstacionamento {
  #codigo;
  #placa;
  #tipoCliente;
  #clienteId;
  #dataEntrada;
  /** @type {Date | null} */
  #dataSaida;
  #custo;
  #descontoId;
  #valorDesconto;
  #valorDevido;
  #valorPago;

  /**
   * @param {{ codigo?: number, placa: string, tipoCliente: string, clienteId: string, dataEntrada: Date, dataSaida?: Date | null, custo?: number, descontoId?: string, valorDesconto?: number, valorDevido?: number, valorPago?: number }} dados
   */
  constructor(dados) {
    validate(arguments, ['Object']);

    this.#codigo = dados.codigo ?? sequencialTicket;
    this.#placa = dados.placa.trim().toUpperCase();
    this.#tipoCliente = dados.tipoCliente;
    this.#clienteId = dados.clienteId;
    this.#dataEntrada = dados.dataEntrada;
    this.#dataSaida = dados.dataSaida ?? null;
    this.#custo = dados.custo ?? 0;
    this.#descontoId = dados.descontoId ?? 'nenhum';
    this.#valorDesconto = dados.valorDesconto ?? 0;
    this.#valorDevido = dados.valorDevido ?? 0;
    this.#valorPago = dados.valorPago ?? 0;
    sequencialTicket = Math.max(sequencialTicket, this.#codigo + 1);
  }

  get codigo() {
    return this.#codigo;
  }

  get placa() {
    return this.#placa;
  }

  get tipoCliente() {
    return this.#tipoCliente;
  }

  get clienteId() {
    return this.#clienteId;
  }

  get dataEntrada() {
    return this.#dataEntrada;
  }

  get dataSaida() {
    return this.#dataSaida;
  }

  get custo() {
    return this.#custo;
  }

  get descontoId() {
    return this.#descontoId;
  }

  get valorDesconto() {
    return this.#valorDesconto;
  }

  get valorDevido() {
    return this.#valorDevido;
  }

  get valorPago() {
    return this.#valorPago;
  }

  get estaAberto() {
    return this.#dataSaida === null;
  }

  /**
   * @param {{ dataSaida: Date, custo: number, descontoId: string, valorDesconto: number, valorDevido: number, valorPago: number }} dadosSaida
   */
  registrarSaida(dadosSaida) {
    validate(arguments, ['Object']);

    if (!this.estaAberto) {
      throw new Error('Saída já registrada.');
    }

    this.#dataSaida = dadosSaida.dataSaida;
    this.#custo = dadosSaida.custo;
    this.#descontoId = dadosSaida.descontoId;
    this.#valorDesconto = dadosSaida.valorDesconto;
    this.#valorDevido = dadosSaida.valorDevido;
    this.#valorPago = dadosSaida.valorPago;
  }

  toCSVLine() {
    // A serialização persiste o ticket completo, não apenas o exemplo curto
    // do enunciado, para evitar perda de dados ao recarregar o sistema.
    return [
      String(this.#codigo),
      this.#placa,
      this.#tipoCliente,
      this.#clienteId,
      this.#dataEntrada.toISOString(),
      this.#dataSaida ? this.#dataSaida.toISOString() : '',
      String(this.#custo),
      this.#descontoId,
      String(this.#valorDesconto),
      String(this.#valorDevido),
      String(this.#valorPago),
    ].join(',');
  }
}
