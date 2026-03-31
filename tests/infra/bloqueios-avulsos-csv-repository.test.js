// @ts-check

import { afterEach, describe, expect, it } from 'vitest';

import { BloqueiosAvulsosCsvRepository } from '../../src/infra/bloqueios-avulsos-csv-repository.js';
import { CadastroClientes } from '../../src/services/cadastro-clientes.js';
import { RegistroEntradasSaidas } from '../../src/services/registro-entradas-saidas.js';
import { criarArquivoTemporario } from '../helpers/arquivos-temporarios.js';
import { criarTarifasPadrao } from '../helpers/criar-cenario.js';

describe('BloqueiosAvulsosCsvRepository', () => {
  /** @type {Array<{ limpar: () => void }>} */
  const temporarios = [];

  afterEach(() => {
    for (const temporario of temporarios.splice(0)) {
      temporario.limpar();
    }
  });

  it('carrega e salva bloqueios de avulsos', () => {
    const temporario = criarArquivoTemporario('bloqueios-avulsos.csv', 'AAA1A11\nBBB2B22\n');
    temporarios.push(temporario);

    const registro = new RegistroEntradasSaidas(new CadastroClientes(), criarTarifasPadrao());
    const repository = new BloqueiosAvulsosCsvRepository(temporario.caminhoArquivo);

    repository.carregar(registro);

    expect(registro.listarPlacasAvulsasBloqueadas()).toEqual(['AAA1A11', 'BBB2B22']);

    repository.salvar(registro);

    expect(registro.listarImpedidos()).toHaveLength(2);
  });
});
