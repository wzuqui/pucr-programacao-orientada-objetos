// @ts-check

import { validate } from 'bycontract';

import { Cliente } from './cliente.js';

export class Empresa extends Cliente {
  #debito;
  #inadimplente;

  /**
   * @param {string} cnpj
   * @param {string} nome
   * @param {number} debito
   */
  constructor(cnpj, nome, debito = 0) {
    validate(cnpj, 'string');
    validate(nome, 'string');
    validate(debito, 'number');
    super(cnpj, nome);
    this.#debito = debito;
    this.#inadimplente = debito > 0;
  }

  get debito() {
    return this.#debito;
  }

  estaInadimplente() {
    return this.#inadimplente;
  }

  quitarDebito() {
    this.#debito = 0;
    this.#inadimplente = false;
  }

  /**
   * @param {Date} dataEntrada
   * @param {Date} dataSaida
   * @param {{ diariaEmpresa: number, multaEmpresaPorDia: number }} tarifas
   */
  calcularCobranca(dataEntrada, dataSaida, tarifas) {
    validate(arguments, ['Date', 'Date', 'Object']);
    const dias = this.#contarDiariasPorVirada(dataEntrada, dataSaida);
    const diasComMulta = Math.max(0, dias - 1);
    // Empresa acumula débito e recebe multa adicional para cada dia após a meia-noite.
    const custo = dias * tarifas.diariaEmpresa + diasComMulta * tarifas.multaEmpresaPorDia;

    this.#debito += custo;
    this.#inadimplente = this.#debito > 0;

    return {
      custo,
      descontoId: 'nenhum',
      valorDesconto: 0,
      valorDevido: custo,
      valorPago: 0,
    };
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
