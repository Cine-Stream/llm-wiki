---
id: INV-000
type: Inventario
title: "Inventário Geral — Materiais dos Laboratórios CineStream"
description: Visão geral auditada de todos os repositórios, laboratórios, tecnologias e duplicações que alimentam esta wiki.
tags:
  - inventario
  - auditoria
  - laboratorios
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
    title: Relatório de Laboratório Prático — Projeto CineStream (6 blocos, ago–nov/2026)
  - id: api-readme
    resource: raw/MATERIAIS-LABORATORIOS/api/README.md
    title: README da API Spring Boot do CineStream
  - id: api-laboratorios
    resource: raw/MATERIAIS-LABORATORIOS/api/docs/laboratorios/README.md
    title: Consolidação dos laboratórios implementados na API
  - id: supabase-readme
    resource: raw/MATERIAIS-LABORATORIOS/supabase/README.md
    title: README do repositório Supabase/RLS (Lab 01)
  - id: mongo-readme
    resource: raw/MATERIAIS-LABORATORIOS/mongo-db/README.md
    title: README do repositório MongoDB (Lab 02)
  - id: banco-inicio-readme
    resource: raw/MATERIAIS-LABORATORIOS/banco_inicio/README.md
    title: README do modelo relacional inicial (Banco de Dados I)
domain: Knowledge Base
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Inventário Geral

> **Status (substituído):** inventário da etapa de laboratórios. A referência atual de fontes é [KB-INVENTARIO-MD](./KB-INVENTARIO-MD.md) e a taxonomia é [KB-TAXONOMIA-MAPA](./KB-TAXONOMIA-MAPA.md). Mantido como registro histórico.

Este documento registra o que foi efetivamente encontrado nas fontes, antes de qualquer síntese. Ele é a referência de rastreabilidade da wiki: toda afirmação nas páginas de laboratório deve poder ser reconduzida a um arquivo abaixo. Nenhum valor de credencial é reproduzido — apenas nomes de variáveis e de arquivos.

## 1. Fontes analisadas

A pasta de trabalho pai (`CINESTREMTEMP/`) continha seis diretórios. Cinco são material de laboratório; o sexto (`wiki-llm/`) é esta própria wiki. Dentro de `knowledge/raw/` há uma cópia agregada (`MATERIAIS-LABORATORIOS/`) e o relatório geral em PDF.[^relatorio-cinestream]

| Diretório de origem | Papel | Conteúdo relevante (sem `target/`, `.git/`, `.idea/`) |
|---|---|---|
| `cinestream-db/` | Base relacional (Banco de Dados I, pré-lab) | `sql/schema.sql` (16 tabelas), `sql/queries.sql` (15 consultas), 2 diagramas SVG, README |
| `CineStreamBD-II/` | LAB-001 — Supabase/RLS | `criacao_tabelas.sql`, `ativacao_rls.sql`, 6 arquivos de policies (35 policies), 2 grants, 2 scripts de papel admin/user, 7 docs de políticas |
| `Cinestream-MongoDB/` | LAB-002 — MongoDB | 7 `validators/*.validator.json` (`$jsonSchema`), 7 `data/*.json` (1 documento-exemplo por coleção), README |
| `api/` | LAB-004, LAB-005, LAB-006 (e CRUD base) | Spring Boot: 92 arquivos Java em `src/main`, 7 classes de teste (34 métodos), `db/schema.sql`, evidências S3, coleção Postman |
| `MATERIAIS-LABORATORIOS/` | Agregador sem `.git` na raiz | Cópias de todos os itens acima + `slides/Architecting_Scalable_Databases_PDF.pdf` (15 slides, só imagens) |
| `wiki-llm/knowledge/raw/` | Fonte já ingestada nesta wiki | Cópia byte-idêntica de `MATERIAIS-LABORATORIOS/` (158/158 arquivos iguais por SHA-256, excluindo `target/`) + `relatorios/relatorio-cinestream.pdf` |

## 2. Matriz de rastreabilidade

