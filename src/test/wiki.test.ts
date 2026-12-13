import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { parseFrontmatter, readPages, stripMarkdown } from "../wiki.js";
import { queryWiki } from "../query.js";
import { lintWiki } from "../lint.js";

test("parseFrontmatter reads OKF metadata and body", () => {
  const result = parseFrontmatter(`---
type: Conceito
title: Teste
tags: [banco, cache]
---

# Conteudo
`);
  assert.equal(result.frontmatter.type, "Conceito");
  assert.equal(result.frontmatter.title, "Teste");
  assert.deepEqual(result.frontmatter.tags, ["banco", "cache"]);
  assert.match(result.body, /Conteudo/);
});

test("the bundle contains the six concepts plus the lab documentation set", async () => {
  const pages = await readPages();
  // Conjunto mínimo esperado (não contagem exata: páginas novas não devem exigir edição do teste).
  assert.ok(pages.length >= 27, `expected at least 27 pages, got ${pages.length}`);
  assert.ok(pages.every((page) => typeof page.frontmatter.type === "string" && page.frontmatter.type.length > 0));
  assert.ok(pages.every((page) =>
    Array.isArray(page.frontmatter.sources) && page.frontmatter.sources.length > 0,
  ));
  const ids = pages.map((page) => page.id);
  for (const labId of ["LAB-001-PROVISIONAMENTO-SEGURANCA-RLS", "LAB-006-CONCORRENCIA", "00_INVENTARIO_GERAL", "DB-014-PERSISTENCIA-POLIGLOTA-DECISAO", "KB-INVENTARIO-MD", "FINAL_KNOWLEDGE_AUDIT"]) {
    assert.ok(ids.includes(labId), `missing ${labId}`);
  }
});

test("the original report is preserved", async () => {
  const source = path.resolve(process.cwd(), "knowledge", "raw", "relatorios", "relatorio-cinestream.pdf");
  const stat = await fs.stat(source);
  assert.ok(stat.isFile());
  assert.ok(stat.size > 0);
});

test("stripMarkdown produces searchable plain text", () => {
  assert.equal(
    stripMarkdown("# Cache-Aside\n\nA [API](./api.md) usa `cache`."),
    "Cache Aside A usa cache.",
  );
});

test("query returns source-backed pages and works without an API key", async () => {
  delete process.env.LLM_API_KEY;
  const answer = await queryWiki("Qual foi a resposta de cache");
  assert.equal(answer.provider, "local");
  assert.ok(answer.pages.some((page) => page.id === "DB-008-CACHE-PERFORMANCE"));
  assert.ok(answer.sources.some((source) => source.resource.includes("relatorio-cinestream.pdf")));
});

test("PT synonym expansion ranks the domain page first for optimistic locking", async () => {
  delete process.env.LLM_API_KEY;
  const { searchWiki } = await import("../search.js");
  const results = await searchWiki("Como funciona o bloqueio otimista?", 3);
  assert.equal(results[0]?.page.id, "DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING");
});

test("lint validates the current bundle without file mutations", async () => {
  const issues = await lintWiki();
  const errors = issues.filter((issue) => issue.severity !== "warning");
  assert.deepEqual(errors, []);
});
