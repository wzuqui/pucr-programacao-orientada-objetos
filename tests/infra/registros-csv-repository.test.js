// @ts-check

import { afterEach, describe, expect, it } from 'vitest';

import { RegistrosCsvRepository } from '../../src/infra/registros-csv-repository.js';
import { CadastroClientes } from '../../src/services/cadastro-clientes.js';
import { RegistroEntradasSaidas } from '../../src/services/registro-entradas-saidas.js';
import { criarArquivoTemporario } from '../helpers/arquivos-temporarios.js';
import { criarTarifasPadrao } from '../helpers/criar-cenario.js';

describe('RegistrosCsvRepository', () => {
  /** @type {Array<{ limpar: () => void }>} */
  const temporarios = [];

  afterEach(() => {
    for (const temporario of temporarios.splice(0)) {
      temporario.limpar();
    }
  });

  it('carrega registros e preserva ticket aberto', () => {
    const temporario = criarArquivoTemporario(
      'registros.csv',
      ['1,AAA1A11,Avulso,AAA1A11,2026-03-29T08:00:00.000Z,,0,nenhum,0,0,0', '2,BBB2B22,Avulso,BBB2B22,2026-03-29T09:00:00.000Z,2026-03-29T11:00:00.000Z,20,nenhum,0,20,20'].join('\n'),
    );
    temporarios.push(temporario);

    const registro = new RegistroEntradasSaidas(new CadastroClientes(), criarTarifasPadrao());
    new RegistrosCsvRepository(temporario.caminhoArquivo).carregar(registro);

    expect(registro.consultarTicketAbertoPorPlaca('AAA1A11')).not.toBeNull();
    expect([...registro]).toHaveLength(2);
  });

  it('salva registros em csv', () => {
    const temporario = criarArquivoTemporario('registros.csv');
    temporarios.push(temporario);

    const registro = new RegistroEntradasSaidas(new CadastroClientes(), criarTarifasPadrao());
    registro.autorizarEntrada('AAA1A11', new Date('2026-03-29T08:00:00Z'));
    registro.processarSaida('AAA1A11', new Date('2026-03-29T10:00:00Z'), 20, false);

    const repository = new RegistrosCsvRepository(temporario.caminhoArquivo);
    repository.salvar(registro);

    expect(repository.carregar.bind(repository, new RegistroEntradasSaidas(new CadastroClientes(), criarTarifasPadrao()))).not.toThrow();
  });
});
