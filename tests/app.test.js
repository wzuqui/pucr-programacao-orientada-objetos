// @ts-check

import fs from 'fs';
import path from 'path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { App } from '../src/app.js';
import { criarDiretorioDadosTemporario } from './helpers/arquivos-temporarios.js';

describe('App CLI', () => {
  /** @type {Array<{ limpar: () => void }>} */
  const temporarios = [];

  afterEach(() => {
    vi.restoreAllMocks();

    for (const temporario of temporarios.splice(0)) {
      temporario.limpar();
    }
  });

  it('cadastra cliente com tipo numérico e valida campo obrigatório', () => {
    const dados = criarDiretorioDadosTemporario();
    temporarios.push(dados);
    const respostas = ['1', '1', '', 'Ana', '123', '12345678901', '100', '0'];
    const logs = [];

    vi.spyOn(console, 'log').mockImplementation(mensagem => {
      logs.push(String(mensagem));
    });

    const app = new App(() => respostas.shift() ?? '0', { dataDir: dados.diretorio });
    app.executar();

    const clientes = fs.readFileSync(path.join(dados.diretorio, 'clientes.csv'), 'utf-8');

    expect(clientes).toContain('12345678901,Ana,100,Estudante');
    expect(logs.join(' ')).toContain('Campo obrigatório.');
    expect(logs.join(' ')).toContain('CPF inválido.');
  });

  it('permite cancelar o cadastro com 0', () => {
    const dados = criarDiretorioDadosTemporario();
    temporarios.push(dados);
    const respostas = ['1', '0', '0'];

    vi.spyOn(console, 'log').mockImplementation(() => {});

    const app = new App(() => respostas.shift() ?? '0', { dataDir: dados.diretorio });
    app.executar();

    expect(fs.readFileSync(path.join(dados.diretorio, 'clientes.csv'), 'utf-8')).toBe('\n');
  });

  it('valida CNPJ conforme o tipo empresa', () => {
    const dados = criarDiretorioDadosTemporario();
    temporarios.push(dados);
    const respostas = ['1', '3', 'Empresa XPTO', '123', '12345678000199', '0', '0'];
    const logs = [];

    vi.spyOn(console, 'log').mockImplementation(mensagem => {
      logs.push(String(mensagem));
    });

    const app = new App(() => respostas.shift() ?? '0', { dataDir: dados.diretorio });
    app.executar();

    const clientes = fs.readFileSync(path.join(dados.diretorio, 'clientes.csv'), 'utf-8');

    expect(clientes).toContain('12345678000199,Empresa XPTO,0,Empresa');
    expect(logs.join(' ')).toContain('CNPJ inválido.');
  });

  it('valida datas em DD/MM/YYYY nos relatórios', () => {
    const dados = criarDiretorioDadosTemporario();
    temporarios.push(dados);
    const respostas = ['8', '1', '', '32/13/2026', '30/03/2026', '31/03/2026', '0'];
    const logs = [];

    vi.spyOn(console, 'log').mockImplementation(mensagem => {
      logs.push(String(mensagem));
    });

    const app = new App(() => respostas.shift() ?? '0', { dataDir: dados.diretorio });
    app.executar();

    expect(logs.join(' ')).toContain('Campo obrigatório.');
    expect(logs.join(' ')).toContain('Data inválida. Use DD/MM/YYYY.');
  });

  it('imprime arrecadação do período já separada por categoria', () => {
    const dados = criarDiretorioDadosTemporario();
    temporarios.push(dados);
    const respostas = [
      '1',
      '1',
      'Ana',
      '12345678901',
      '100',
      '4',
      '12345678901',
      'ABC1D23',
      '6',
      'ABC1D23',
      '7',
      'ABC1D23',
      '8',
      '1',
      '30/03/2026',
      '30/03/2026',
      '0',
    ];
    const logs = [];

    vi.spyOn(console, 'log').mockImplementation(mensagem => {
      logs.push(String(mensagem));
    });

    const app = new App(() => respostas.shift() ?? '0', { dataDir: dados.diretorio });
    app.executar();

    expect(logs.join(' ')).toContain('Arrecadação por período');
    expect(logs.join(' ')).toContain('Total geral: 20');
    expect(logs.join(' ')).toContain('Estudante: 20');
    expect(logs.join(' ')).toContain('Avulso: 0');
    expect(logs.join(' ')).toContain('Professor: 0');
    expect(logs.join(' ')).toContain('Empresa: 0');
    expect(logs.join(' ')).toContain('20');
  });

  it('lista clientes e veículos estacionados no menu principal', () => {
    const dados = criarDiretorioDadosTemporario();
    temporarios.push(dados);
    const respostas = ['1', '1', 'Ana', '12345678901', '100', '4', '12345678901', 'ABC1D23', '6', 'ABC1D23', '2', '3', '0'];
    const logs = [];

    vi.spyOn(console, 'log').mockImplementation(mensagem => {
      logs.push(String(mensagem));
    });

    const app = new App(() => respostas.shift() ?? '0', { dataDir: dados.diretorio });
    app.executar();

    expect(logs.join(' ')).toContain('Nome: Ana');
    expect(logs.join(' ')).toContain('Placa: ABC1D23');
    expect(logs.join(' ')).toContain('Entrada:');
  });

  it('imprime o top 10 anual formatado e incluindo avulsos', () => {
    const dados = criarDiretorioDadosTemporario();
    temporarios.push(dados);
    const respostas = [
      '1',
      '1',
      'Ana',
      '12345678901',
      '100',
      '4',
      '12345678901',
      'ABC1D23',
      '6',
      'ABC1D23',
      '7',
      'ABC1D23',
      '6',
      'ZZZ1Z99',
      '7',
      'ZZZ1Z99',
      '2',
      '10',
      '8',
      '6',
      '2026',
      '0',
    ];
    const logs = [];

    vi.spyOn(console, 'log').mockImplementation(mensagem => {
      logs.push(String(mensagem));
    });

    const app = new App(() => respostas.shift() ?? '0', { dataDir: dados.diretorio });
    app.executar();

    expect(logs.join(' ')).toContain('Top 10 clientes mais frequentes de 2026');
    expect(logs.join(' ')).toContain('1. Ana | Tipo: Estudante');
    expect(logs.join(' ')).toContain('2. ZZZ1Z99 | Tipo: Avulso');
  });
});
