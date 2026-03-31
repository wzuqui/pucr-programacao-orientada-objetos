// @ts-check

import { describe, expect, it } from 'vitest';

import { criarCadastroVazio, criarEmpresa, criarEstudante, criarProfessor } from '../helpers/criar-cenario.js';

describe('CadastroClientes', () => {
  it('cadastra e consulta clientes por cpf/cnpj e placa', () => {
    const cadastro = criarCadastroVazio();
    const estudante = criarEstudante();

    cadastro.cadastrar(estudante);

    expect(cadastro.consultarPorCpfCnpj('11111111111')).toBe(estudante);
    expect(cadastro.consultarPorPlaca('abc1d23')).toBe(estudante);
  });

  it('impede placas duplicadas entre clientes', () => {
    const cadastro = criarCadastroVazio();
    const estudante = criarEstudante({ placa: 'AAA1A11' });
    const professor = criarProfessor({ placas: ['AAA1A11'] });

    cadastro.cadastrar(estudante);

    expect(() => cadastro.cadastrar(professor)).toThrow('Placa já cadastrada');
  });

  it('respeita o limite de placas por categoria', () => {
    const estudante = criarEstudante({ placa: 'AAA1A11' });
    const professor = criarProfessor({ placas: ['BBB2B22', 'CCC3C33'] });

    expect(() => estudante.adicionarPlaca('DDD4D44')).toThrow('Limite de 1 placa');
    expect(() => professor.adicionarPlaca('EEE5E55')).toThrow('Limite de 2 placa');
  });

  it('itera sobre os clientes cadastrados', () => {
    const cadastro = criarCadastroVazio();
    cadastro.cadastrar(criarEstudante());
    cadastro.cadastrar(criarProfessor());
    cadastro.cadastrar(criarEmpresa());

    expect([...cadastro]).toHaveLength(3);
  });
});
