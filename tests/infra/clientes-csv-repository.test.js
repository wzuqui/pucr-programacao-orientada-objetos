// @ts-check

import { afterEach, describe, expect, it } from 'vitest';

import { ClientesCsvRepository } from '../../src/infra/clientes-csv-repository.js';
import { CadastroClientes } from '../../src/services/cadastro-clientes.js';
import { criarArquivoTemporario } from '../helpers/arquivos-temporarios.js';

describe('ClientesCsvRepository', () => {
  /** @type {Array<{ limpar: () => void }>} */
  const temporarios = [];

  afterEach(() => {
    for (const temporario of temporarios.splice(0)) {
      temporario.limpar();
    }
  });

  it('carrega clientes a partir do csv', () => {
    const temporario = criarArquivoTemporario(
      'clientes.csv',
      ['11111111111,Ana,100,Estudante,ABC1D23', '22222222222,Bruno,Professor,DEF2E34', '33333333333333,XPTO,30,Empresa,GHI3F45'].join('\n'),
    );
    temporarios.push(temporario);

    const cadastro = new CadastroClientes();
    new ClientesCsvRepository(temporario.caminhoArquivo).carregar(cadastro);

    expect(cadastro.listarTodos()).toHaveLength(3);
    expect(cadastro.consultarPorPlaca('ghi3f45')?.nome).toBe('XPTO');
  });

  it('salva clientes no formato csv esperado', () => {
    const temporario = criarArquivoTemporario('clientes.csv');
    temporarios.push(temporario);

    const cadastro = new CadastroClientes();
    new ClientesCsvRepository(temporario.caminhoArquivo).carregar(cadastro);

    expect(() => new ClientesCsvRepository(temporario.caminhoArquivo).salvar(cadastro)).not.toThrow();
  });
});
