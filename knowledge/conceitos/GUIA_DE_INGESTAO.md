---
id: INGEST-001
title: "Guia de Ingestão — RAG/LLM da Wiki CineStream"
type: Guia
description: Como esta wiki deve ser ingerida por sistemas RAG/LLM, com mapa de chunks e regras de confiança por fonte.
tags:
  - ingestao
  - rag
  - metadados
  - okf
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório geral (fonte primária narrativa)
  - id: inventario-local
    resource: raw/MATERIAIS-LABORATORIOS/api/README.md
    title: README da API (contratos verificáveis)
domain: Knowledge Base
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Guia de Ingestão (RAG/LLM)

## 1. O que ingerir

Somente `knowledge/conceitos/*.md` (arquivos diretos — o escopo do lint e da busca desta wiki é não-recursivo, `src/lint.ts`/`src/wiki.ts`). **Não** ingerir `knowledge/raw/` como contexto primário: são fontes brutas para verificação, com duplicações (três níveis da mesma árvore — ver [Inventário](./00_INVENTARIO_GERAL.md)) e um `.env` real que jamais deve entrar em prompts, embeddings ou respostas.

## 2. Metadados por documento (frontmatter)

Campos usados nesta wiki (OKF v0.3 + extensão documentada): `type` (**obrigatório**), `title`, `description`, `tags`, `sources[]` (`id`, `resource`, `title`), e nos documentos de lab também `id` (LAB-001…), `category`, `technologies`, `topics`, `source_repositories`, `related_labs`, `language`, `status`. Para recuperação, `title` e `tags` têm peso maior na busca local (+6/+4 por termo, corpo +2 — `src/search.ts`); em RAG externo, usar `tags`/`technologies` como filtros e `id` como chave estável de citação.

## 3. Mapa de chunks sugerido

| Chunk | Fonte | Granularidade sugerida |
|---|---|---|
| Inventário e matriz de rastreabilidade | `00_INVENTARIO_GERAL.md` §§1–5 | 1 chunk por linha da matriz |
| Cada laboratório | `LAB-00X-*.md` §§1–15 | 1 chunk por seção numerada; preservar o cabeçalho com `ID` no texto do chunk |
| Páginas de domínio (canônicas) | `DB-001…DB-014` (ver `KB-TAXONOMIA-MAPA.md`) | 1 chunk por heading `##` |
| Transversal (DB-014) | `DB-014-PERSISTENCIA-POLIGLOTA-DECISAO.md` | Tabelas inteiras como chunks únicos |
| Glossário | `KB-GLOSSARIO-CONSOLIDADO.md` | 1 chunk por termo |
| Auditoria | `FINAL_KNOWLEDGE_AUDIT.md` | 1 chunk por item numerado |

Diagramas Mermaid devem ser **mantidos como texto** no chunk (são a representação da arquitetura declarada) e, quando possível, acompanhados da legenda que distingue implementado de conceito.

## 4. Regras de confiança (ordem de precedência)

1. **Código e DDL executáveis** prevalecem sobre prosa.
2. **Evidências versionadas** (testes, relatórios de evidência no repo) prevalecem sobre o relatório narrativo.
3. **Relatório (PDF)** é a fonte dos objetivos, datas e da medição 535→6 ms — atribuir como "documentado no relatório", nunca como medido/verificado.
4. **Seminário (LAB-003)** é exclusivamente *estudado*: respostas devem dizer "estudado, não implementado".

Divergências conhecidas (RLS 3×16 tabelas; locking em "planos" × só Fatura; Neon fixo × provedor-agnóstico; StreamFlix × CineStream) devem ser **apresentadas como divergência com as duas fontes**, nunca resolvidas em favor de uma só.

## 5. O que nunca responder a partir da wiki

- Valores de credenciais/variáveis de ambiente (apenas **nomes** constam nas páginas).
- Estado atual de instâncias externas (Supabase/Neon/bucket/Redis vivos) — a wiki descreve arquivos versionados.
- Métricas não registradas (nenhum benchmark de escala/Mongo/RLS existe nas fontes).

## 6. Validação antes de ingerir

Executar 
pm install && npm run lint && npm test` na raiz da wiki. O lint verifica frontmatter/`type`/`sources`, existência de recursos locais, links internos `.md`, presença da seção `# Lacunas`, listagem em `knowledge/index.md` e páginas órfãs. Exit code 1 apenas para erros (warnings não reprovam).

# Lacunas

Não há pipeline de embeddings configurado nesta wiki (busca textual local + LLM opcional por variável de ambiente); o mapa acima é o contrato para ingestão externa futura.

# Relações

- [00_INVENTARIO_GERAL](./00_INVENTARIO_GERAL.md)
- [RELATORIO_DE_AUDITORIA_DOCUMENTAL](./RELATORIO_DE_AUDITORIA_DOCUMENTAL.md)
- [GLOSSARIO_TECNICO](./KB-GLOSSARIO-CONSOLIDADO.md)

[^relatorio-cinestream]: Fonte narrativa primária (6 blocos).
[^inventario-local]: Contratos da API usados como exemplo de fonte verificável.
