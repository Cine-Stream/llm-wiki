# LLM Wiki — CineStream

Wiki local e portável para os laboratórios de Banco de Dados II do projeto CineStream. O conhecimento é armazenado em Markdown com metadados OKF v0.3.

## Pré-requisitos

- Node.js 22 ou superior
- npm
- Git opcional para versionamento

## Instalação

```powershell
npm install
npm run build
```

## Executar

```powershell
npm start
```

Abra `http://localhost:3000`.

## Comandos

```powershell
npm start          # iniciar a Wiki
npm run lint       # validar frontmatter, fontes, links e índice
npm test           # executar testes básicos
npm run ingest -- "C:\caminho\para\fonte.pdf"
npm run query -- "O que foi registrado sobre RLS?"
```

## Estrutura

- `knowledge/index.md`: índice do bundle.
- `knowledge/log.md`: histórico de alterações.
- `knowledge/raw/`: fontes originais preservadas.
- `knowledge/conceitos/`: páginas Markdown derivadas.
- `src/server.ts`: interface web local e busca textual.
- `src/lint.ts`: verificador de integridade.
- `src/ingest.ts`: importação segura de novas fontes.

## Modelo de operação

A Wiki não exige banco de dados, embeddings ou chave de API. Ela pode ser consultada diretamente pelos arquivos Markdown e pela interface local.

### Consulta

- `/consultar`: pergunta em linguagem natural com contexto das páginas recuperadas.
- `npm run query -- "pergunta"`: consulta no terminal.
- Sem `LLM_API_KEY`: resposta determinística baseada nas páginas.
- Com `LLM_API_KEY`: resposta gerada por endpoint OpenAI-compatible usando somente o contexto da Wiki.

### Ingestão e revisão

- `/ingest`: informa o caminho local da fonte e cria um draft.
- `npm run ingest -- "C:\caminho\fonte.pdf"`: cria o draft no terminal.
- `/revisao`: lista drafts pendentes e registra aprovação humana.
- A origem preservada em `knowledge/raw/` nunca é sobrescrita; fontes duplicadas são detectadas por SHA-256.
- Nenhuma alteração automática é aplicada aos conceitos sem revisão humana.

## Variáveis de ambiente

- `PORT`: porta HTTP do servidor. Padrão: `3000`.
- `LLM_API_KEY`: credencial opcional do provedor OpenAI-compatible.
- `LLM_BASE_URL`: endpoint opcional. Padrão: `https://api.openai.com/v1`.
- `LLM_MODEL`: modelo opcional. Padrão: `gpt-4o-mini`.
- `LLM_TIMEOUT_MS`: timeout opcional em milissegundos. Padrão: `30000`.
- Nenhuma credencial é necessária para o MVP.
