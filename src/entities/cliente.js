// @ts-check
import { validate } from 'bycontract';

/**
 * @abstract
 */
export class Cliente {
  #cpfCnpj;
  #nome;
  /** @type {Set<string>} */
  #placas;

  /**
   * @param {string} cpfCnpj
   * @param {string} nome
   */
  constructor(cpfCnpj, nome) {
    validate(arguments, ['string', 'string']);

    if (new.target === Cliente) {
      throw new Error('Cliente é uma classe abstrata.');
    }

    this.#cpfCnpj = cpfCnpj.trim();
    this.#nome = nome.trim();
    this.#placas = new Set();
  }

  get cpfCnpj() {
    return this.#cpfCnpj;
  }

  get nome() {
    return this.#nome;
  }

  get tipo() {
    return this.constructor.name;
  }

  get totalPlacas() {
    return this.#placas.size;
  }

  listarPlacas() {
    return [...this.#placas];
  }

  /**
   * @param {string} placa
   */
  possuiPlaca(placa) {
    validate(arguments, ['string']);
    return this.#placas.has(placa.trim().toUpperCase());
  }

  /**
   * @param {string} placa
   */
  adicionarPlaca(placa) {
    validate(arguments, ['string']);
    const placaNormalizada = placa.trim().toUpperCase();
    this.#validarLimitePlacasAoAdicionar();
    this.#placas.add(placaNormalizada);
  }

  /**
   * @param {string} placa
   */
  removerPlaca(placa) {
    validate(arguments, ['string']);
    this.#placas.delete(placa.trim().toUpperCase());
  }

  #validarLimitePlacasAoAdicionar() {
    const maximo = this.obterLimiteDePlacas();

    if (maximo !== null && this.#placas.size >= maximo) {
      throw new Error(`Limite de ${maximo} placa(s) atingido para ${this.tipo}.`);
    }
  }

  /**
   * @returns {number|null}
   */
  obterLimiteDePlacas() {
    return null;
  }

  /**
   * @param {Date} _dataEntrada
   * @param {Date} _dataSaida
   * @param {object} _tarifas
   * @returns {{ custo: number, descontoId: string, valorDesconto: number, valorDevido: number, valorPago: number }}
   */
  calcularCobranca(_dataEntrada, _dataSaida, _tarifas) {
    throw new Error('Método deve ser implementado pelas subclasses.');
  }
}
