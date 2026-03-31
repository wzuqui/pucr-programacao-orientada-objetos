// @ts-check

import { afterEach, describe, expect, it } from 'vitest';

import { ArquivoTarifas } from '../../src/infra/arquivo-tarifas.js';
import { criarArquivoTemporario } from '../helpers/arquivos-temporarios.js';

describe('ArquivoTarifas', () => {
  /** @type {Array<{ limpar: () => void }>} */
  const temporarios = [];

  afterEach(() => {
    for (const temporario of temporarios.splice(0)) {
      temporario.limpar();
    }
  });

  it('lê as tarifas do arquivo texto', () => {
    const temporario = criarArquivoTemporario(
      'tarifas.txt',
      ['valorHoraAvulso=15', 'diariaAvulso=70', 'ingressoEstudante=25', 'diariaEmpresa=80', 'multaEmpresaPorDia=35'].join('\n'),
    );
    temporarios.push(temporario);

    expect(new ArquivoTarifas(temporario.caminhoArquivo).carregar()).toEqual({
      valorHoraAvulso: 15,
      diariaAvulso: 70,
      ingressoEstudante: 25,
      diariaEmpresa: 80,
      multaEmpresaPorDia: 35,
    });
  });
});
