// @ts-check

import PromptSync from 'prompt-sync';

import { App } from './app.js';

const prompt = PromptSync({ sigint: true });
const app = new App(prompt);

try {
  app.executar();
} finally {
  app.salvar();
}
