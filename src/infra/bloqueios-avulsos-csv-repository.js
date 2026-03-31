// @ts-check

import fs from 'fs';

export class BloqueiosAvulsosCsvRepository {
  #caminhoArquivo;

  /**
   * @param {string} caminhoArquivo
   */
  constructor(caminhoArquivo) {
    this.#caminhoArquivo = caminhoArquivo;
  }

  /**
   * @param {import('../services/registro-entradas-saidas.js').RegistroEntradasSaidas} registroEntradasSaidas
   */
  carregar(registroEntradasSaidas) {
    if (!fs.existsSync(this.#caminhoArquivo)) {
      return;
    }

    const conteudo = fs.readFileSync(this.#caminhoArquivo, 'utf-8');
    const linhas = conteudo.split(/\r?\n/).filter(linha => linha.trim().length > 0);

    for (const linha of linhas) {
      registroEntradasSaidas.carregarPlacaAvulsaBloqueada(linha.trim());
    }
  }

  /**
   * @param {import('../services/registro-entradas-saidas.js').RegistroEntradasSaidas} registroEntradasSaidas
   */
  salvar(registroEntradasSaidas) {
    fs.writeFileSync(
      this.#caminhoArquivo,
      `${registroEntradasSaidas.listarPlacasAvulsasBloqueadas().join('\n')}\n`,
      'utf-8',
    );
  }
}
