// @ts-check

import { Empresa } from '../../src/entities/empresa.js';
import { Estudante } from '../../src/entities/estudante.js';
import { Professor } from '../../src/entities/professor.js';
import { CadastroClientes } from '../../src/services/cadastro-clientes.js';
import { RegistroEntradasSaidas } from '../../src/services/registro-entradas-saidas.js';

export function criarTarifasPadrao() {
  return {
    valorHoraAvulso: 10,
    diariaAvulso: 60,
    ingressoEstudante: 20,
    diariaEmpresa: 70,
    multaEmpresaPorDia: 30,
  };
}

export function criarCadastroVazio() {
  return new CadastroClientes();
}

export function criarRegistro(cadastro = criarCadastroVazio()) {
  return new RegistroEntradasSaidas(cadastro, criarTarifasPadrao());
}

/**
 * @param {{ cpf?: string, nome?: string, saldo?: number, placa?: string }} [dados]
 */
export function criarEstudante(dados = {}) {
  const estudante = new Estudante(dados.cpf ?? '11111111111', dados.nome ?? 'Ana', dados.saldo ?? 100);

  if (dados.placa !== null) {
    estudante.adicionarPlaca(dados.placa ?? 'ABC1D23');
  }

  return estudante;
}

/**
 * @param {{ cpf?: string, nome?: string, placas?: string[] }} [dados]
 */
export function criarProfessor(dados = {}) {
  const professor = new Professor(dados.cpf ?? '22222222222', dados.nome ?? 'Bruno');

  for (const placa of dados.placas ?? ['DEF2E34']) {
    professor.adicionarPlaca(placa);
  }

  return professor;
}

/**
 * @param {{ cnpj?: string, nome?: string, debito?: number, placas?: string[] }} [dados]
 */
export function criarEmpresa(dados = {}) {
  const empresa = new Empresa(dados.cnpj ?? '33333333333333', dados.nome ?? 'XPTO', dados.debito ?? 0);

  for (const placa of dados.placas ?? ['GHI3F45']) {
    empresa.adicionarPlaca(placa);
  }

  return empresa;
}
