# Sistema de Controle de Estacionamento

[https://github.com/wzuqui/pucr-programacao-orientada-objetos](https://github.com/wzuqui/pucr-programacao-orientada-objetos)

## Pré-requisitos

- Node.js instalado
- npm disponível no terminal

Instale as dependências do projeto:

```bash
npm install
```

## Como executar o programa

Para iniciar o programa no terminal:

```bash
npm start
```

ou

```bash
node ./src/index.js
```

O sistema abre em modo texto no terminal. Na inicialização, os dados em CSV são carregados para a memória. Ao sair do programa, os dados são salvos automaticamente.

## Como alterar parâmetros como tarifas

As tarifas ficam no arquivo `data/tarifas.txt`.

Valores atuais:

```txt
valorHoraAvulso=10
diariaAvulso=60
ingressoEstudante=20
diariaEmpresa=70
multaEmpresaPorDia=30
```

Para alterar, edite os valores numéricos desse arquivo antes de executar o programa novamente.

## Onde ficam os dados CSV

Os arquivos de dados ficam na pasta `data/`.

- `data/clientes.csv`: cadastro de clientes pré-cadastrados e suas placas
- `data/registros.csv`: registros de entrada e saída dos veículos
- `data/bloqueios-avulsos.csv`: placas de clientes avulsos impedidos de entrar

## Como executar tests

Para rodar todos os tests:

```bash
npm test
```

Para rodar os tests em modo watch:

```bash
npm run test:watch
```

Para rodar a checagem estática com `ts-check`:

```bash
npm run ts-check
```

![DIAGRAMA-UML](DIAGRAMA.png)
