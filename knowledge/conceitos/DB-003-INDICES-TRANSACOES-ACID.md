---
id: DB-003
title: "Índices, Transações, ACID e Isolamento"
domain: Database
category: Relational Databases
type: technical-concept
level: advanced
tags:
  - indices
  - transacoes
  - acid
  - isolamento
  - b-tree
keywords:
  - B-tree
  - write amplification
  - atomicidade
  - consistência
  - isolamento
  - durabilidade
  - MVCC
  - WAL
  - deadlock
related_concepts:
  - DB-001
  - DB-002
  - DB-007
  - DB-012
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db003-escalabilidade
    resource: conceitos/DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md
    title: Índices B-tree, write amplification e progressão de escala
  - id: db003-lab003
    resource: conceitos/LAB-003-ESCALABILIDADE.md
    title: Seminário de escalabilidade (índices como primeiro degrau)
  - id: db003-concorrencia
    resource: conceitos/DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md
    title: Versionamento sob concorrência (ponte para DB-012)
---

# Índices, Transações, ACID e Isolamento

## Metadados

- ID: DB-003 | Categoria: 02 — Índices, Transações e Otimização
- Palavras-chave: B-tree, seletividade, write amplification, ACID, MVCC, WAL, níveis de isolamento, deadlock
- Conceitos relacionados: DB-001, DB-002, DB-007 (Escalabilidade), DB-012 (Concorrência)
- Fontes originais: `DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md` (índices) — o restante é complementar, marcado abaixo

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

Saber *modelar* (DB-001) e *consultar* (DB-002) não basta: falta pagar a conta física. Esta página cobre as duas estruturas que convertem um schema correto em um sistema utilizável sob carga — **índices** (encontrar sem varrer) e **transações** (mudar sem rasgar) — e o vocabulário ACID/isolation que descreve suas garantias.

## 2. Índices: conceito e custo

**[Extraído]** A fonte teórica do corpus afirma: índices B-tree aceleram leituras ao custo de *write amplification* (toda escrita mantém as estruturas auxiliares) — e os coloca como **primeiro degrau** da progressão de escala, antes de cache e réplicas.

**[Complementar]**

- Um índice é uma estrutura ordenada `chave → ponteiro para a linha`, mantida a cada `INSERT/UPDATE/DELETE`. Busca por chave sai de **O(n)** (varredura) para **O(log n)** páginas.
- **Seletividade** decide o uso: filtro que casa 40% da tabela tende a varredura sequencial mesmo com índice.
- **Tipos**: B-tree (padrão,-faixas/ordenação), hash (igualdade pura), GiST/GiN (texto/JSON/geometria no PostgreSQL), BRIN (correlação física). **Compostos** servem prefixos da chave; **parciais** indexam só o subconjunto quente; **de cobertura** incluem colunas do SELECT (*index-only scan*).
- **Custo permanente**: espaço, tempo de escrita e de `VACUUM`. Índice não usado é dívida pura — o corpus não versiona nenhum além de PK/UNIQUE, lacuna típica a auditar com `pg_stat_user_indexes`.

```mermaid
flowchart TD
    W[Escrita] --> H[(Heap)]
    W --> I1[Índice A]
    W --> I2[Índice B]
    W --> I3[Índice C]
    R[Leitura por chave] --> I1
    I1 --> H
    note["Mais índices: leitura mais rápida, escrita mais amplificada"]
```

## 3. Transações

**[Complementar]** (as fontes usam transações só implicitamente, via versionamento)

Transação é a unidade de mudança com tudo-ou-nada: sequência de operações que ou confirma inteira (`COMMIT`) ou não deixa rastro (`ROLLBACK`). É o mecanismo que torna possíveis invariantes multi-tabela ("debita A **e** credita B") e transferências que sobrevivem a quedas no meio.

## 4. ACID, propriedade por propriedade

