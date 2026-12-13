---
type: Conceito
title: Modelagem Orientada a Documentos
description: Modelagem MongoDB do domínio de streaming com decisões de embedding, referências e validadores.
tags:
  - mongodb
  - nosql
  - embedding
  - documents
  - schema-validation
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
  - id: mongodb-readme
    resource: "https://github.com/Cine-Stream/mongo-db/blob/4f85cb2c98f0ae3860901db7306f13b066109a47/README.md"
    title: README de modelagem e instruções MongoDB
  - id: mongodb-assinantes-schema
    resource: "https://github.com/Cine-Stream/mongo-db/blob/4f85cb2c98f0ae3860901db7306f13b066109a47/validators/assinantes.validator.json"
    title: Validador JSON Schema de assinantes
  - id: mongodb-obras-schema
    resource: "https://github.com/Cine-Stream/mongo-db/blob/4f85cb2c98f0ae3860901db7306f13b066109a47/validators/obras.validator.json"
    title: Validador JSON Schema de obras
  - id: mongodb-visualizacoes-schema
    resource: "https://github.com/Cine-Stream/mongo-db/blob/4f85cb2c98f0ae3860901db7306f13b066109a47/validators/visualizacoes.validator.json"
    title: Validador JSON Schema de visualizações
  - id: mongodb-faturas-schema
    resource: "https://github.com/Cine-Stream/mongo-db/blob/4f85cb2c98f0ae3860901db7306f13b066109a47/validators/faturas.validator.json"
    title: Validador JSON Schema de faturas
---

# Visão geral

O segundo laboratório converteu o modelo relacional para coleções MongoDB, avaliando quando embutir documentos e quando manter referências. O repositório contém a explicação da modelagem, validadores `$jsonSchema` e documentos de exemplo para sete coleções.[^relatorio-cinestream][^mongodb-readme]

# Modelagem aplicada

O README do repositório detalha estas decisões de modelagem:

- `assinantes` é uma coleção raiz; `perfis`, `dispositivos` e `historico_assinatura` são arrays embutidos porque são dados dependentes e lidos com o assinante.
- `planos` permanece separado e é referenciado pelo histórico da assinatura.
- `obras` é uma coleção raiz; incorpora arrays com referências estendidas para gêneros e profissionais, guardando alguns campos de apresentação junto à obra.
- Episódios são embutidos em `obras`, enquanto `faturas` e `visualizacoes` permanecem coleções separadas.
- Gêneros e profissionais também têm coleções próprias para consulta independente.[^mongodb-readme]

Os documentos de exemplo usam Extended JSON para tipos BSON como `ObjectId`, datas e decimais. O README orienta criar as coleções em uma ordem específica para que as referências dos exemplos coincidam.[^mongodb-readme]

# Validação de esquema

O repositório fornece validadores `$jsonSchema` para as sete coleções. O validador de assinantes descreve `perfis`, `dispositivos` e `historico_assinatura` como subdocumentos e aplica tipos BSON, campos obrigatórios, enum e padrões de formato. O de `obras` valida arrays de gêneros, elenco/equipe e episódios; o de visualizações valida datas, referências ObjectId e percentuais de 0 a 100.[^mongodb-assinantes-schema][^mongodb-obras-schema][^mongodb-visualizacoes-schema]

As instruções do projeto orientam configurar a validação como `Error` e nível `Moderate` ou `Strict` no MongoDB Compass. O validador de faturas confirma que a coleção é separada e que `status_cobranca` é um enum denormalizado.[^mongodb-readme][^mongodb-faturas-schema]

# Justificativa de modelagem

O README justifica embedding para relações pequenas, dependentes e frequentemente lidas junto com o documento pai. Mantém referências para dados reutilizados e coleções próprias para entidades que crescem ou são consultadas independentemente. Esta é a justificativa registrada no projeto; não é uma recomendação universal para todo sistema MongoDB.[^mongodb-readme]

# Evidências consultadas

- README do repositório de modelagem.
- Validadores de assinantes, obras, visualizações e faturas.
- A revisão não reproduziu os valores dos documentos de exemplo.

# Lacunas

O repositório descreve os documentos de exemplo como compatíveis entre si e prontos para carga no Compass, mas a consulta foi documental; os exemplos não foram carregados em uma instância MongoDB durante esta revisão. As decisões são descritas pelo README, sem medições comparativas de desempenho anexadas aos validadores.

# Relações

- [Segurança RLS](./seguranca-rls.md)
- [Cache-Aside](./cache-aside.md)
- [Object Storage S3](./object-storage-s3.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
[^mongodb-readme]: Justificativas, estrutura de coleções e instruções de validação descritas no README de `Cine-Stream/mongo-db`.
[^mongodb-assinantes-schema]: Regras BSON para assinantes e arrays embutidos em `validators/assinantes.validator.json`.
[^mongodb-obras-schema]: Regras para arrays de gêneros, equipe e episódios em `validators/obras.validator.json`.
[^mongodb-visualizacoes-schema]: Regras para visualizações e relações por ObjectId em `validators/visualizacoes.validator.json`.
[^mongodb-faturas-schema]: Regras para a coleção de faturas e enum de cobrança em `validators/faturas.validator.json`.

# Documento principal do laboratório

- [LAB-002-MODELAGEM-MONGODB.md](./LAB-002-MODELAGEM-MONGODB.md)

