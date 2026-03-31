// @ts-check
import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * @param {string} nome
 * @param {string} conteudo
 */
export function criarArquivoTemporario(nome, conteudo = '') {
  const diretorio = fs.mkdtempSync(path.join(os.tmpdir(), 'pucrs-poo-willian-zuqui-'));
  const caminhoArquivo = path.join(diretorio, nome);
  fs.writeFileSync(caminhoArquivo, conteudo, 'utf-8');

  return {
    diretorio,
    caminhoArquivo,
    limpar() {
      fs.rmSync(diretorio, { recursive: true, force: true });
    },
  };
}

export function criarDiretorioDadosTemporario() {
  const diretorio = fs.mkdtempSync(path.join(os.tmpdir(), 'pucrs-poo-willian-zuqui-data-'));

  fs.writeFileSync(path.join(diretorio, 'clientes.csv'), '', 'utf-8');
  fs.writeFileSync(path.join(diretorio, 'registros.csv'), '', 'utf-8');
  fs.writeFileSync(path.join(diretorio, 'bloqueios-avulsos.csv'), '', 'utf-8');
  fs.writeFileSync(
    path.join(diretorio, 'tarifas.txt'),
    ['valorHoraAvulso=10', 'diariaAvulso=60', 'ingressoEstudante=20', 'diariaEmpresa=70', 'multaEmpresaPorDia=30'].join('\n'),
    'utf-8',
  );

  return {
    diretorio,
    limpar() {
      fs.rmSync(diretorio, { recursive: true, force: true });
    },
  };
}
