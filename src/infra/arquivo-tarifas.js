// @ts-check

import fs from 'fs';
import path from 'path';

export class ArquivoTarifas {
  #caminhoArquivo;

  /**
   * @param {string} caminhoArquivo
   */
  constructor(caminhoArquivo) {
    this.#caminhoArquivo = caminhoArquivo;
  }

  carregar() {
    const conteudo = fs.readFileSync(this.#caminhoArquivo, 'utf-8');
    /** @type {Record<string, number>} */
    const tarifas = {};

    for (const linha of conteudo.split(/\r?\n/)) {
      const texto = linha.trim();

      if (!texto || texto.startsWith('#')) {
        continue;
      }

      const [chave, valor] = texto.split('=').map(parte => parte.trim());
      tarifas[chave] = Number(valor);
    }

    return {
      valorHoraAvulso: tarifas.valorHoraAvulso ?? 10,
      diariaAvulso: tarifas.diariaAvulso ?? 60,
      ingressoEstudante: tarifas.ingressoEstudante ?? 20,
      diariaEmpresa: tarifas.diariaEmpresa ?? 70,
      multaEmpresaPorDia: tarifas.multaEmpresaPorDia ?? 30,
    };
  }

  static criarCaminhoPadrao() {
    return path.resolve('data', 'tarifas.txt');
  }
}
