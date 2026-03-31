// @ts-check

import fs from 'fs';
import path from 'path';

import { Empresa } from './entities/empresa.js';
import { Estudante } from './entities/estudante.js';
import { Professor } from './entities/professor.js';
import { ArquivoTarifas } from './infra/arquivo-tarifas.js';
import { BloqueiosAvulsosCsvRepository } from './infra/bloqueios-avulsos-csv-repository.js';
import { ClientesCsvRepository } from './infra/clientes-csv-repository.js';
import { RegistrosCsvRepository } from './infra/registros-csv-repository.js';
import { CadastroClientes } from './services/cadastro-clientes.js';
import { RegistroEntradasSaidas } from './services/registro-entradas-saidas.js';
import { RelatoriosGerenciais } from './services/relatorios-gerenciais.js';

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  blue: '\x1b[34m',
  gray: '\x1b[90m',
};

export class App {
  #prompt;
  #cadastroClientes;
  #registroEntradasSaidas;
  #relatoriosGerenciais;
  #clientesRepository;
  #registrosRepository;
  #bloqueiosRepository;

  /**
   * @param {(mensagem: string) => string} prompt
   * @param {{ dataDir?: string }} [opcoes]
   */
  constructor(prompt, opcoes = {}) {
    this.#prompt = prompt;
    this.#cadastroClientes = new CadastroClientes();

    const dataDir = opcoes.dataDir ?? path.resolve('data');
    this.#garantirArquivosBase(dataDir);
    const tarifas = new ArquivoTarifas(path.join(dataDir, 'tarifas.txt')).carregar();

    this.#registroEntradasSaidas = new RegistroEntradasSaidas(this.#cadastroClientes, tarifas);
    this.#relatoriosGerenciais = new RelatoriosGerenciais(this.#registroEntradasSaidas, this.#cadastroClientes);
    this.#clientesRepository = new ClientesCsvRepository(path.join(dataDir, 'clientes.csv'));
    this.#registrosRepository = new RegistrosCsvRepository(path.join(dataDir, 'registros.csv'));
    this.#bloqueiosRepository = new BloqueiosAvulsosCsvRepository(path.join(dataDir, 'bloqueios-avulsos.csv'));

    this.#carregarDados();
  }

