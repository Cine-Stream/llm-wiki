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

test("the bundle contains exactly the six CineStream concepts", async () => {
  const pages = await readPages();
  assert.equal(pages.length, 6);
  assert.ok(pages.every((page) => page.frontmatter.type === "Conceito"));
  assert.ok(pages.every((page) =>
    Array.isArray(page.frontmatter.sources) && page.frontmatter.sources.length > 0,
  ));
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
  assert.ok(answer.pages.some((page) => page.id === "cache-aside"));
  assert.ok(answer.sources.some((source) => source.resource.includes("relatorio-cinestream.pdf")));
});

test("lint validates the current bundle without file mutations", async () => {
  const issues = await lintWiki();
  const errors = issues.filter((issue) => issue.severity !== "warning");
  assert.deepEqual(errors, []);
});
