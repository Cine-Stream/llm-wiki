---
id: AUDIT-001
title: "Relatório de Auditoria Documental — Wiki CineStream"
type: Auditoria
description: Auditoria de cobertura, divergências e pendências da documentação dos laboratórios do CineStream.
tags:
  - auditoria
  - qualidade
  - lint
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório geral dos 6 blocos
  - id: api-labs-readme
    resource: raw/MATERIAIS-LABORATORIOS/api/docs/laboratorios/README.md
    title: Consolidação dos labs da API
  - id: inventario
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/supabase/ativacao_rls.sql
    title: Âncora local de evidência do LAB-001
domain: Knowledge Base
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Relatório de Auditoria Documental

> **Status (substituído):** auditoria da etapa de laboratórios. A auditoria atual é [FINAL_KNOWLEDGE_AUDIT](./FINAL_KNOWLEDGE_AUDIT.md). Mantido como registro histórico.

Auditoria realizada sobre a pasta pai `CINESTREMTEMP/` (5 diretórios de material + esta wiki), com leitura integral dos arquivos relevantes e conferência por SHA-256 das cópias. Nenhum repositório de origem foi alterado; nenhum segredo foi lido ou reproduzido.

## 1. Arquivos analisados (contagem)

| Área | Volume conferido |
|---|---|
| `api` | `pom.xml`, README, `application.properties`, `db/schema.sql`, **92** arquivos Java em `src/main`, **7** classes de teste (34 métodos), `docs/evidencias/*`, Postman, `.env.example`, git log |
| `cinestream-db` | `schema.sql` (16 tabelas), `queries.sql` (15 consultas), 2 SVG, README, git log (3 commits) |
| `CineStreamBD-II` | DDL, `ativacao_rls.sql`, **35 policies**, 2 grants, 2 scripts de papel, 7 docs de políticas, git log (19 commits) |
| `Cinestream-MongoDB` | 7 validators + 7 documentos-exemplo (contagem: 1 doc/coleção), README, git log (5 commits) |
| `MATERIAIS-LABORATORIOS` | Árvore completa sem `target/`; hash 158/158 idêntico à cópia em `knowledge/raw/` |
| Wiki preexistente | `index.md`, `log.md`, 6 conceitos, `src/lint.ts`/`wiki.ts`/`search.ts`/`query.ts` |
| Relatório PDF | 6 blocos (12/08–04/11/2026); SHA-256 confere com `log.md` |

## 2. Laboratórios documentados

| Lab | Documento principal | Conceito preexistente | Estado |
|---|---|---|---|
| LAB-001 RLS | `LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md` | `DB-010-SEGURANCA-RLS-RBAC.md` | Scripts implementados; execução não comprovada |
| LAB-002 MongoDB | `LAB-002-MODELAGEM-MONGODB.md` | `DB-005-NOSQL-MODELO-DOCUMENTAL.md` | Modelagem implementada; sem instância |
| LAB-003 Escalabilidade | `LAB-003-ESCALABILIDADE.md` | `DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md` | **Estudado** (seminário) |
| LAB-004 Caching | `LAB-004-CACHING.md` | `DB-008-CACHE-PERFORMANCE.md` | Implementado + testes |
| LAB-005 S3 | `LAB-005-OBJECT-STORAGE.md` | `DB-011-ARMAZENAMENTO-OBJETOS-S3.md` | Implementado + testes/evidências |
| LAB-006 Concorrência | `LAB-006-CONCORRENCIA.md` | `DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md` | Implementado em `Fatura` |

Plus: inventário, transversal, glossário, guia de ingestão e este relatório.

## 3. Arquivos que não puderam ser analisados integralmente

- **Slides do LAB-003** (`Architecting_Scalable_Databases_PDF.pdf`): 15 páginas somente em imagem (0 streams de texto). Conteúdo atribuído via revisão visual já registrada no conceito — não extraível por texto.
- **`target/` da API** (classes compiladas, surefire): inventariado, não usado como fonte de afirmações (relatório local não versionado é citado apenas como evidência de execução intermediária).
- **`.env` reais**: existência e nomes de variáveis conferidos; valores deliberadamente não lidos.
- **Instâncias externas** (Supabase, Neon, bucket, Redis, MongoDB): nenhum acesso — análise limitada a arquivos versionados.

## 4. Informações ausentes

- Benchmarks versionados (a medição 535→6 ms existe só no relatório); hardware/volume/ambiente não determináveis.
- Scripts de instalação/execução das camadas Supabase e MongoDB; testes de policies; índices secundários (SQL e Mongo).
- Capturas de tela (Postman) — ausência declarada no README da API.
- Dockerfile/Docker Compose em todos os repos.
- Evidência HTTP ponta-a-ponta do 409 de optimistic locking.