  executar() {
    let executando = true;

    while (executando) {
      console.log(this.#titulo('\nMenu Principal'));
      console.log(this.#menuItem('1. Cadastrar cliente'));
      console.log(this.#menuItem('2. Listar clientes'));
      console.log(this.#menuItem('3. Listar veículos estacionados'));
      console.log(this.#menuItem('4. Adicionar placa'));
      console.log(this.#menuItem('5. Remover placa'));
      console.log(this.#menuItem('6. Autorizar entrada'));
      console.log(this.#menuItem('7. Processar saída'));
      console.log(this.#menuItem('8. Relatórios'));
      console.log(this.#menuItem('9. Salvar'));
      console.log(this.#menuItem('0. Sair'));

      const opcao = this.#lerOpcao(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], 'Escolha uma opção: ');

      try {
        switch (opcao) {
          case '1':
            this.#cadastrarCliente();
            break;
          case '2':
            this.#listarClientes();
            break;
          case '3':
            this.#listarVeiculosEstacionados();
            break;
          case '4':
            this.#adicionarPlaca();
            break;
          case '5':
            this.#removerPlaca();
            break;
          case '6':
            this.#autorizarEntrada();
            break;
          case '7':
            this.#processarSaida();
            break;
          case '8':
            this.#menuRelatorios();
            break;
          case '9':
            this.salvar();
            console.log(this.#sucesso('Dados salvos.'));
            break;
          case '0':
            this.salvar();
            executando = false;
            break;
        }
      } catch (error) {
        console.log(this.#erro(`Erro: ${error instanceof Error ? error.message : String(error)}`));
      }
    }
  }

  salvar() {
    this.#clientesRepository.salvar(this.#cadastroClientes);
    this.#registrosRepository.salvar(this.#registroEntradasSaidas);
    this.#bloqueiosRepository.salvar(this.#registroEntradasSaidas);
  }

  /**
   * @param {string} dataDir
   */
  #garantirArquivosBase(dataDir) {
    fs.mkdirSync(dataDir, { recursive: true });

    for (const nomeArquivo of ['clientes.csv', 'registros.csv', 'bloqueios-avulsos.csv']) {
      const caminho = path.join(dataDir, nomeArquivo);

      if (!fs.existsSync(caminho)) {
        fs.writeFileSync(caminho, '', 'utf-8');
      }
    }

    const caminhoTarifas = path.join(dataDir, 'tarifas.txt');

    if (!fs.existsSync(caminhoTarifas)) {
      fs.writeFileSync(
        caminhoTarifas,
        ['valorHoraAvulso=10', 'diariaAvulso=60', 'ingressoEstudante=20', 'diariaEmpresa=70', 'multaEmpresaPorDia=30'].join('\n'),
        'utf-8',
      );
    }
  }

  #carregarDados() {
    this.#clientesRepository.carregar(this.#cadastroClientes);
    this.#registrosRepository.carregar(this.#registroEntradasSaidas);
    this.#bloqueiosRepository.carregar(this.#registroEntradasSaidas);
  }

  #cadastrarCliente() {
    console.log(this.#titulo('\nCadastrar Cliente'));
    console.log(this.#menuItem('1. Estudante'));
    console.log(this.#menuItem('2. Professor'));
    console.log(this.#menuItem('3. Empresa'));
    console.log(this.#menuItem('0. Cancelar'));

    const opcaoTipo = this.#lerOpcao(['0', '1', '2', '3'], 'Tipo: ');

    if (opcaoTipo === '0') {
      return;
    }

    const nome = this.#lerTextoObrigatorio('Nome: ');

    if (nome === null) {
      return;
    }

    if (opcaoTipo === '1') {
      const cpf = this.#lerDocumentoObrigatorio('CPF', 11);
      const saldo = this.#lerNumeroObrigatorio('Saldo inicial: ', false);

      if (cpf === null || saldo === null) {
        return;
      }

      this.#cadastroClientes.cadastrar(new Estudante(cpf, nome, saldo));
      console.log(this.#sucesso('Cliente cadastrado.'));
      return;
    }

    if (opcaoTipo === '2') {
      const cpf = this.#lerDocumentoObrigatorio('CPF', 11);

      if (cpf === null) {
        return;
      }

      this.#cadastroClientes.cadastrar(new Professor(cpf, nome));
      console.log(this.#sucesso('Cliente cadastrado.'));
      return;
    }

    const cnpj = this.#lerDocumentoObrigatorio('CNPJ', 14);
    const debito = this.#lerNumeroObrigatorio('Débito inicial: ', false);

    if (cnpj === null || debito === null) {
      return;
    }

    this.#cadastroClientes.cadastrar(new Empresa(cnpj, nome, debito));
    console.log(this.#sucesso('Cliente cadastrado.'));
  }

  #adicionarPlaca() {
    console.log(this.#titulo('\nAdicionar Placa'));
    console.log(this.#menuItem('0. Voltar'));

    const cpfCnpj = this.#lerTextoObrigatorio('CPF/CNPJ: ', true);

    if (cpfCnpj === null) {
      return;
    }

    const placa = this.#lerTextoObrigatorio('Placa: ', true);

    if (placa === null) {
      return;
    }

    this.#cadastroClientes.adicionarPlaca(cpfCnpj, placa);
    console.log(this.#sucesso('Placa adicionada.'));
  }

  #listarClientes() {
    const clientes = [...this.#cadastroClientes];

    if (clientes.length === 0) {
      console.log(this.#aviso('Nenhum cliente cadastrado.'));
      return;
    }

    for (const cliente of clientes) {
      console.log(this.#info(
        [
          `Tipo: ${cliente.tipo}`,
          `Nome: ${cliente.nome}`,
          `CPF/CNPJ: ${cliente.cpfCnpj}`,
          `Placas: ${cliente.listarPlacas().join(', ') || 'nenhuma'}`,
        ].join(' | '),
      ));
    }
  }

  #listarVeiculosEstacionados() {
    /** @type {import('./entities/ticket-estacionamento.js').TicketEstacionamento[]} */
    const ticketsAbertos = [];

    for (const ticket of this.#registroEntradasSaidas) {
      if (ticket.estaAberto) {
        ticketsAbertos.push(ticket);
      }
    }

    if (ticketsAbertos.length === 0) {
      console.log(this.#aviso('Nenhum veículo estacionado no momento.'));
      return;
    }

    for (const ticket of ticketsAbertos) {
      console.log(this.#info(
        [
          `Placa: ${ticket.placa}`,
          `Tipo: ${ticket.tipoCliente}`,
          `Cliente: ${ticket.clienteId}`,
          `Entrada: ${this.#formatarDataHora(ticket.dataEntrada)}`,
        ].join(' | '),
      ));
    }
  }

  #removerPlaca() {
    console.log(this.#titulo('\nRemover Placa'));
    console.log(this.#menuItem('0. Voltar'));

    const cpfCnpj = this.#lerTextoObrigatorio('CPF/CNPJ: ', true);

    if (cpfCnpj === null) {
      return;
    }

    const placa = this.#lerTextoObrigatorio('Placa: ', true);

    if (placa === null) {
      return;
    }

    this.#cadastroClientes.removerPlaca(cpfCnpj, placa);
    console.log(this.#sucesso('Placa removida.'));
  }

  #autorizarEntrada() {
    console.log(this.#titulo('\nAutorizar Entrada'));
    console.log(this.#menuItem('0. Voltar'));
    const placa = this.#lerTextoObrigatorio('Placa: ', true);

    if (placa === null) {
      return;
    }

    const ticket = this.#registroEntradasSaidas.autorizarEntrada(placa);
    console.log(this.#sucesso(`Entrada autorizada. Ticket ${ticket.codigo}. Entrada: ${this.#formatarDataHora(ticket.dataEntrada)}.`));
  }

  #processarSaida() {
    console.log(this.#titulo('\nProcessar Saída'));
    console.log(this.#menuItem('0. Voltar'));
    const placa = this.#lerTextoObrigatorio('Placa: ', true);

    if (placa === null) {
      return;
    }

    const ticket = this.#registroEntradasSaidas.consultarTicketAbertoPorPlaca(placa);

    if (!ticket) {
      throw new Error('Ticket aberto não encontrado.');
    }

    let valorPago = 0;
    let recusaPagamento = false;

    if (ticket.tipoCliente === 'Avulso') {
      console.log(this.#menuItem('\n1. Sim'));
      console.log(this.#menuItem('2. Não'));
      console.log(this.#menuItem('0. Cancelar'));

      const opcaoRecusa = this.#lerOpcao(['0', '1', '2'], 'Recusou pagamento? ');

      if (opcaoRecusa === '0') {
        return;
      }

      recusaPagamento = opcaoRecusa === '1';

      if (!recusaPagamento) {
        const valorPagoInformado = this.#lerNumeroObrigatorio('Valor pago: ', false, true);

        if (valorPagoInformado === null) {
          return;
        }

        valorPago = valorPagoInformado;
      }
    }

    const ticketFechado = this.#registroEntradasSaidas.processarSaida(placa, new Date(), valorPago, recusaPagamento);
    console.log(this.#sucesso(`Saída liberada em ${this.#formatarDataHora(ticketFechado.dataSaida)}.`));
    console.log(this.#info(`Valor devido: ${ticketFechado.valorDevido}.`));
    console.log(this.#info(`Desconto: ${ticketFechado.descontoId} (${ticketFechado.valorDesconto}).`));
    console.log(this.#info(`Valor pago: ${ticketFechado.valorPago}.`));
  }

  #menuRelatorios() {
    console.log(this.#titulo('\nRelatórios'));
    console.log(this.#menuItem('1. Arrecadação no período'));
    console.log(this.#menuItem('2. Situação do cliente'));
    console.log(this.#menuItem('3. Registros de cliente no período'));
    console.log(this.#menuItem('4. Registros de avulso no período'));
    console.log(this.#menuItem('5. Impedidos'));
    console.log(this.#menuItem('6. Top 10 frequentes do ano'));
    console.log(this.#menuItem('0. Voltar'));

    const opcao = this.#lerOpcao(['0', '1', '2', '3', '4', '5', '6'], 'Escolha uma opção: ');

    switch (opcao) {
      case '0':
        return;
      case '1': {
        console.log(this.#menuItem('\n0. Cancelar'));
        const inicio = this.#lerDataObrigatoria('Data inicial (DD/MM/YYYY): ', true);
        const fim = this.#lerDataObrigatoria('Data final (DD/MM/YYYY): ', true);

        if (!inicio || !fim) {
          return;
        }

        this.#imprimirArrecadacaoPorPeriodo(inicio, this.#fimDoDia(fim));
        return;
      }
      case '2': {
        console.log('\n0. Cancelar');
        const cpfCnpj = this.#lerTextoObrigatorio('CPF/CNPJ: ', true);

        if (cpfCnpj === null) {
          return;
        }

        const situacao = this.#relatoriosGerenciais.situacaoCliente(cpfCnpj);
        console.log(this.#info(`Cliente: ${situacao.cliente}`));
        console.log(this.#info(`Tipo: ${situacao.tipo}`));
        console.log(this.#info(`Veículos estacionados: ${situacao.placasEstacionadas.join(', ') || 'nenhum'}`));
        console.log(this.#info(`Saldo/Débito: ${situacao.saldoOuDebito}`));
        return;
      }
      case '3': {
        console.log(this.#menuItem('\n0. Cancelar'));
        const cpfCnpj = this.#lerTextoObrigatorio('CPF/CNPJ: ', true);

        if (cpfCnpj === null) {
          return;
        }

        const inicio = this.#lerDataObrigatoria('Data inicial (DD/MM/YYYY): ', true);
        const fim = this.#lerDataObrigatoria('Data final (DD/MM/YYYY): ', true);

        if (!inicio || !fim) {
          return;
        }

        this.#imprimirTickets(this.#relatoriosGerenciais.registrosClientePorPeriodo(cpfCnpj, inicio, this.#fimDoDia(fim)));
        return;
      }
      case '4': {
        console.log(this.#menuItem('\n0. Cancelar'));
        const placa = this.#lerTextoObrigatorio('Placa: ', true);

        if (placa === null) {
          return;
        }

        const inicio = this.#lerDataObrigatoria('Data inicial (DD/MM/YYYY): ', true);
        const fim = this.#lerDataObrigatoria('Data final (DD/MM/YYYY): ', true);

        if (!inicio || !fim) {
          return;
        }

        this.#imprimirTickets(this.#relatoriosGerenciais.registrosAvulsoPorPeriodo(placa, inicio, this.#fimDoDia(fim)));
        return;
      }
      case '5':
        console.log(this.#info(this.#relatoriosGerenciais.listarImpedidos().join('\n')));
        return;
      case '6': {
        console.log(this.#menuItem('\n0. Cancelar'));
        const ano = this.#lerNumeroObrigatorio('Ano: ', true);

        if (ano === null) {
          return;
        }

        this.#imprimirTop10(ano);
        return;
      }
      default:
        console.log('Opção inválida.');
    }
  }

  /**
   * @param {string[]} opcoesValidas
   * @param {string} mensagem
   */
  #lerOpcao(opcoesValidas, mensagem) {
    while (true) {
      const valor = this.#prompt(mensagem).trim();

      if (opcoesValidas.includes(valor)) {
        return valor;
      }

      console.log(this.#erro('Opção inválida.'));
    }
  }

  /**
   * @param {string} mensagem
   * @param {boolean} [cancelavel]
   */
  #lerTextoObrigatorio(mensagem, cancelavel = false) {
    while (true) {
      const valor = this.#prompt(mensagem).trim();

      if (cancelavel && valor === '0') {
        return null;
      }

      if (valor.length > 0) {
        return valor;
      }

      console.log(this.#erro('Campo obrigatório.'));
    }
  }

  /**
   * @param {string} rotulo
   * @param {number} tamanhoEsperado
   */
  #lerDocumentoObrigatorio(rotulo, tamanhoEsperado) {
    while (true) {
      const entrada = this.#lerTextoObrigatorio(`${rotulo}: `);

      if (entrada === null) {
        return null;
      }

      const documento = entrada.replace(/\D/g, '');

      if (documento.length === tamanhoEsperado) {
        return documento;
      }

      console.log(this.#erro(`${rotulo} inválido.`));
    }
  }

  /**
   * @param {string} mensagem
   * @param {boolean} [cancelavel]
   * @param {boolean} [aceitarZero]
   */
  #lerNumeroObrigatorio(mensagem, cancelavel = false, aceitarZero = true) {
    while (true) {
      const valor = this.#prompt(mensagem).trim();

      if (cancelavel && valor === '0') {
        return null;
      }

      if (valor.length === 0) {
        console.log(this.#erro('Campo obrigatório.'));
        continue;
      }

      const numero = Number(valor.replace(',', '.'));

      if (Number.isNaN(numero)) {
        console.log(this.#erro('Número inválido.'));
        continue;
      }

      if (!aceitarZero && numero < 0) {
        console.log(this.#erro('Número inválido.'));
        continue;
      }

      return numero;
    }
  }

  /**
   * @param {string} mensagem
   * @param {boolean} [cancelavel]
   */
  #lerDataObrigatoria(mensagem, cancelavel = false) {
    while (true) {
      const valor = this.#prompt(mensagem).trim();

      if (cancelavel && valor === '0') {
        return null;
      }

      if (valor.length === 0) {
        console.log(this.#erro('Campo obrigatório.'));
        continue;
      }

      const data = this.#parseData(valor);

      if (data) {
        return data;
      }

      console.log(this.#erro('Data inválida. Use DD/MM/YYYY.'));
    }
  }

  /**
   * @param {string} texto
   */
  #parseData(texto) {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);

    if (!match) {
      return null;
    }

    const dia = Number(match[1]);
    const mes = Number(match[2]);
    const ano = Number(match[3]);
    const data = new Date(ano, mes - 1, dia, 0, 0, 0, 0);

    if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
      return null;
    }

    return data;
  }

  /**
   * @param {Date} data
   */
  #fimDoDia(data) {
    return new Date(data.getFullYear(), data.getMonth(), data.getDate(), 23, 59, 59, 999);
  }

  /**
   * @param {Date | null} data
   */
  #formatarDataHora(data) {
    if (!data) {
      return 'aberto';
    }

    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = String(data.getFullYear());
    const hora = String(data.getHours()).padStart(2, '0');
    const minuto = String(data.getMinutes()).padStart(2, '0');

    return `${dia}/${mes}/${ano} ${hora}:${minuto}`;
  }

  /**
   * @param {import('./entities/ticket-estacionamento.js').TicketEstacionamento[]} tickets
   */
  #imprimirTickets(tickets) {
    if (tickets.length === 0) {
      console.log(this.#aviso('Nenhum registro encontrado.'));
      return;
    }

    for (const ticket of tickets) {
      console.log(this.#info(
        [
          `Placa: ${ticket.placa}`,
          `Tipo: ${ticket.tipoCliente}`,
          `Entrada: ${this.#formatarDataHora(ticket.dataEntrada)}`,
          `Saída: ${this.#formatarDataHora(ticket.dataSaida)}`,
          `Devido: ${ticket.valorDevido}`,
        ].join(' | '),
      ));
    }
  }

  /**
   * @param {Date} inicio
   * @param {Date} fim
   */
  #imprimirArrecadacaoPorPeriodo(inicio, fim) {
    const categorias = ['Avulso', 'Estudante', 'Professor', 'Empresa'];
    const totalGeral = this.#relatoriosGerenciais.totalArrecadadoPorPeriodo(inicio, fim);

    console.log(this.#titulo('\nArrecadação por período'));
    console.log(this.#info(`Período: ${this.#formatarData(inicio)} até ${this.#formatarData(fim)}`));
    console.log(this.#sucesso(`Total geral: ${totalGeral}`));

    for (const categoria of categorias) {
      const totalCategoria = this.#relatoriosGerenciais.totalArrecadadoPorPeriodo(inicio, fim, [categoria]);
      console.log(this.#info(`${categoria}: ${totalCategoria}`));
    }
  }

  /**
   * @param {number} ano
   */
  #imprimirTop10(ano) {
    const ranking = this.#relatoriosGerenciais.top10ClientesMaisFrequentes(ano);

    console.log(this.#titulo(`\nTop 10 clientes mais frequentes de ${ano}`));

    if (ranking.length === 0) {
      console.log(this.#aviso('Nenhum registro encontrado para o ano informado.'));
      return;
    }

    let posicao = 1;

    for (const item of ranking) {
      console.log(
        this.#info(
          `${posicao}. ${item.nome} | Tipo: ${item.tipo} | Identificador: ${item.clienteId} | Entradas: ${item.totalEntradas}`,
        ),
      );
      posicao += 1;
    }
  }

  /**
   * @param {Date} data
   */
  #formatarData(data) {
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = String(data.getFullYear());

    return `${dia}/${mes}/${ano}`;
  }

  /**
   * @param {string} texto
   */
  #titulo(texto) {
    return `${ANSI.bold}${ANSI.cyan}${texto}${ANSI.reset}`;
  }

  /**
   * @param {string} texto
   */
  #menuItem(texto) {
    return `${ANSI.blue}${texto}${ANSI.reset}`;
  }

  /**
   * @param {string} texto
   */
  #sucesso(texto) {
    return `${ANSI.green}${texto}${ANSI.reset}`;
  }

  /**
   * @param {string} texto
   */
  #erro(texto) {
    return `${ANSI.red}${texto}${ANSI.reset}`;
  }

  /**
   * @param {string} texto
   */
  #aviso(texto) {
    return `${ANSI.yellow}${texto}${ANSI.reset}`;
  }

  /**
   * @param {string} texto
   */
  #info(texto) {
    return `${ANSI.magenta}${texto}${ANSI.reset}`;
  }
}
