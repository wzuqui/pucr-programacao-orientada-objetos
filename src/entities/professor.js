// @ts-check

import { validate } from 'bycontract';

import { Cliente } from './cliente.js';

export class Professor extends Cliente {
  /**
   * @param {string} cpf
   * @param {string} nome
   */
  constructor(cpf, nome) {
    validate(arguments, ['string', 'string']);
    super(cpf, nome);
  }

  obterLimiteDePlacas() {
    return 2;
  }

  /**
   * @param {Date} dataEntrada
   * @param {Date} dataSaida
   * @param {object} _tarifas
   */
  calcularCobranca(dataEntrada, dataSaida, _tarifas) {
    validate(arguments, ['Date', 'Date', 'Object']);
    return {
      custo: 0,
      descontoId: 'nenhum',
      valorDesconto: 0,
      valorDevido: 0,
      valorPago: 0,
    };
  }
}