## 5. Problemas encontrados

1. **API sem autenticação/autorização** — sem Spring Security; todos os CRUDs, uploads e Swagger abertos. A RLS do LAB-001 não protege o caminho da API.
2. **Handler 409** cobre só a exceção do Spring e devolve String plana, fora do envelope JSON dos demais erros.
3. **Evidências defasadas**: `s3-test-report.txt` (22 testes, 03/12) anterior às classes de cache/concorrência; suíte atual de 34 métodos só tem relatório Surefire local.
4. **`schema.sql` manual e destrutivo** (`DROP`+`CREATE` de 16 tabelas, sem init automático): banco novo exige rodá-lo à mão; rodá-lo apaga dados. Hibernate `validate` não checa UNIQUE/CHECK (há `unique=true` em entidades sem UNIQUE no DDL).
5. **Cache parcial**: só listagens de Obra/Assinante; `GET /{id}` e demais recursos fora; sem Redis o TTL não se aplica; `@EnableCaching` duplicado com `CacheConfig` vazia.
6. **Upload genérico sem allowlist de tipos** (avatar tem, baseada no content-type do cliente); S3 fora da transação do avatar.
7. **`DataSeeder` ligado por padrão** (`matchIfMissing=true`), propriedade fora do `.env.example`.
8. **Grant × policy conflitantes** no LAB-001 (§12 do LAB-001) e grants amplos demais em `grant_authenticateds.sql`.
9. **`.env` duplicado** em `api/` e na cópia `knowledge/raw/.../api/` — segundo diretório de trabalho com o mesmo segredo (risco local; não versionado).

## 6. Duplicações identificadas

Três níveis bit a bit iguais (SHA-256): repositórios de origem → `MATERIAIS-LABORATORIOS/` (agregador) → `knowledge/raw/MATERIAIS-LABORATORIOS/`. A cópia da wiki está **untracked** no Git (`knowledge/raw/MATERIAIS-LABORATORIOS/`). Documentação duplicada: evitada — conceitos preexistentes preservados e labs documentados uma única vez cada, com links cruzados.

## 7. Divergências entre relatório e código

Consolidado no [Inventário (§5)](./00_INVENTARIO_GERAL.md): RLS 3×16 tabelas; locking "planos"× só Fatura; Neon fixo × provedor-agnóstico; "StreamFlix"×"CineStream"; `dados_exemplo/`×`data/`; `.jpg`×`.svg`; 22×34 testes; grant anon de `classificacao_maturidade` × ausência de GRANT. Nenhuma foi normalizada silenciosamente.

## 8. Conformidade com o lint (inspeção prévia)

Antes desta auditoria, 
ode_modules/` estava ausente (lint/testes não executáveis). Verificação final por execução registrada no `log.md` da wiki após 
pm install`. Por inspeção de `src/lint.ts`: todas as páginas novas têm `type`, `sources[].resource` locais existentes, `# Lacunas`, listagem no índice e inbound de outra página conceitual. (Ver §9.)

## 9. Melhorias recomendadas

1. Mover o `.env` real para fora de `knowledge/raw/` e decidir o destino Git da cópia agregada (trackear sem `.env`, ou remover a cópia e referenciar os repos).
2. Adicionar teste HTTP do 409 (MockMvc) e padronizar o envelope da resposta.
3. Versionar um benchmark mínimo de cache (comando + resultado) para substituir a medição sem proveniência.
4. Criar script único e idempotente de instalação Supabase/Mongo, ou declarar explicitamente a ordem manual nas páginas de lab.
5. Alinhar README×realidade nos pontos menores (`data/`, `.svg`, `unique` no DDL) numa revisão de manutenção.
6. Decidir se Spring Security entra no escopo — hoje a resposta correta é "não há autenticação na API".

## 10. Pendências para a próxima revisão

- Reexecutar 
pm run lint` e 
pm test` após 
pm install` e registrar o resultado em `knowledge/log.md`.
- Confirmar (se houver acesso autorizado) o estado das instâncias Supabase/Mongo e o provedor S3 real — fora do escopo desta auditoria de arquivos.
- Extrair texto dos slides do LAB-003 por OCR, se necessário, para sair da revisão visual.

# Lacunas

Esta auditoria cobre arquivos versionados locais; serviços externos e o `.env` foram tratados apenas por existência/nomes. O resultado da execução de lint/testes é registrado separadamente em `log.md`.

[^relatorio-cinestream]: Fonte narrativa dos 6 blocos.
[^api-labs-readme]: Consolidação dos labs da API e contratos.
[^inventario]: Âncora de rastreabilidade do LAB-001.
