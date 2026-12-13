---
id: DB-007
title: "Escalabilidade de Dados: Vertical, Horizontal, Replicação e Sharding"
domain: Database
category: Scalability
type: technical-concept
level: advanced
tags:
  - escalabilidade
  - sharding
  - replicacao
  - pooling
keywords:
  - scale-up
  - scale-out
  - read replica
  - consistent hashing
  - hot shard
  - salting
  - scatter-gather
  - partition pruning
related_concepts:
  - DB-003
  - DB-008
  - DB-013
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db007-escalabilidade
    resource: conceitos/DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md
    title: Progressão incremental, sharding, réplicas e CAP
  - id: db007-lab003
    resource: conceitos/LAB-003-ESCALABILIDADE.md
    title: Síntese do seminário de escalabilidade
  - id: db007-cache
    resource: conceitos/DB-008-CACHE-PERFORMANCE.md
    title: Degrau de cache dentro da progressão
---

# Escalabilidade de Dados: Vertical, Horizontal, Replicação e Sharding

## Metadados

- ID: DB-007 | Categoria: 04 — Arquitetura e Escalabilidade de Dados
- Palavras-chave: scale-up/out, réplicas, sharding (range/hash/directory/consistent hashing), hot shard, salting, scatter/gather, pooling, filas
- Conceitos relacionados: DB-003 (Índices/Transações), DB-008 (Cache), DB-013 (Distribuídos/CAP)
- Fontes originais: `DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md` e `LAB-003-ESCALABILIDADE.md` — a página teórica mais rica do corpus

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

Escalar é responder a crescimento (dados, requisições) sem reescrever o sistema a cada degrau. A tese central extraída das fontes: **progrida incrementalmente** — otimize o nó único antes de distribuir, adie complexidade operacional até ela ser necessária, e meça em cada degrau.

## 2. Definição

**[Extraído]** Escalonamento **vertical** (*scale-up*): mais recursos num único servidor. **Horizontal** (*scale-out*): distribuir carga e dados por vários servidores — o que exige replicar ou particionar.

**[Complementar, corretivo]** A dicotomia "particionar ou replicar" é do banco; o sistema escala também em camadas *stateless* (mais instâncias de aplicação atrás de balanceador), em leitura (réplicas), em conexões (pooling) e em processamento assíncrono (filas desacoplam picos sem tocar o banco). Escalar o banco é o último degrau, não o primeiro.

## 3. A progressão incremental (extraída)

**[Extraído]** ① índices e otimização de consultas → ② pooling de conexões → ③ cache → ④ réplicas de leitura → ⑤ filas/processamento assíncrono → ⑥ sharding como último recurso — ponderando custo, reversibilidade e ganho medido.

```mermaid
flowchart LR
    A[1 Índices<br/>DB-003] --> B[2 Pooling]
    B --> C[3 Cache<br/>DB-008]
    C --> D[4 Réplicas<br/>de leitura]
    D --> E[5 Filas<br/>assíncrono]
    E --> F[6 Sharding]
    note["Cada degrau: medir antes de subir"]
```

## 4. Fundamentos

### 4.1 Índices e pooling

**[Extraído]** B-tree com custo de *write amplification* (DB-003); pooling (PgBouncer, HikariCP) reutiliza conexões em vez de abri-las por requisição.

**[Complementar]** Distinção que as fontes misturam: pool **em processo** (HikariCP: conexões da app ao banco, limitadas pelo `maximum-pool-size` do servidor) × pool **externo** (PgBouncer: multiplexa milhares de clientes em poucas conexões no servidor, com modos — *session/transaction/statement* — que trocam isolamento por densidade). Gargalo clássico: conexões no servidor são o recurso escasso; pool da aplicação maior que a capacidade do banco só fila mais requisições.

### 4.2 Replicação

**[Extraído]** Escrita no primário, leitura nos secundários. **Síncrona**: confirma após a réplica (apresentada com RPO=0 "no desenho", maior latência). **Assíncrona**: escrita rápida, com lag e risco de consistência eventual/quebra de *read-your-writes*.

**[Complementar, corretivo]** RPO=0 só vale se toda escrita confirmada foi persistida no conjunto quórum exigido e sem perda correlacionada — não é propriedade automática do modo. Lag "10–100 ms" é exemplo de apresentação, não garantia: sob carga/falha, o atraso cresce ordens de magnitude. Complementary essentials: *failover* (promoção de réplica, eleição — DB-013), *split-brain* (dois primários), leitura defasada como contrato explícito.

### 4.3 Particionamento lógico × sharding físico

**[Extraído]** Dividir logicamente no mesmo servidor permite *partition pruning* (pular partições no I/O); distribuir entre nós (sharding) aumenta complexidade de roteamento. Estratégias de chave: **range** (intervalos bons, chaves quentes), **hash** (uniforme, ruim p/ intervalos), **directory-based** (mapa externo), **consistent hashing** (pouco remanejamento ao adicionar nós).

**[Complementar]** Correções de precisão: o que reduz remanejamento é o hash consistente; **nós virtuais** resolvem balanceamento entre nós — mecanismos distintos fundidos num verbete das fontes. **Hot shard** aparece por chave quente ou popularidade assimétrica; mitigar com *salting* cobra o preço simétrico: leitura precisa varrer todas as variantes sufiksadas (*scatter*) e perde ordenação. Consultas cross-shard viram *scatter/gather* com perda de garantias transacionais (DB-013).

### 4.4 Filas e desacoplamento

**[Extraído]** Desacoplar tarefas pesadas do caminho crítico via eventos/filas (ex.: Kafka/SQS).

**[Complementar]** A fila não escala o banco: absorve pico, dá *backpressure* natural e permite retry — ao preço de entrega (em geral *at-least-once* → consumidor idempotente), ordenação apenas por chave e observabilidade do lag.

## 5. Aplicações e Limitações

**[Complementar]** Vertical vence até o teto físico/econômico pela simplicidade; horizontal vence em volume/escrita distribuída ao custo operacional de roteamento, rebalanceamento e consistência entre nós. **[Interpretação]** O corpus inteiro de escala é *estudado* (seminário) — nenhuma técnica além de índice/cache em nó único aparece implantada; esta página separa o que foi enunciado do que foi praticado.

## 6. Relação com Outros Conceitos

DB-003 (degraus 1–2) · DB-008 (degrau 3) · DB-013 (CAP, consenso, failover) · DB-005 (sharding nativo documental) · DB-014 (persistência poliglota como saída lateral da escala).

## 7. Resumo Técnico

Escalar banco é subir uma escada medida — índice, pool, cache, réplica, fila, shard — não trocar de produto; cada degrau compra folga pagando em consistência, operação ou custo, e o sharding é o degrau que cobra os três.

## Exercícios e perguntas de revisão

1. O gargalo é escrita quente numa única chave: qual degrau da progressão ataca isso?
2. Salting resolve hot shard — qual é o custo na leitura?
3. Por que fila "escala" sem tocar o banco?

# Lacunas

Balanceamento (algoritmos), failover/quórum, rebalanceamento e filas (garantias de entrega): conhecimento complementar. Conteúdo dos slides via revisão visual registrada nas fontes `.md`.

[^db007-escalabilidade]: Fonte substantiva: progressão, réplicas, sharding, CAP.
[^db007-lab003]: Síntese do seminário com a ressalva estudado×implementado.
[^db007-cache]: Cache como degrau implementável em nó único.