| Laboratório | Repositório (origem) | Tecnologias | Evidências conferidas | Situação da análise |
|---|---|---|---|---|
| Base (BD I) | `cinestream-db` | PostgreSQL (Neon), SQL | `schema.sql`, `queries.sql`, modelos SVG | Documentado como contexto do LAB-001 |
| LAB-001 — Provisionamento, Segurança em Nuvem e RLS | `CineStreamBD-II` | PostgreSQL, Supabase, SQL, JWT/`app_metadata` | `ativacao_rls.sql` (16 tabelas), 35 policies, grants, docs por tabela | Documentado; execução contra instância real não comprovada |
| LAB-002 — Modelagem Orientada a Documentos | `Cinestream-MongoDB` | MongoDB, JSON Schema, Extended JSON | 7 validators, 7 documentos-exemplo inter-referenciados | Documentado; sem instância/benchmark |
| LAB-003 — Escalabilidade de Banco de Dados | `MATERIAIS-LABORATORIOS/slides` (+ relatório) | Conceitos: sharding, replicação, CAP, pooling | PDF de 15 slides (imagens, revisão visual) | **Estudado** (seminário); nenhuma técnica implementada no CineStream |
| LAB-004 — Caching e Otimização de Leitura | `api` | Spring Boot, Spring Cache, Redis (opcional), H2 (teste) | `ObraService`, `AssinanteService`, `application.properties`, `RedisCache*Test` | Implementado e testado; medição 535 ms → 6 ms é do relatório, sem benchmark versionado |
| LAB-005 — Object Storage (S3) | `api` | AWS SDK v2 (S3), endpoint S3-compatível | `armazenamento/*`, `PerfilAvatar*`, evidências HTTP, Postman, 21 testes S3 | Implementado; provedor real (Neon) só comprovável via `.env`, não pelo código |
| LAB-006 — Concorrência e Baixa Latência | `api` | Spring Data JPA/Hibernate, `@Version` | `Fatura.java`, `ApiExceptionHandler`, `FaturaBloqueioOtimistaTest`, `ObraSemBloqueioOtimistaTest` | Implementado em `Fatura`; `Obra` é o contraexemplo (lost update); 409 HTTP sem evidência ponta-a-ponta |

## 3. Tecnologias e linguagens encontrados

- **Linguagens:** Java 17 (API), SQL (PostgreSQL), JSON/Extended JSON (MongoDB), YAML/Properties (configuração), PowerShell (script de commit), TypeScript (esta wiki).
- **Banco de dados:** PostgreSQL hospedado no Supabase (LAB-001) e no Neon (base BD I e API); MongoDB como modelo documental alternativo (LAB-002).
- **Nuvem/serviços:** Supabase (PostgreSQL + Auth/JWT + RLS), Neon (PostgreSQL gerenciado e, segundo os docs, Object Storage compatível com S3), AWS SDK v2 para S3.
- **Frameworks da API** (`api/pom.xml`): Spring Boot 4.1.1 (`web`, `data-jpa`, `cache`, `data-redis`, `validation`), PostgreSQL JDBC, springdoc-openapi 3.1.1, testes com `spring-boot-starter-test` + H2. **Ausentes:** Spring Security, Flyway/Liquibase, WireMock.
- **Infraestrutura:** não há Dockerfile ou Docker Compose em nenhum repositório analisado.

## 4. Duplicações identificadas

Há **três níveis da mesma árvore** com conteúdo idêntico (SHA-256 conferido):

1. Repositórios de origem (`cinestream-db`, `CineStreamBD-II`, `Cinestream-MongoDB`, `api`) — únicos com histórico Git próprio.
2. Agregador `MATERIAIS-LABORATORIOS/` na pasta pai, sem `.git`.
3. Cópia `knowledge/raw/MATERIAIS-LABORATORIOS/` nesta wiki — atualmente **não rastreada** pelo Git da wiki (`git status` mostra `?? knowledge/raw/MATERIAIS-LABORATORIOS/`).

Implicação: edições futuras nos repositórios de origem **não** se refletem automaticamente nas cópias 2 e 3. Correções aplicadas à cópia `raw/` violariam o protocolo de preservação; qualquer divergência futura exige nova ingestão.

## 5. Divergências registradas (não normalizadas silenciosamente)

