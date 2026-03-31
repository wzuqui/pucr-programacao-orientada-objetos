// @ts-check

import fs from 'fs';

import { Empresa } from '../entities/empresa.js';
import { Estudante } from '../entities/estudante.js';
import { Professor } from '../entities/professor.js';

export class ClientesCsvRepository {
  #caminhoArquivo;

  /**
   * @param {string} caminhoArquivo
   */
  constructor(caminhoArquivo) {
    this.#caminhoArquivo = caminhoArquivo;
  }

  /**
   * @param {import('../services/cadastro-clientes.js').CadastroClientes} cadastroClientes
   */
  carregar(cadastroClientes) {
    if (!fs.existsSync(this.#caminhoArquivo)) {
      return;
    }

    // Toda a persistência é carregada em memória na inicialização.
    const conteudo = fs.readFileSync(this.#caminhoArquivo, 'utf-8');
    const linhas = conteudo.split(/\r?\n/).filter(linha => linha.trim().length > 0);

    for (const linha of linhas) {
      const cols = linha.split(',').map(coluna => coluna.trim());
      const campo2 = cols[2] || '';
      const ehNumero = !Number.isNaN(Number(campo2));

      if (ehNumero && cols[3]?.toUpperCase() === 'ESTUDANTE') {
        const [cpf, nome, saldoStr, , ...placas] = cols;
        const estudante = new Estudante(cpf, nome, Number(saldoStr));

        for (const placa of placas) {
          if (placa) {
            estudante.adicionarPlaca(placa);
          }
        }

        cadastroClientes.cadastrar(estudante);
        continue;
      }

      if (campo2.toUpperCase() === 'PROFESSOR') {
        const [cpf, nome, , ...placas] = cols;
        const professor = new Professor(cpf, nome);

        for (const placa of placas) {
          if (placa) {
            professor.adicionarPlaca(placa);
          }
        }

        cadastroClientes.cadastrar(professor);
        continue;
      }

      if (ehNumero && cols[3]?.toUpperCase() === 'EMPRESA') {
        const [cnpj, nome, debitoStr, , ...placas] = cols;
        const empresa = new Empresa(cnpj, nome, Number(debitoStr));

        for (const placa of placas) {
          if (placa) {
            empresa.adicionarPlaca(placa);
          }
        }

        cadastroClientes.cadastrar(empresa);
      }
    }
  }

  /**
   * @param {import('../services/cadastro-clientes.js').CadastroClientes} cadastroClientes
   */
  salvar(cadastroClientes) {
    fs.writeFileSync(this.#caminhoArquivo, `${cadastroClientes.toCSVLines().join('\n')}\n`, 'utf-8');
  }
}
