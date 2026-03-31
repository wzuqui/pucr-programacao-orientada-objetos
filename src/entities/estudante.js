// @ts-check

import { validate } from 'bycontract';

import { Cliente } from './cliente.js';

export class Estudante extends Cliente {
  #saldo;

  /**
   * @param {string} cpf
   * @param {string} nome
   * @param {number} saldo
   */
  constructor(cpf, nome, saldo = 0) {
    validate(cpf, 'string');
    validate(nome, 'string');
    validate(saldo, 'number');
    super(cpf, nome);
    this.#saldo = saldo;
  }

  get saldo() {
    return this.#saldo;
  }

  obterLimiteDePlacas() {
    return 1;
  }

  /**
   * @param {number} valor
   */
  carregarSaldo(valor) {
    validate(arguments, ['number']);
    this.#saldo += valor;
  }

  estaBloqueado() {
    return this.#saldo < 0;
  }

  /**
   * @param {Date} dataEntrada
   * @param {Date} dataSaida
   * @param {{ ingressoEstudante: number }} tarifas
   */
  calcularCobranca(dataEntrada, dataSaida, tarifas) {
    validate(arguments, ['Date', 'Date', 'Object']);
    // Cada virada de data gera um novo ingresso para estudante.
    const dias = this.#contarDiariasPorVirada(dataEntrada, dataSaida);
    const valorDevido = dias * tarifas.ingressoEstudante;
    this.#saldo -= valorDevido;

    return {
      custo: valorDevido,
      descontoId: 'nenhum',
      valorDesconto: 0,
      valorDevido,
      valorPago: valorDevido,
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