| Tema | Relatório afirma | Código/arquivos mostram |
|---|---|---|
| RLS no LAB-001 | 3 tabelas críticas (Assinante, Perfil, Fatura) | `ativacao_rls.sql` habilita RLS em **16 tabelas**; 35 policies |
| Locking otimista no LAB-006 | "pagamento de faturas **ou alteração de planos**" | `@Version` existe **só em `Fatura`**; `Plano` não tem |
| Provedor do LAB-005 | "NeonDB Store" | Código é **provedor-agnóstico** (endpoint S3-compatível opcional); Neon consta nos docs, não no código |
| Nome do projeto | "CineStream" (relatório/API) | READMEs de `CineStreamBD-II` e `Cinestream-MongoDB` intitulam-se "**StreamFlix**" |
| Pasta de dados Mongo | — | README cita `dados_exemplo/`; pasta real é `data/` |
| Diagramas BD I | README cita `.jpg` | Arquivos reais são `.svg` (modelo-conceitual e modelo-relacional) |
| Testes da API | evidência de 22 testes (2026-12-03) | Suíte atual: 34 métodos em 7 classes; os 12 novos só têm relatório local não versionado |

## 6. Arquivos importantes ausentes

- Nenhum script de seed/execução versionado para Supabase ou MongoDB (há `DataSeeder` apenas na API Spring).
- Nenhum benchmark versionado de cache, escalabilidade ou concorrência (a tabela 535 ms → 6 ms existe somente no relatório).
- Nenhuma captura de tela de Postman (o README da API declara explicitamente a ausência).
- Nenhum Dockerfile/Docker Compose.
- Nenhum teste automatizado para as camadas Supabase/RLS ou MongoDB.

## 7. Segredos e arquivos sensíveis

Existe um `.env` real (não versionado) em `api/.env` e na sua cópia dentro de `knowledge/raw/`. Este inventário registra **apenas nomes de variáveis** (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `CACHE_TYPE`, `REDIS_HOST`, `REDIS_PORT`, `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET`, `S3_PUBLIC_BASE_URL`, e fallbacks `S3_ENDPOINT`, `AWS_SESSION_TOKEN`, `S3_MAX_BYTES`). O risco residual é a **duplicação local do mesmo segredo em dois diretórios**; mover o `.env` para fora do `raw/` é recomendado na auditoria.

# Lacunas

- O estado atual das instâncias externas (Supabase, Neon, bucket S3, Redis) não foi verificado: a análise cobre arquivos versionados, não serviços vivos.
- O PDF dos slides do LAB-003 contém apenas imagens (0 streams de texto); o conteúdo atribuído a ele vem da revisão visual registrada na página de conceito, não de extração textual.
- Os commits citados nas páginas de conceito preexistentes foram reaproveitados como metadado; esta auditoria conferiu a cópia local em `raw/`, byte a byte, contra os repositórios da pasta pai.

# Relações

- [LAB-001 — Provisionamento, Segurança em Nuvem e RLS](./LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md)
- [LAB-002 — Modelagem Orientada a Documentos](./LAB-002-MODELAGEM-MONGODB.md)
- [LAB-003 — Escalabilidade de Banco de Dados](./LAB-003-ESCALABILIDADE.md)
- [LAB-004 — Caching e Otimização de Leitura](./LAB-004-CACHING.md)
- [LAB-005 — Object Storage](./LAB-005-OBJECT-STORAGE.md)
- [LAB-006 — Concorrência e Baixa Latência](./LAB-006-CONCORRENCIA.md)
- [Guia de Ingestão (RAG/LLM)](./GUIA_DE_INGESTAO.md)
- [Relatório de Auditoria Documental](./RELATORIO_DE_AUDITORIA_DOCUMENTAL.md)

[^relatorio-cinestream]: Relatório geral dos 6 blocos de laboratório (12/08 a 04/11/2026), preservado em `raw/relatorios/`.
[^api-readme]: Contrato da API, rotas S3 e comandos Maven em `raw/MATERIAIS-LABORATORIOS/api/README.md`.
[^api-laboratorios]: Consolidação dos labs 004–006 em `raw/MATERIAIS-LABORATORIOS/api/docs/laboratorios/README.md`.
[^supabase-readme]: Escopo, estrutura e matriz de políticas em `raw/MATERIAIS-LABORATORIOS/supabase/README.md`.
[^mongo-readme]: Decisões de modelagem e ordem de criação das coleções em `raw/MATERIAIS-LABORATORIOS/mongo-db/README.md`.
[^banco-inicio-readme]: Origem do modelo relacional em `raw/MATERIAIS-LABORATORIOS/banco_inicio/README.md`.
