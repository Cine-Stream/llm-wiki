---
id: TRANSV-001
title: "Transversal — Como os componentes do CineStream se relacionam"
type: Conceito Transversal
description: Mapa de como PostgreSQL/Supabase, MongoDB, cache, object storage e locking se conectam no projeto CineStream e onde cada ideia foi estudada vs implementada.
tags:
  - arquitetura
  - transversal
  - postgresql
  - mongodb
  - s3
technologies:
  - PostgreSQL
  - Supabase
  - MongoDB
  - Spring Boot
  - Redis
  - Amazon S3
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório geral dos 6 blocos
  - id: api-readme
    resource: raw/MATERIAIS-LABORATORIOS/api/README.md
    title: README da API (rotas e laboratórios implementados)
  - id: api-labs
    resource: raw/MATERIAIS-LABORATORIOS/api/docs/laboratorios/README.md
    title: Consolidação LAB-004/005/006 na API
  - id: inventario
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/supabase/ativacao_rls.sql
    title: Ativação de RLS (âncora de rastreabilidade do LAB-001)
domain: Database
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Transversal — Como os componentes do CineStream se relacionam

> **Status (substituído):** mapa da etapa de laboratórios. A síntese atual por conceito é [DB-014 Persistência Poliglota](./DB-014-PERSISTENCIA-POLIGLOTA-DECISAO.md) e a taxonomia é [KB-TAXONOMIA-MAPA](./KB-TAXONOMIA-MAPA.md). Mantido como registro histórico.

Esta página conecta os seis laboratórios num único mapa. Regra de leitura: **Implementado** = comprovado em código/arquivos; **Documentado** = afirmado no relatório; **Estudado** = conteúdo teórico do seminário. O inventário completo está em [00_INVENTARIO_GERAL](./00_INVENTARIO_GERAL.md).

## 1. O mapa em uma figura

```mermaid
flowchart TD
    subgraph ESTUDADO["Estudado (seminário)"]
        L3[LAB-003 Escalabilidade]
    end
    subgraph BANCO["Camada de dados"]
        PG[(PostgreSQL 16 tabelas)]
        SB[Supabase: Auth + RLS + Grants<br/>LAB-001]
        MG[(MongoDB: 7 coleções<br/>LAB-002)]
    end
    subgraph API["API Spring Boot (api)"]
        CRUD[16 CRUDs genéricos]
        CACHE[Cache-Aside Redis/simple<br/>LAB-004]
        S3[S3 genérico + avatar<br/>LAB-005]
        LOCK[@Version em Fatura<br/>LAB-006]
    end
    SB --> PG
    L3 -. conceitos: pooling, réplicas, sharding, CAP .-> PG
    CRUD --> PG
    CACHE --> PG
    S3 -->|bytes| BK[(Bucket S3-compatível)]
    S3 -->|só avatar_url| PG
    LOCK --> PG
    MG -. modelo alternativo do mesmo domínio .-> PG
```

## 2. PostgreSQL × MongoDB (LAB-001 × LAB-002)

O mesmo domínio (assinantes, planos, obras, faturas, visualizações) foi modelado duas vezes:

| Eixo | PostgreSQL/Supabase (LAB-001) | MongoDB (LAB-002) |
|---|---|---|
| Estrutura | 16 tabelas, FKs, CHECKs, PKs compostas | 7 coleções; tabelas de domínio simples viram enums |
| Relacionamentos | FK declarativa (integridade do banco) | Embedding (`perfis[]`, `episodios[]`) ou referência estendida (id+nome) |
| Validação | Constraints do DDL + RLS/grants | `$jsonSchema` por coleção |
| Segurança por linha | Sim (35 policies) — **mas a API não usa esse caminho** | Não há equivalente versionado |
| Índices | Só PK/UNIQUE implícitos | Nenhum `createIndex` versionado |
| Evidência de execução | scripts versionados | 1 documento-exemplo por coleção |

Leitura honesta: nenhum dos dois foi medido contra o outro; são duas *modelagens* do mesmo mini-mundo.

## 3. Banco de dados × Object Storage (LAB-005)

O bucket guarda **bytes opacos** endereçados por chave; o banco guarda **metadado relacional** (inclusive a URL do avatar). Não há transação cobrindo os dois — a inconsistência possível (objeto sem URL, URL sem objeto) é o preço dessa separação, e o `@Version` do LAB-006 não se aplica a ela.

## 4. Segurança de dados em camadas — o que existe e o que não existe

| Camada | Lab | Estado real |
|---|---|---|
| RLS/grants no PostgreSQL | LAB-001 | Implementado como scripts; **a API não passa por ele** (conecta como papel único) |
| Autenticação/autorização na API | — | **Inexistente**: sem Spring Security, todos os CRUDs/uploads/Swagger abertos |
| Bean Validation | API | Presente nos controllers; constraints de campo concentradas em `Assinante` |
| Headers em download | LAB-005 | 
osniff` + CSP `sandbox`; inline só para tipos permitidos |
| Segredos | todos | `.env` local não versionado; credenciais S3 opcionais no código |

Resumo: a camada mais sofisticada (RLS) protege o acesso direto ao banco; o caminho efetivo da aplicação (API pública) não tem a mesma proteção. Isso é uma constatação dos arquivos, não um julgamento sobre o escopo acadêmico.

## 5. Desempenho: leitura (LAB-004) × escrita (LAB-006) × escala (LAB-003)

- **Leitura:** Cache-Aside nas listagens de Obra/Assinante (hit evita o banco; miss popula; escrita invalida tudo). Medição 535→6 ms consta **só no relatório**.
- **Escrita sob concorrência:** `@Version` só em Fatura; Obra é o contraexemplo com lost update comprovado em teste.
- **Escala distribuída:** estudada (sharding, réplicas, CAP), **não implementada** — o projeto roda num PostgreSQL único com pool Hikari default.

## 6. Linha do tempo dos labs

| Data | Lab | Entrega |
|---|---|---|
| (BD I) | Base relacional | 16 tabelas + 15 consultas (`cinestream-db`) |
| 12/08/2026 | LAB-001 | Supabase: RLS em 16 tabelas, 35 policies, grants |
| 26/08/2026 | LAB-002 | MongoDB: 7 validators + 7 documentos-exemplo |
| 09/09/2026 | LAB-003 | Seminário de escalabilidade (15 slides) |
| 23/09/2026 | LAB-004 | Cache-Aside na API (Spring Cache/Redis) |
| 26/10/2026 | LAB-005 | Object storage S3 + avatar |
| 04/11/2026 | LAB-006 | `@Version` em Fatura + contraexemplo em Obra |

## 7. Relação com as páginas de conceito

Cada lab tem um documento principal (`LAB-00x-*.md`) e uma página de conceito pré-existente, preservada: [RLS](./DB-010-SEGURANCA-RLS-RBAC.md) · [MongoDB](./DB-005-NOSQL-MODELO-DOCUMENTAL.md) · [Escalabilidade](./DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md) · [Cache-Aside](./DB-008-CACHE-PERFORMANCE.md) · [S3](./DB-011-ARMAZENAMENTO-OBJETOS-S3.md) · [Locking](./DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md).

# Lacunas

Estado das instâncias externas não verificado; divergências relatório × código consolidadas no inventário (§5) não foram "corrigidas" em nenhuma página.

[^relatorio-cinestream]: Fonte narrativa dos 6 blocos e datas.
[^api-readme]: Rotas, contratos S3 e comandos da API.
[^api-labs]: Consolidação dos labs práticos da API (cache, S3, locking).
[^inventario]: Script de ativação de RLS usado como âncora de rastreabilidade local.
