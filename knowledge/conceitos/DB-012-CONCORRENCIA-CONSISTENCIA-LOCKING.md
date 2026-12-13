---
id: DB-012
title: "Concorrência e Consistência: Lost Update, Locking Otimista e Pessimista"
domain: Database
category: Concurrency
type: technical-concept
level: intermediate
tags:
  - concorrencia
  - optimistic-locking
  - pessimistic-locking
  - lost-update
keywords:
  - race condition
  - condição de corrida
  - controle de versão
  - CAS
  - deadlock
  - retry backoff
  - idempotência
  - MVCC
related_concepts:
  - DB-003
  - DB-013
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db012-concorrencia
    resource: conceitos/DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md
    title: "Versionamento (@Version), verificação na escrita e 409 com releitura"
  - id: db012-lab006
    resource: conceitos/LAB-006-CONCORRENCIA.md
    title: Lost update definido e bloqueio pessimista como contraste
  - id: db012-glossario
    resource: conceitos/KB-GLOSSARIO-CONSOLIDADO.md
    title: Lost update nomeado no glossário anterior
---

# Concorrência e Consistência: Lost Update, Locking Otimista e Pessimista

## Metadados

- ID: DB-012 | Categoria: 09 — Concorrência e Consistência
- Palavras-chave: concorrência×paralelismo, race condition, lost update, optimistic/pessimistic locking, CAS, deadlock, retry, idempotência
- Conceitos relacionados: DB-003 (Isolamento/MVCC), DB-013 (Consistência distribuída)
- Fontes originais: `DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md`, `LAB-006`

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

Concorrência é quando duas execuções compartilham o mesmo dado e o resultado depende da ordem — incluindo a ordem errada. Esta página nomeia a anomalia central (**lost update**), as duas famílias de defesa (otimista e pessimista) e o vocabulário operacional que as acompanha (retry, deadlock, idempotência) — a maior parte complementar, porque as fontes definem a anomalia e um mecanismo, sem o contraste.

## 2. Definição

**[Extraído]** Lost update: "duas requisições leem o mesmo registro, alteram o mesmo campo e gravam em sequência; sem nenhum controle de versão, a segunda escrita sobrescreve a primeira em silêncio."

**[Complementar]** **Concorrência** (intercalação lógica, pode ser 1 núcleo) × **paralelismo** (execução simultânea, vários núcleos) — o bug existe nos dois. **Race condition** é a classe geral: resultado depende de timing não controlado. **Atomicidade** (DB-003) é a propriedade que, isolada, não basta: dois `UPDATE`s atômicos em sequência ainda produzem lost update — o problema é de *intervalo ler→escrever*, não de escrita rasgada.

## 3. Fundamentos

### 3.1 Bloqueio otimista (versão)

**[Extraído]** Assume-se conflito raro: nenhuma trava na leitura; cada registro carrega uma **versão**; o UPDATE só vale se a versão lida continuar igual (`WHERE id=? AND versao=?`); se outra escrita interveio, **nenhuma linha é afetada** e a aplicação relê e tenta de novo — ou devolve **409 Conflict** ao cliente.

**[Complementar]** Generalização: é o **compare-and-swap (CAS)** aplicado a registros. Custo real deslocado, não removido: sob contenção alta, retries viram tempestade — mitigar com *backoff* com jitter, limite de tentativas e, no limite, trocar de estratégia (§3.3). Pré-condição honesta: **todos** os escritores precisam respeitar a versão; um escritor sem versionamento anula a garantia silenciosamente **[Interpretação]**.

### 3.2 Bloqueio pessimista

**[Extraído, uma linha]** Trava o registro durante a transação, tipicamente desde a leitura; "mais seguro, porém serializante".

**[Complementar, corretivo]** Não serializa o sistema: serializa **as linhas conflitantes** até o fim da transação — ao custo de espera, timeout de lock e exposição a **deadlock** (dois fluxos travam recursos em ordens opostas; o SGBD detecta o ciclo, aborta uma vítima com erro, e a aplicação faz retry — DB-003). Regra de ouro: adquirir locks sempre na mesma ordem global.

### 3.3 Escolha entre otimista e pessimista

**[Complementar]**

| Dimensão | Otimista (versão) | Pessimista (lock) |
|---|---|---|
| Premissa | Conflito raro | Conflito frequente/crítico |
| Custo típico | Retry sob contenção | Espera sob contenção |
| Falha típica | Tempestade de retries | Deadlock/timeout |
| Boa para | CRUD colaborativo, leitura dominante | Saldos, estoque, filas de trabalho |

Isolamento transacional (DB-003) e MVCC são a terceira via embutida no SGBD: snapshots leem sem bloquear; o conflito aparece na escrita — e o nível escolhido decide quais anomalias restam.

```mermaid
sequenceDiagram
    participant A as Ator A
    participant B as Ator B
    participant DB as Banco com versão
    A->>DB: lê (versão=1)
    B->>DB: lê (versão=1)
    A->>DB: UPDATE ... WHERE versao=1 → ok (versão=2)
    B->>DB: UPDATE ... WHERE versao=1 → 0 linhas: CONFLITO
    DB-->>B: reler versão=2 e tentar de novo (ou 409)
```

## 4. Aplicações e Limitações

**[Complementar]** Retry seguro exige **idempotência** (repetir a operação não duplica efeito: chave de idempotência, ou operação naturalmente idempotente). **[Interpretação]** A tese extraída das fontes — transformar perda silenciosa em erro tratável — só se completa com esse trio: detecção (versão) + releitura + retry idempotente. Sem idempotência, o retry troca lost update por duplicação.

## 5. Relação com Outros Conceitos

DB-003 (isolamento/MVCC/deadlock no SGBD) · DB-013 (versão como reconciliação de cópias distribuídas) · DB-006 (documentos sem transação conjunta repetem o problema entre cópias) · DB-008 (invalidação de cache sob corrida é a mesma família).

## 6. Resumo Técnico

Lost update nasce do intervalo entre ler e escrever; otimista o detecta por versão e paga em retries, pessimista o previne por trava e paga em espera/deadlock — a escolha é uma aposta sobre frequência de conflito, e retry só é seguro com idempotência.

## Exercícios e perguntas de revisão

1. Dois UPDATEs atômicos em sequência ainda causam lost update? Por quê?
2. Sob contenção alta, qual o custo de cada estratégia (otimista/pessimista)?
3. Por que retry sem idempotência troca um bug por outro?

# Lacunas

Paralelismo×concorrência, CAS, deadlock/retry/backoff/idempotência e a tabela de decisão são conhecimento complementar; lost update e o mecanismo otimista são extraídos.

[^db012-concorrencia]: Versão na escrita, 409 e releitura.
[^db012-lab006]: Definição formal de lost update e contraste pessimista.
[^db012-glossario]: Lost update nomeado (versão anterior do glossário).
