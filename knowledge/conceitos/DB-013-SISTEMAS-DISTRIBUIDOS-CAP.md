---
id: DB-013
title: "Sistemas Distribuídos, Teorema CAP e Consistência Eventual"
domain: Distributed Systems
category: Distributed Systems
type: technical-concept
level: advanced
tags:
  - sistemas-distribuidos
  - cap
  - consistencia-eventual
  - quorum
keywords:
  - partição de rede
  - PACELC
  - quorum
  - consenso
  - failover
  - split-brain
  - read-your-writes
  - latência de rede
related_concepts:
  - DB-003
  - DB-007
  - DB-008
  - DB-012
source_type:
  - complementary-knowledge
  - original-markdown
language: pt-BR
status: documented
sources:
  - id: db013-escalabilidade
    resource: conceitos/DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md
    title: CAP durante partições, ACID×BASE e réplicas
  - id: db013-lab003
    resource: conceitos/LAB-003-ESCALABILIDADE.md
    title: CAP enunciado no seminário de escalabilidade
  - id: db013-transversal
    resource: conceitos/TRANSVERSAL-ARQUITETURA-CINESTREAM.md
    title: Atomicidade dividida entre banco e objeto
---

# Sistemas Distribuídos, Teorema CAP e Consistência Eventual

## Metadados

- ID: DB-013 | Categoria: 10 — Sistemas Distribuídos
- Palavras-chave: CAP/PACELC, partição, quorum, consenso, failover, consistência eventual, relógios
- Conceitos relacionados: DB-003 (Transações), DB-007 (Escalabilidade), DB-008 (Cache), DB-012 (Concorrência)
- Fontes originais: `DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md` (menção) — página majoritariamente **complementar**

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

Um sistema é **distribuído** quando seus componentes estão em nós separados comunicando-se por rede e falhas de nó são independentes. Tudo neste capítulo decorre de dois fatos físicos: a rede **atrasa** e a rede **parte** — e nenhum algoritmo elimina os dois.

## 2. Definição

**[Complementar]** A definição operacional clássica de Lamport: "você sabe que tem um sistema distribuído quando a falha de uma máquina que você nem sabia que existia consegue derrubar a sua". Componentes: nós de computação/dados, comunicação assíncrona, detecção de falha sempre imperfeita (timeout ≠ morte).

## 3. Fundamentos

### 3.1 Teorema CAP — formulação correta

**[Extraído, com correção necessária]** As fontes formulam: "em partição de rede, um sistema distribuído escolhe consistência ou disponibilidade". **[Complementar]** Precisões que o verbete do glossário perde:

- A partição é **premissa**, não opção: falhará; a escolha é *como o sistema se comporta quando ela ocorre* (rejeitar escritas p/ manter consistência — CP — ou aceitar e divergir — AP).
- Fora de partição, o sistema pode ter consistência **e** disponibilidade ao mesmo tempo. "Escolher 2 de 3 para sempre" é a caricatura errada.
- CAP não fala de latência: em operação normal, a escolha real é latência × consistência — o **PACELC**: *if Partitioned, choose Availability/Consistency; Else, choose Latency/Consistency*. **[Complementar]**

### 3.2 Modelos de consistência

**[Complementar]** Espectro, do forte ao fraco: **linearizável** (toda operação parece instantânea numa ordem global — cara sob partição/latência), **sequencial**, **causal** (respeita causa→efeito), **read-your-writes** (garantia de sessão: você lê o que acabou de escrever), **eventual** (réplicas convergem *se* pararem de escrever e a rede se recuperar — sem prazo). **[Extraído]** As fontes nomeiam apenas "eventual" e a quebra de read-your-writes em réplica assíncrona (DB-007).

### 3.3 Coordenação: quorum, eleição, consenso

**[Complementar]** Ferramentas para decidir com falhas: **quorum** de leitura/escrita (maioria intersectante — `W + R > N` garante sobreposição nas réplicas), **eleição de líder** após detecção de falha (*heartbeat* + timeout), **consenso** (Paxos/Raft: decidir um valor único tolerando minoria de falhas). Custo estrutural: coordenação adiciona latência de rede e indisponibilidade quando a maioria cai — é o CAP manifestado em mecanismo.

### 3.4 Tolerância a falhas

**[Complementar]** Modos de falha relevantes: crash de nó, partição, lentidão (indistinguível de falha por timeout), corrupção de dados. Resiliência = redundância (DB-007 replicação) + detecção + recuperação (failover/retry idempotente) + degradação graciosa. **[Extraído, como padrão]** "Sem o serviço X, o restante continua" — degradação parcial aparece em object storage (DB-011) como comportamento, nunca como conceito nomeado nas fontes.

## 4. Funcionamento Interno

```mermaid
flowchart TD
    subgraph NORMAL[Operação normal: PACELC - Else]
        A[Cliente] --> L[Latência × Consistência]
    end
    subgraph PARTICAO[Partição: CAP]
        B[Rede parte] --> CP{Escolha}
        CP -->|CP| C[Rejeita escrita<br/>consistência preservada]
        CP -->|AP| D[Aceita e diverge<br/>converge depois]
    end
    NORMAL -. partição força a escolha .-> PARTICAO
```

## 5. Aplicações e Limitações

**[Complementar]** Sistemas que escolhem por operação: bancos multi-modelo com nível de consistência por leitura/escrita, filas com entrega *at-least-once* + consumidor idempotente (DB-007 §4.4). **[Interpretação]** O corpus contém três problemas distribuídos reais sem nomeá-los: clear assíncrono de cache (consistência eventual acidental, DB-008), vínculo por `_id` sem integridade (DB-006) e escrita dividida banco×bucket sem transação (DB-011) — este capítulo é a teoria que faltava a eles.

## 6. Relação com Outros Conceitos

DB-003 (ACID local × garantias distribuídas) · DB-007 (réplicas/sharding são os mecanismos) · DB-008 (invalidação entre nós) · DB-012 (conflitos sob cópias = CAS/versão distribuída).

## 7. Resumo Técnico

Distribuído é viver com atraso e partição: CAP diz o que escolher *durante* a partição (formulação correta), PACELC o que escolher fora dela; quorum/consenso são o preço de decidir; consistência eventual é convergência sem prazo — nunca um defeito, sempre um contrato.

## Exercícios e perguntas de revisão

1. Formule o CAP corretamente: o que é premissa e o que é escolha?
2. O que o PACELC acrescenta fora do período de partição?
3. Com W+R>N, o que o quorum garante — e o que não garante?

# Lacunas

Quase todo este capítulo é complementar: as fontes enunciam CAP em uma frase e réplicas/consistência eventual no seminário. Relógios vetoriais, CRDTs e entrega exactly-once ficam fora por não terem âncora nas fontes.

[^db013-escalabilidade]: CAP "durante partições" e ACID×BASE como enunciado.
[^db013-lab003]: CAP em uma frase no seminário.
[^db013-transversal]: Problema de atomicidade entre sistemas distintos.