**[Complementar]** ACID é citado uma única vez no corpus, sem definição — esta seção é complementar e corrige a simplificação "ACID × BASE como mundos opostos" (na prática, garantias são escolhidas por operação):

- **Atomicidade** — tudo ou nada; desfazimento garantido (log/WAL).
- **Consistência** — a transação leva o banco de um estado válido a outro válido (restrições de DB-001 são parte disso; não é sinônimo de "replicado igual").
- **Isolamento** — transações concorrentes não se enxergam parcial/paralelamente; o *quanto* é o nível de isolamento (§5).
- **Durabilidade** — após `COMMIT`, o efeito sobrevive a falha (WAL forçado em disco antes do retorno).

Mecanismo comum no PostgreSQL: **WAL** (*write-ahead log*) grava a intenção antes da página; **MVCC** mantém versões e cada transação lê um *snapshot*; checkpoint/fsync decidem o custo de durabilidade.

## 5. Níveis de isolamento e anomalias

**[Complementar]**

| Nível (PostgreSQL) | Evita | Ainda permite |
|---|---|---|
| Read committed (padrão) | dirty read | non-repeatable read, phantom |
| Repeatable read | + non-repeatable | phantom (na prática, garantias próximas a serializável p/ escrita registrada) |
| Serializable | todas (detecção por conflitos de predicado) | aborts que exigem retry |

Anomalias nomeadas: *dirty read* (ler não-confirmado), *non-repeatable read* (mesma linha muda), *phantom* (conjunto muda), *lost update* (DB-012). O **deadlock** é o ciclo de esperas entre transações: o SGBD detecta, aborta uma vítima e devolve erro — a aplicação deve tratar com retry (DB-012).

## 6. Otimização de consultas (o Ciclo Índice↔Plano)

**[Complementar]** Otimizar é iterar: ① medir (`EXPLAIN ANALYZE`, tempos reais) → ② identificar o nó caro (varredura grande, linhas estimadas erradas) → ③ corrigir na ordem: query (predicado seletivo) → índice certo → estatística (`ANALYZE`) → modelo (DB-001). Índice antes de medir é chute; cache (DB-008) antes de otimizar a query é analgésico.

## 7. Aplicações e limites

**[Extraído + Interpret.]** A progressão "índices antes de distribuir" é a tese extraída; **[Complementar]** os limites: índice não salva join mal modelado; transação longa segura snapshot e incha o `VACUUM`; serializável troca latência por robustez — e pode abortar sob contenção (retry obrigatório, DB-012).

## 8. Relação com Outros Conceitos

DB-001 (restrições que a transação preserva) · DB-002 (planner/`EXPLAIN`) · DB-007 (índices como degrau 1 da escala) · DB-012 (lost update e retries) · DB-010 (RLS por linha tem custo por linha — subconsultas em policy comportam-se como filtros avaliados por linha; ver DB-010).

## 9. Resumo Técnico

Índice troca escrita por leitura; transação troca simplicidade por garantias ACID graduadas por nível de isolamento; MVCC+WAL são os mecanismos que pagam a conta no PostgreSQL. Medir com `EXPLAIN ANALYZE` antes de qualquer remédio.

## Exercícios e perguntas de revisão

1. Uma tabela de 10M de linhas: quando um índice novo NÃO ajuda, mesmo com filtro seletivo?
2. Read committed ainda permite lost update? Por quê?
3. O que acontece com o VACUUM se uma transação ficar aberta por horas?

# Lacunas

Índices: extraído apenas o enunciado B-tree/write-amplification. Transações/ACID/isolamento/MVCC/WAL/deadlock: conhecimento complementar (zero definição nas fontes).

[^db003-escalabilidade]: B-tree e write amplification como primeiro degrau da escala.
[^db003-lab003]: Progressão incremental de otimização antes de distribuir.
[^db003-concorrencia]: Lost update como anomalia que o versionamento endereça.
