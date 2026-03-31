// @ts-check

import fs from 'fs';

import { TicketEstacionamento } from '../entities/ticket-estacionamento.js';

export class RegistrosCsvRepository {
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

    // O CSV de registros foi ampliado em relação ao exemplo do enunciado
    // para persistir todos os campos financeiros e operacionais do ticket.
    // Tickets abertos e fechados são reidratados integralmente do CSV.
    const conteudo = fs.readFileSync(this.#caminhoArquivo, 'utf-8');
    const linhas = conteudo.split(/\r?\n/).filter(linha => linha.trim().length > 0);

    for (const linha of linhas) {
      const [codigo, placa, tipoCliente, clienteId, dataEntrada, dataSaida, custo, descontoId, valorDesconto, valorDevido, valorPago] = linha
        .split(',')
        .map(coluna => coluna.trim());

      registroEntradasSaidas.carregarTicket(
        new TicketEstacionamento({
          codigo: Number(codigo),
          placa,
          tipoCliente,
          clienteId,
          dataEntrada: new Date(dataEntrada),
          dataSaida: dataSaida ? new Date(dataSaida) : null,
          custo: Number(custo || 0),
          descontoId: descontoId || 'nenhum',
          valorDesconto: Number(valorDesconto || 0),
          valorDevido: Number(valorDevido || 0),
          valorPago: Number(valorPago || 0),
        }),
      );
    }
  }

  /**
   * @param {import('../services/registro-entradas-saidas.js').RegistroEntradasSaidas} registroEntradasSaidas
   */
  salvar(registroEntradasSaidas) {
    fs.writeFileSync(this.#caminhoArquivo, `${registroEntradasSaidas.toCSVLines().join('\n')}\n`, 'utf-8');
  }
}
