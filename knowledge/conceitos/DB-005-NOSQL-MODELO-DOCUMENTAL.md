---
id: DB-005
title: "Bancos NoSQL e Modelo Orientado a Documentos"
domain: Database
category: NoSQL Databases
type: technical-concept
level: intermediate
tags:
  - nosql
  - mongodb
  - documentos
  - schema-flexible
keywords:
  - coleção
  - documento
  - BSON
  - Extended JSON
  - agregado
  - consistência eventual
related_concepts:
  - DB-001
  - DB-006
  - DB-007
  - DB-014
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db005-modelagem
    resource: conceitos/DB-005-NOSQL-MODELO-DOCUMENTAL.md
    title: Modelo documental, embedding/referencing e validação
  - id: db005-lab002
    resource: conceitos/LAB-002-MODELAGEM-MONGODB.md
    title: Fundamentação documental e relacional × documental
  - id: db005-transversal
    resource: conceitos/TRANSVERSAL-ARQUITETURA-CINESTREAM.md
    title: Comparação dos dois modelos sobre o mesmo domínio
---

# Bancos NoSQL e Modelo Orientado a Documentos

## Metadados

- ID: DB-005 | Categoria: 03 — Banco de Dados NoSQL
- Palavras-chave: NoSQL, documento, coleção, BSON, agregado, schema-flexible, consistência
- Conceitos relacionados: DB-001 (Fundamentos), DB-006 (Embedding/Referencing), DB-007 (Escalabilidade), DB-014 (Poliglota)
- Fontes originais: `DB-005-NOSQL-MODELO-DOCUMENTAL.md`, README do modelo documental (via KB-INV-001)

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

NoSQL ("not only SQL") é uma família, não um produto: chave-valor, colunas largas, grafo e **documentos**. Esta página trata do modelo documental (MongoDB como referência do corpus): quando ele vence o relacional, o que ele abandona, e o vocabulário (coleção, documento, agregado) para raciocinar sobre isso.

## 2. Definição

**[Extraído]** "Banco de dados NoSQL orientado a documentos"; coleções "parecidas com tabelas" formadas por documentos JSON/BSON "parecidos com registros, mas flexíveis e sem esquema fixo obrigatório".

**[Complementar, corretivo]** A leitura correta é **schema-flexible** (esquema por documento, validável — DB-006), não *schemaless*: o próprio corpus se corrige ao tratar `$jsonSchema` como "contrato". Outras famílias NoSQL (chave-valor, wide-column, grafo) têm semânticas distintas — não generalizar.

## 3. Contexto e Motivação

**[Complementar]** O modelo documental nasceu para dois gargalos do relacional em escala web: (1) **objeto↔relacional impedance mismatch** — a aplicação pensa em agregados (pedido com itens), o relacional obriga a remontar com JOINs; (2) **escala horizontal barata** — documentos independentes particionam por chave sem JOIN distribuído (DB-007).

**[Extraído]** A motivação didática do corpus é explícita: otimizar a leitura do agregado conhecido dispensando JOINs, ao custo documentado de perder integridade referencial declarativa.

## 4. Fundamentos: coleções, documentos, agregado

**[Complementar]**

- **Documento**: registro auto-contido em BSON (superset binário do JSON: tipos `ObjectId`, `Decimal128`, datas — serializáveis como Extended JSON `$oid/$date/$numberDecimal`, **[Extraído]**).
- **Coleção**: conjunto de documentos, tipicamente homogêneos por papel — *sem* o contrato de colunas do relacional.
- **Agregado**: a fronteira de consistência/transação natural do modelo — o que muda junto, vive junto (DB-006). Atomicidade dentro de um documento é garantida; multi-documento é construção posterior (transações multi-documento no MongoDB, com custo).
- **Sem JOIN declarativo**: vínculos por `_id` **[Extraído]**; existe `$lookup` em agregações, limitado e sem a força de um JOIN relacional com integridade do SGBD — a simplificação "sem joins nativos" das fontes vale como "sem JOIN declarativo garantido", não como ausência absoluta. **[Interpretação]**

## 5. Funcionamento Interno

**[Complementar]** Escrita valida (opcionalmente) contra `$jsonSchema` (DB-006), grava o documento BSON e atualiza índices (inclui índices multichave sobre arrays — estrutura sem equivalente relacional direto). Leitura por padrão de acesso conhecido: um documento = um agregado. Replicação/sharding são nativos do produto (DB-007/DB-013), com consistência ajustável por operação.

## 6. Comparação Relacional × Documental

**[Extraído + Complementar]**

| Eixo | Relacional (DB-002) | Documental (esta página) |
|---|---|---|
| Integridade | FK/CHECK impostos pelo SGBD | Convenção de `_id` + validação de schema (DB-006) |
| Leitura típica | JOINs remontando o agregado | 1 documento = 1 agregado |
| Consultas ad-hoc | Nativas, por qualquer caminho | Por padrão conhecido; fora dele, custo explode |
| Evolução de schema | `ALTER TABLE` coordenado | Por documento (heterogeneidade tolerada) |
| Escala horizontal | Manual (DB-007) | Nativa por design do produto |
| Anomalia clássica | JOIN caro | Inconsistência entre cópias (DB-006) |

## 7. Aplicações e Quando Não Usar

**[Complementar]** Vence em: catálogos, perfis, sessões, eventos com leitura por agregado, escrita massiva com leitura conhecida. Perde em: integridade multi-entidade estrita, relatórios ad-hoc, transações complexas — território relacional (DB-014 decide caso a caso).

## 8. Relação com Outros Conceitos

DB-001 (o que se abandona: FK/normalização) · DB-006 (a decisão central embedding×referencing) · DB-007 (sharding nativo) · DB-002 (JSONB como convergência) · DB-014 (persistência poliglota).

## 9. Resumo Técnico

Documental troca garantias declarativas multi-entidade por leitura de agregado em um documento e escala horizontal nativa; a integridade que sai do SGBD volta como validação de schema + disciplina de modelagem.

## Exercícios e perguntas de revisão

1. Por que "schema-flexible" é diferente de "schemaless"?
2. Cite um padrão de leitura em que o documental perde para o relacional.
3. O que o $lookup não reproduz de um JOIN relacional?

# Lacunas

Famílias NoSQL não-documentais, agregações, índices documentais e transações multi-documento: conhecimento complementar (ausentes das fontes).

[^db005-modelagem]: Modelo, validação e Extended JSON extraídos.
[^db005-lab002]: Relacional × documental sem medição comparativa.
[^db005-transversal]: Mesmo domínio nos dois modelos.
