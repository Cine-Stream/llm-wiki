---
id: DB-014
title: "Persistência Poliglota e Decisão entre Modelos de Dados"
domain: Database
category: Cross-Domain Concepts
type: technical-concept
level: advanced
tags:
  - persistencia-poliglota
  - arquitetura
  - decisao
keywords:
  - polyglot persistence
  - fonte da verdade
  - consistência sob cópias
  - dual-write
  - OLTP
  - padrão de acesso
related_concepts:
  - DB-002
  - DB-005
  - DB-011
  - DB-013
source_type:
  - original-markdown
  - complementary-knowledge
  - interpretation
language: pt-BR
status: documented
sources:
  - id: db014-escalabilidade
    resource: conceitos/DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md
    title: Persistência poliglota como saída lateral da escala
  - id: db014-transversal
    resource: conceitos/TRANSVERSAL-ARQUITETURA-CINESTREAM.md
    title: Relacional × documental × objetos sobre o mesmo domínio
  - id: db014-lab002
    resource: conceitos/LAB-002-MODELAGEM-MONGODB.md
    title: Custos e limites de cada modelo
---

# Persistência Poliglota e Decisão entre Modelos de Dados

## Metadados

- ID: DB-014 | Categoria: 11 — Conceitos Transversais
- Palavras-chave: persistência poliglota, fonte da verdade, dual-write, padrão de acesso, consistência sob cópias
- Conceitos relacionados: DB-002 (Relacional), DB-005 (Documental), DB-011 (Objetos), DB-013 (Distribuídos)
- Fontes originais: `DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md`, `TRANSVERSAL-...`, labs de modelagem

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = síntese construída nesta base — nenhum `.md` de origem contém esta matriz pronta.

## 1. Introdução

"Qual banco usar?" é a pergunta errada. A pergunta certa é **por padrão de acesso**: cada modelo (relacional, documental, objetos, cache, busca) vence em um regime e perde nos outros — e sistemas reais combinam vários, pagando o preço da **consistência sob cópias** entre eles.

## 2. Definição

**[Extraído]** Persistência poliglota: "bancos distintos por padrão de carga" (OLTP relacional, sessões/cache, busca textual, analytics como exemplos do seminário). **[Complementar]** Corretivo de precisão: object storage não é um "banco por padrão de consulta" — é armazenamento de bytes por chave (DB-011); incluí-lo como mais um motor é extensão legítima do princípio, não tecnicamente idêntica.

## 3. A matriz de decisão

**[Interpretação]** Consolidando DB-002/005/011:

| Pergunta | Relacional | Documental | Objetos |
|---|---|---|---|
| Quem garante integridade entre entidades? | SGBD (FK/CHECK) | Aplicação + `$jsonSchema` | Ninguém (chave→bytes) |
| Leitura dominante | Ad-hoc, JOINs | Agregado conhecido | Por chave conhecida |
| Escrita | Transações multi-tabela | Agregado atômico | PUTs independentes |
| Escala | Vertical→réplicas→shard (DB-007) | Shard nativo (DB-007) | Horizontal por desenho |
| Erro clássico | JOIN/split desnecessário | Array ilimitado, cópia velha | Metadado sem objeto (dual-write) |

Regra prática **[Complementar]**: comece com **um** modelo (relacional é o default defensável); adicione um segundo só quando um padrão de acesso medir dor real — cada motor extra custa uma fronteira de consistência.

## 4. Consistência sob cópias (o tema que atravessa tudo)

**[Interpretação]** Nomeando o padrão repetido nos `.md`: cópias feitas para ler rápido — cache (DB-008), réplica assíncrona (DB-007), referência estendida/snapshot (DB-006), metadado no banco com bytes no bucket (DB-011) — **adiam** a consistência, não a eliminam. Cada cópia precisa de dono, invalidação/propagação e prazo de convergência declarados.

```mermaid
flowchart TD
    VERDADE[Fonte da verdade declarada] --> C1[Cópia: cache]
    VERDADE --> C2[Cópia: réplica]
    VERDADE --> C3[Cópia: snapshot/referência estendida]
    VERDADE --> C4[Cópia: metadado × objeto]
    C1 -. invalidação .-> INV{Mecanismo de propagação?}
    C2 -. replicação .-> INV
    C3 -. propagação manual .-> INV
    C4 -. dual-write/outbox .-> INV
    INV -->|ausente| STALE[Stale indefinido]
    INV -->|presente| OK[Convergência com prazo]
```

## 5. Dual-write e suas saídas

**[Complementar]** Escrever em dois sistemas sem transação conjunta (banco + bucket, banco + cache) produz estados intermediários visíveis. Saídas canônicas: **outbox** (registra a intenção no mesmo banco transacional e publica depois), **saga** (transações locais + compensações), **reconciliação** periódica (varredura que corrige divergências) — escolha conforme o custo do estado intermediário. **[Extraído]** As fontes constatam o problema ("objeto sem metadado ou metadado sem objeto") sem apresentar o repertório de saídas.

## 6. Aplicações

**[Complementar]** Desenho típico maduro: relacional como fonte transacional; documental onde o agregado manda; objetos para bytes; cache como derivado descartável; busca/analytics como projeções. A anti-trilha é adotar motores por moda — cada um cobra operação (DB-009), consistência (DB-013) e migração.

## 7. Relação com Outros Conceitos

DB-002, DB-005, DB-011 (os modelos) · DB-007 (escala dentro de cada modelo) · DB-010 (cada fronteira precisa da própria autorização) · DB-013 (a teoria da cópia).

## 8. Resumo Técnico

Persistência poliglota é decisão por padrão de acesso, não por produto; o custo estrutural é a consistência entre cópias — nomeie a fonte da verdade, o mecanismo de propagação e o prazo de convergência de cada uma, ou o sistema decide por você.

## Exercícios e perguntas de revisão

1. Para um catálogo novo, qual modelo é o default defensável e por quê?
2. Para cada cópia do seu sistema: qual é a fonte da verdade e o prazo de convergência?
3. Cite um caso em que adicionar um segundo motor é erro.

# Lacunas

A matriz do §3 e o repertório anti-dual-write (§5) são interpretação/complementar: as fontes exemplificam a poliglotismo sem a sintetizar.

[^db014-escalabilidade]: Enunciado da persistência poliglota no seminário.
[^db014-transversal]: Os três modelos sobre o mesmo domínio, sem síntese decisória.
[^db014-lab002]: Custos documentais que alimentam a matriz.
