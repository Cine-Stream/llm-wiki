---
id: DB-006
title: "Modelagem Documental: Embedding, Referencing e Validação"
domain: Database
category: NoSQL Databases
type: technical-concept
level: intermediate
tags:
  - embedding
  - referencing
  - json-schema
  - desnormalizacao
keywords:
  - embedded document
  - referência estendida
  - agregado
  - $jsonSchema
  - validação de schema
  - crescimento de array
related_concepts:
  - DB-001
  - DB-005
  - DB-014
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db006-modelagem
    resource: conceitos/DB-005-NOSQL-MODELO-DOCUMENTAL.md
    title: Embedding, referência estendida, $jsonSchema e enum denormalizado
  - id: db006-lab002
    resource: conceitos/LAB-002-MODELAGEM-MONGODB.md
    title: Custos do embedding e limites de documento
  - id: db006-inventario
    resource: conceitos/KB-INVENTARIO-MD.md
    title: Critério embutir×referenciar extraído do README documental
---

# Modelagem Documental: Embedding, Referencing e Validação

## Metadados

- ID: DB-006 | Categoria: 03 — Modelagem Documental
- Palavras-chave: embedding, referencing, referência estendida, agregado, `$jsonSchema`, desnormalização
- Conceitos relacionados: DB-001 (Normalização), DB-005 (NoSQL), DB-014 (Decisão entre modelos)
- Fontes originais: `DB-005-NOSQL-MODELO-DOCUMENTAL.md` e README documental

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

Em modelo documental, a pergunta central da modelagem não é "quais tabelas e FKs?", e sim: **o que vive junto dentro do documento (embedding) e o que é apenas apontado (referencing)?** A fronteira escolhida — o **agregado** — decide desempenho de leitura, custo de escrita e onde a consistência é garantida.

## 2. Definição

**[Extraído]** Critério das fontes, quase literal: embutir dados "pequenos, **dependentes** e sempre lidos em conjunto"; referenciar dados "**reaproveitados por vários registros** ou que **crescem sem limite**". A escolha "depende de como os dados crescem e de como costumam ser consultados".

## 3. Fundamentos

### 3.1 Embedding (embedded documents)

**[Extraído]** O filho vive dentro do pai (perfil dentro do assinante; episódio dentro da obra); vantagem: leitura do agregado em **um** documento; atomicidade dentro do documento.

**[Complementar]** Custos que as fontes tangenciam ("crescimento", "limite de 16 MB") e que a decisão precisa precificar:

- **Crescimento sem bound**: array embutido que só cresce (histórico, logs) vira documento gigante — escreve o documento inteiro a cada append, bate no limite de 16 MB e inviabiliza sharding por ele. **[Extraído]** "Log de altíssimo volume — nunca deve ser embutido" (visualizações): o critério aplicado corretamente.
- **Duplicação**: fatos que mudam copiados para dentro (snapshot) ficam velhos.
- **Leitura parcial impossível**: ler o pai lê os filhos (desperdício se o filho é grande e raramente usado).

### 3.2 Referencing e referência estendida

**[Extraído]** Guardar só o `_id` evita duplicação, mas exige leitura adicional — na aplicação ou via `$lookup`. A **referência estendida** guarda `id + nome` (atributo-cache) para evitar o join na leitura comum.

**[Complementar, corretivo]** Referência estendida **não** converge sozinha: sem mecanismo de propagação, a cópia permanece errada indefinidamente (as fontes não discutem propagação; "inconsistência temporária" é leitura generosa demais). É o mesmo padrão do cache (DB-008) com outro nome: cópia para leitura rápida, problema de invalidação para sempre.

### 3.3 Domínio pequeno vira enum

**[Extraído]** qualidade/status/classificação deixam de ser coleções e viram campo enum. **[Interpretação]** Não é vantagem exclusiva do documental: o relacional expressa o mesmo com `CHECK`/tipo (DB-002). O ganho real é de *modelagem compacta*, não de modelo.

```mermaid
flowchart TD
    D{É lido junto<br/>e muda junto?} -->|sim| E[Embedding<br/>um documento]
    D -->|não| F{Cresce sem limite<br/>ou é reutilizado?}
    F -->|sim| C[Coleção própria<br/>referencing]
    F -->|não, só exibição| R[Referência estendida<br/>id + nome-cache]
    E -. risco: array ilimitado .-> ALERTA[Auditar crescimento]
```

## 4. Validação de schema (`$jsonSchema`)

**[Extraído]** `$jsonSchema` define campos obrigatórios, tipos, `enum`, padrões e faixas; funciona como "contrato" mesmo num banco livre de esquema. Níveis `Moderate`/`Strict` e ação `Error` são citados.

**[Complementar]** O que as fontes não distinguem e importa:

- `validationLevel`: **Strict** valida toda escrita; **Moderate** valida inserts e updates de documentos já válidos (documentos legados inválidos não são revalidados — útil em migração de schema, perigoso como padrão permanente).
- `validationAction`: **Error** rejeita; **Warn** aceita e loga.
- O operador é `pattern` (regex dentro do JSON Schema), não `regex` solto.
- Validação **não** é integridade referencial: garante forma, não existência do alvo do `_id`.

## 5. Comparação com a Normalização

**[Interpretação]** Embedding é desnormalização *estrutural* (não é "duplicar uma coluna": é redesenhar a fronteira). O relacional normalizado minimiza redundância e anomalias; o documental concentra no agregado o que é lido junto — e aceita anomalia de cópia onde escolhe referência estendida. Nenhum dos dois é "errado": são apostas opostas sobre padrão de acesso (DB-014).

## 6. Aplicações e Limitações

**[Complementar]** Embutir: perfil do assinante, episódios da obra, itens do pedido. Referenciar: fatura, visualização/log, plano reutilizado. Limites permanentes: 16 MB/documento, sem FK automática, escrita em array quente serializa no documento, migração de schema heterogêneo vira disciplina de código (versão no documento).

## 7. Relação com Outros Conceitos

DB-001 (normalização × desnormalização) · DB-005 (fundamentos documentais) · DB-008 (referência estendida ≙ cache) · DB-014 (matriz de decisão relacional×documental×objetos).

## 8. Resumo Técnico

Modelar documento é desenhar agregados: embutir o que lê/muda junto (respeitando crescimento), referenciar o que é reutilizado ou ilimitado, estender só com plano de invalidação — e validar forma com `$jsonSchema` sabendo que isso não substitui integridade referencial.

## Exercícios e perguntas de revisão

1. Um array embutido só cresce: quais são os três riscos concretos?
2. Referência estendida converge sozinha? Justifique.
3. Moderate vs Strict no $jsonSchema: quando cada um é perigoso?

# Lacunas

Crescimento de arrays, propagação de cópias e semântica Moderate/Strict: desenvolvidos como complementar (as fontes citam sem distinguir).

[^db006-modelagem]: Critério, referência estendida e validação extraídos.
[^db006-lab002]: Limite de documento e custos do embedding.
[^db006-inventario]: Formulação literal do critério embutir×referenciar.
