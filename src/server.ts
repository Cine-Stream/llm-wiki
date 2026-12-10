import express from "express";
import path from "node:path";
import { promises as fs } from "node:fs";
import { marked } from "marked";
import { readPages, stripMarkdown, knowledgeRoot } from "./wiki.js";
import { searchWiki } from "./search.js";
import { queryWiki } from "./query.js";
import { approveDraft, createIngestDraft, listDrafts } from "./ingest.js";
import { lintWiki } from "./lint.js";

const app = express();
const port = Number(process.env.PORT ?? 3000);
app.use(express.json({ limit: "2mb" }));

function layout(title: string, content: string): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} — CineStream Wiki</title>
  <link rel="stylesheet" href="/public/styles.css">
  <script defer src="/public/app.js"></script>
</head>
<body>
  <header>
    <a class="brand" href="/">CineStream Wiki</a>
    <nav class="nav">
      <a href="/buscar">Buscar</a>
      <a href="/consultar">Consultar</a>
      <a href="/ingest">Ingerir</a>
      <a href="/revisao">Revisão</a>
      <a href="/lint">Lint</a>
    </nav>
  </header>
  <main>${content}</main>
  <footer>Wiki persistente em Markdown · OKF v0.3 · LLM opcional · Fontes raw preservadas</footer>
</body>
</html>`;
}

app.use("/public", express.static(path.resolve(process.cwd(), "public")));
app.use("/sources", express.static(knowledgeRoot()));

app.get("/", async (_req, res) => {
  const indexMarkdown = await fs.readFile(path.join(knowledgeRoot(), "index.md"), "utf8");
  const pages = await readPages();
  const cards = pages.map((page) => `
    <article class="card">
      <h2><a href="/page/${page.id}">${escapeHtml(page.frontmatter.title ?? page.id)}</a></h2>
      <p>${escapeHtml(page.frontmatter.description ?? "")}</p>
      ${(page.frontmatter.tags ?? []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
    </article>`).join("");
  res.send(layout("Início", `<section>${marked.parse(indexMarkdown.replace(/^---\n[\s\S]*?\n---\n/, ""))}</section><section class="cards">${cards}</section>`));
});

app.get("/page/:id", async (req, res) => {
  const pages = await readPages();
  const page = pages.find((item) => item.id === req.params.id);
  if (!page) {
    res.status(404).send(layout("Não encontrada", "<h1>Página não encontrada</h1><p><a href='/'>Voltar ao início</a></p>"));
    return;
  }
  const sources = page.frontmatter.sources ?? [];
  const sourceLinks = sources.map((source) => {
    const href = source.resource?.startsWith("http") ? source.resource : `/sources/${source.resource?.replace(/^raw\//, "raw/")}`;
    return `<li><a href="${href}" target="_blank" rel="noopener">${escapeHtml(source.title ?? source.resource ?? "Fonte")}</a></li>`;
  }).join("");
  res.send(layout(page.frontmatter.title ?? page.id, `
    <nav class="breadcrumb"><a href="/">Índice</a> / ${escapeHtml(page.frontmatter.title ?? page.id)}</nav>
    <article class="page">${marked.parse(page.body)}</article>
    ${sources.length ? `<aside class="sources"><h2>Fontes</h2><ul>${sourceLinks}</ul></aside>` : ""}
  `));
});

app.get("/api/search", async (req, res) => {
  const query = String(req.query.q ?? "").trim();
  res.json(query ? (await searchWiki(query)).map((result) => ({
    id: result.page.id,
    title: result.page.frontmatter.title ?? result.page.id,
    description: result.page.frontmatter.description ?? "",
    score: result.score,
  })) : []);
});

app.get("/buscar", async (req, res) => {
  const query = String(req.query.q ?? "").trim();
  const results = query ? await searchWiki(query) : [];
  const items = results.map((result) => `
    <li><a href="/page/${result.page.id}">${escapeHtml(result.page.frontmatter.title ?? result.page.id)}</a>
    <p>${escapeHtml(result.page.frontmatter.description ?? "")}</p></li>`).join("");
  res.send(layout("Busca", `
    <h1>Buscar na Wiki</h1>
    <form class="search-page" action="/buscar" method="get">
      <input name="q" value="${escapeHtml(query)}" placeholder="Título, tag ou conteúdo">
      <button type="submit">Buscar</button>
    </form>
    ${query ? `<p>${results.length} resultado(s) para <strong>${escapeHtml(query)}</strong>.</p>` : ""}
    <ul class="results">${items}</ul>
  `));
});

app.get("/consultar", (_req, res) => {
  res.send(layout("Consultar", `
    <h1>Consultar com a Wiki</h1>
    <form id="query-form" class="query-form">
      <textarea name="q" rows="4" placeholder="Ex.: O que foi registrado sobre Cache-Aside no CineStream?" required></textarea>
      <button type="submit">Consultar</button>
    </form>
    <section id="answer" class="answer" aria-live="polite"></section>
  `));
});

app.post("/api/query", async (req, res) => {
  const question = String(req.body?.q ?? "").trim();
  if (!question) {
    res.status(400).json({ error: "Pergunta não informada." });
    return;
  }
  res.json(await queryWiki(question));
});

