// @ts-check

import { validate } from 'bycontract';

import { Cliente } from '../entities/cliente.js';
import { Empresa } from '../entities/empresa.js';
import { Estudante } from '../entities/estudante.js';
import { Professor } from '../entities/professor.js';

export class CadastroClientes {
  /** @type {Map<string, Cliente>} */
  #clientes;
  /** @type {Map<string, Cliente>} */
  #clientesPorPlaca;

  constructor() {
    this.#clientes = new Map();
    this.#clientesPorPlaca = new Map();
  }

  /**
   * @param {Cliente} cliente
   */
  cadastrar(cliente) {
    validate(arguments, ['Object']);

    if (!(cliente instanceof Cliente)) {
      throw new Error('Somente clientes válidos podem ser cadastrados.');
    }

    if (this.#clientes.has(cliente.cpfCnpj)) {
      throw new Error('Cliente já cadastrado.');
    }

    for (const placa of cliente.listarPlacas()) {
      this.#garantirPlacaDisponivel(placa);
    }

    this.#clientes.set(cliente.cpfCnpj, cliente);
    this.#reconstruirIndicePlacas();
    return cliente;
  }

  /**
   * @param {string} cpfCnpj
   */
  consultarPorCpfCnpj(cpfCnpj) {
    validate(arguments, ['string']);
    return this.#clientes.get(cpfCnpj.trim()) ?? null;
  }

  /**
   * @param {string} placa
   */
  consultarPorPlaca(placa) {
    validate(arguments, ['string']);
    return this.#clientesPorPlaca.get(placa.trim().toUpperCase()) ?? null;
  }

  /**
   * @param {string} cpfCnpj
   * @param {string} placa
   */
  adicionarPlaca(cpfCnpj, placa) {
    validate(arguments, ['string', 'string']);
    const cliente = this.consultarPorCpfCnpj(cpfCnpj);

    if (!cliente) {
      throw new Error('Cliente não encontrado.');
    }

    this.#garantirPlacaDisponivel(placa);
    cliente.adicionarPlaca(placa);
    this.#reconstruirIndicePlacas();
  }

  /**
   * @param {string} cpfCnpj
   * @param {string} placa
   */
  removerPlaca(cpfCnpj, placa) {
    validate(arguments, ['string', 'string']);
    const cliente = this.consultarPorCpfCnpj(cpfCnpj);

    if (!cliente) {
      throw new Error('Cliente não encontrado.');
    }

    cliente.removerPlaca(placa);
    this.#reconstruirIndicePlacas();
  }

  listarTodos() {
    return [...this.#clientes.values()];
  }

  listarImpedidos() {
    const impedidos = [];

    for (const cliente of this.#clientes.values()) {
      if (cliente instanceof Estudante && cliente.estaBloqueado()) {
        impedidos.push(`${cliente.nome} (${cliente.cpfCnpj}) - saldo negativo`);
      }

      if (cliente instanceof Empresa && cliente.estaInadimplente()) {
        impedidos.push(`${cliente.nome} (${cliente.cpfCnpj}) - inadimplente`);
      }
    }

    return impedidos;
  }

  [Symbol.iterator]() {
    return this.#clientes.values();
  }

  /**
   * @param {string} placa
   */
  #garantirPlacaDisponivel(placa) {
    const placaNormalizada = placa.trim().toUpperCase();

    if (this.#clientesPorPlaca.has(placaNormalizada)) {
      throw new Error('Placa já cadastrada para outro cliente.');
    }
  }

  #reconstruirIndicePlacas() {
    this.#clientesPorPlaca = new Map();

    for (const cliente of this.#clientes.values()) {
      for (const placa of cliente.listarPlacas()) {
        this.#clientesPorPlaca.set(placa, cliente);
      }
    }
  }

  toCSVLines() {
    return this.listarTodos().map(cliente => {
      const placas = cliente.listarPlacas();

      if (cliente instanceof Estudante) {
        return [cliente.cpfCnpj, cliente.nome, String(cliente.saldo), 'Estudante', ...placas].join(',');
      }

      if (cliente instanceof Professor) {
        return [cliente.cpfCnpj, cliente.nome, 'Professor', ...placas].join(',');
      }

      if (cliente instanceof Empresa) {
        return [cliente.cpfCnpj, cliente.nome, String(cliente.debito), 'Empresa', ...placas].join(',');
      }

      throw new Error('Tipo de cliente não suportado.');
    });
  }
}