app.get("/ingest", (_req, res) => {
  res.send(layout("Ingerir fonte", `
    <h1>Ingerir fonte</h1>
    <p>Informe um caminho local já existente. O arquivo original será copiado para <code>knowledge/raw/</code> sem alteração.</p>
    <form id="ingest-form" class="query-form">
      <input name="source" type="text" placeholder="C:\\caminho\\para\\fonte.pdf" required>
      <button type="submit">Criar draft de ingestão</button>
    </form>
    <section id="ingest-result" class="answer" aria-live="polite"></section>
  `));
});

app.post("/api/answers/save", async (req, res) => {
  const question = String(req.body?.question ?? "").trim();
  const answer = String(req.body?.answer ?? "").trim();
  const pages = Array.isArray(req.body?.pages) ? req.body.pages : [];
  const sources = Array.isArray(req.body?.sources) ? req.body.sources : [];
  if (!question || !answer) {
    res.status(400).json({ error: "Pergunta e resposta são obrigatórias." });
    return;
  }
  const draftId = `answer-${Date.now()}`;
  const draftDir = path.join(knowledgeRoot(), "drafts");
  await fs.mkdir(draftDir, { recursive: true });
  const sourceLinks = sources.map((source: { title?: string; resource?: string }) =>
    `  - resource: ${source.resource ?? ""}${source.title ? `\n    title: ${source.title}` : ""}`
  ).join("\n");
  const markdown = `---
type: Conceito
title: Resposta sobre ${question.slice(0, 80)}
description: Resposta derivada aprovada pela Wiki CineStream.
tags: [resposta, consulta]
sources:
${sourceLinks || "  - resource: raw/relatorios/relatorio-cinestream.pdf\n    title: Relatório de Laboratório Prático — Projeto CineStream"}
---

# Pergunta

${question}

# Resposta

${answer}

# Páginas consultadas

${pages.map((page: { id?: string; title?: string }) => `- [${page.title ?? page.id}](${page.id ? `../conceitos/${page.id}.md` : ""})`).join("\n")}

# Lacunas

Resposta registrada como draft; confirmar a aprovação humana antes da publicação.
`;
  await fs.writeFile(path.join(draftDir, `${draftId}.md`), markdown, "utf8");
  await fs.appendFile(path.join(knowledgeRoot(), "log.md"), `\n## [${new Date().toISOString()}] query-draft | ${question.slice(0, 100)}\n\n- Resposta salva em draft aguardando revisão humana.\n`, "utf8");
  res.status(201).json({ id: draftId, path: `knowledge/drafts/${draftId}.md` });
});

app.get("/revisao", async (_req, res) => {
  const drafts = await listDrafts();
  const answerDrafts = (await fs.readdir(path.join(knowledgeRoot(), "drafts"), { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.startsWith("answer-") && entry.name.endsWith(".md"))
    .map((entry) => entry.name);
  const cards = [
    ...drafts.map((draft) => `
      <article class="card" data-draft="${draft.id}">
        <h2>${escapeHtml(path.basename(draft.source.original))}</h2>
        <p>Status: <strong>${draft.status}</strong></p>
        <p>Páginas sugeridas: ${draft.affectedPages.map((page) => escapeHtml(page.title)).join(", ") || "nenhuma"}</p>
        <button type="button" class="approve-draft" data-id="${draft.id}">Aprovar preservação</button>
      </article>`),
    ...answerDrafts.map((name) => `
      <article class="card">
        <h2>${escapeHtml(name)}</h2>
        <p>Resposta derivada aguardando revisão humana.</p>
        <a href="/draft/${encodeURIComponent(name)}">Revisar Markdown</a>
      </article>`),
  ].join("");
  res.send(layout("Revisão", `<h1>Revisão humana</h1><p>Nenhuma alteração automática é aplicada sem aprovação.</p><section class="cards">${cards || "<p>Não há drafts pendentes.</p>"}</section>`));
});

app.post("/api/drafts/:id/approve", async (req, res) => {
  try {
    res.json(await approveDraft(req.params.id));
  } catch (error) {
    res.status(404).json({ error: error instanceof Error ? error.message : "Draft não encontrado." });
  }
});

app.post("/api/ingest", async (req, res) => {
  const source = String(req.body?.source ?? "").trim();
  if (!source) {
    res.status(400).json({ error: "Informe o caminho local da fonte." });
    return;
  }
  try {
    res.status(201).json(await createIngestDraft(source));
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "Falha na ingestão." });
  }
});

app.get("/draft/:name", async (req, res) => {
  const safeName = path.basename(req.params.name);
  const file = path.join(knowledgeRoot(), "drafts", safeName);
  try {
    const markdown = await fs.readFile(file, "utf8");
    res.send(layout("Draft", `<article class="page">${marked.parse(markdown)}</article>`));
  } catch {
    res.status(404).send(layout("Draft não encontrado", "<h1>Draft não encontrado</h1>"));
  }
});

app.get("/lint", async (_req, res) => {
  const issues = await lintWiki();
  const items = issues.map((issue) => `
    <li class="${issue.severity === "warning" ? "warning" : "error"}">
      <strong>${escapeHtml(issue.file)}</strong>: ${escapeHtml(issue.message)}
    </li>`).join("");
  res.send(layout("Lint", `<h1>Revisão da Wiki</h1><p>${issues.length} inconsistência(s).</p><ul class="lint-list">${items || "<li>Lint OK.</li>"}</ul>`));
});

app.get("/api/lint", async (_req, res) => {
  res.json(await lintWiki());
});

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[character] ?? character);
}

app.listen(port, () => {
  console.log(`CineStream LLM Wiki disponível em http://localhost:${port}`);
});
