import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { PDFParse } from "pdf-parse";
import { readPages, knowledgeRoot, titleForPage } from "./wiki.js";

export type DraftProposal = {
  id: string;
  createdAt: string;
  source: { original: string; raw: string; sha256: string; category: "relatorios" | "apresentacoes" | "evidencias" };
  extractedText: string;
  affectedPages: Array<{ id: string; title: string }>;
  proposedChanges: string[];
  lacunas: string[];
  status: "pending" | "approved" | "rejected";
};

export function inferCategory(filePath: string): "relatorios" | "apresentacoes" | "evidencias" {
  const name = path.basename(filePath).toLowerCase();
  if (/\.(ppt|pptx)$/.test(name) || name.includes("apresent")) return "apresentacoes";
  if (/\.(png|jpe?g|gif|webp|svg)$/.test(name) || name.includes("evid")) return "evidencias";
  return "relatorios";
}

async function extractText(filePath: string): Promise<string> {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".pdf") {
    const buffer = await fs.readFile(filePath);
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text.trim();
    } finally {
      await parser.destroy();
    }
  }
  if ([".md", ".txt", ".csv", ".json", ".yaml", ".yml"].includes(ext)) {
    return fs.readFile(filePath, "utf8");
  }
  return "";
}

async function hashFile(filePath: string): Promise<string> {
  const buffer = await fs.readFile(filePath);
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

async function copyPreservingSource(sourcePath: string, category: DraftProposal["source"]["category"]): Promise<{ raw: string; sha256: string; duplicate: boolean }> {
  const sha256 = await hashFile(sourcePath);
  const rawDir = path.join(knowledgeRoot(), "raw", category);
  await fs.mkdir(rawDir, { recursive: true });
  const entries = await fs.readdir(rawDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const existing = path.join(rawDir, entry.name);
    if (await hashFile(existing) === sha256) {
      return { raw: path.relative(process.cwd(), existing).replace(/\\/g, "/"), sha256, duplicate: true };
    }
  }
  let destination = path.join(rawDir, path.basename(sourcePath));
  if (await fs.stat(destination).then(() => true).catch(() => false)) {
    const ext = path.extname(destination);
    destination = path.join(rawDir, `${path.basename(destination, ext)}-${Date.now()}${ext}`);
  }
  await fs.copyFile(sourcePath, destination);
  return { raw: path.relative(process.cwd(), destination).replace(/\\/g, "/"), sha256, duplicate: false };
}

export async function createIngestDraft(source: string): Promise<DraftProposal> {
  const absoluteSource = path.resolve(source);
  const stat = await fs.stat(absoluteSource);
  if (!stat.isFile()) throw new Error("A ingestão por arquivo espera um PDF, apresentação, imagem ou Markdown.");

  const category = inferCategory(absoluteSource);
  const preserved = await copyPreservingSource(absoluteSource, category);
  let text = "";
  try {
    text = await extractText(absoluteSource);
  } catch (error) {
    text = `[Extração automática indisponível: ${error instanceof Error ? error.message : "erro desconhecido"}]`;
  }

  const pages = await readPages();
  const termsByPage = pages.map((page) => {
    const title = titleForPage(page).toLowerCase();
    const tags = (page.frontmatter.tags ?? []).join(" ").toLowerCase();
    const haystack = `${title} ${tags} ${page.body.toLowerCase()} `;
    const terms = [...new Set(`${title} ${tags}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((term) => term.length >= 4))];
    const score = terms.reduce((sum, term) => sum + (text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(term) ? 1 : 0), 0);
    return { page, score, haystack };
  });

  const affectedPages = termsByPage
    .filter((item) => item.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => ({ id: item.page.id, title: titleForPage(item.page) }));

  const lacunas = text.startsWith("[Extração automática indisponível")
    ? ["A extração automática falhou; não houve alteração de conteúdo sem revisão humana."]
    : text ? ["Confirmar manualmente quais afirmações da fonte alteram ou ampliam os conceitos afetados."] : ["Tipo de arquivo sem suporte de texto no MVP; adicionar descrição ou evidência revisada manualmente."];

  const proposal: DraftProposal = {
    id: `ingest-${Date.now()}`,
    createdAt: new Date().toISOString(),
    source: { original: absoluteSource, raw: preserved.raw, sha256: preserved.sha256, category },
    extractedText: text.slice(0, 50000),
    affectedPages,
    proposedChanges: preserved.duplicate
      ? ["Fonte já preservada byte a byte; nenhuma cópia adicional foi criada."]
      : ["Nova fonte preservada no diretório raw.", "Nenhum conceito foi alterado automaticamente.", "Revisar as páginas afetadas antes da aprovação."],
    lacunas,
    status: "pending",
  };

  const draftsDir = path.join(knowledgeRoot(), "drafts");
  await fs.mkdir(draftsDir, { recursive: true });
  await fs.writeFile(path.join(draftsDir, `${proposal.id}.json`), JSON.stringify(proposal, null, 2), "utf8");

  await fs.appendFile(path.join(knowledgeRoot(), "log.md"), [
    "",
    `## [${proposal.createdAt}] ingest | ${path.basename(absoluteSource)}`,
    "",
    `- Fonte preservada: \`${preserved.raw}\``,
    `- SHA-256: \`${preserved.sha256}\``,
    `- Páginas afetadas sugeridas: ${affectedPages.map((page) => page.title).join(", ") || "nenhuma"}`,
    "- Status: draft pendente de revisão humana",
    "",
  ].join("\n"), "utf8");

  return proposal;
}

export async function listDrafts(): Promise<DraftProposal[]> {
  const draftsDir = path.join(knowledgeRoot(), "drafts");
  await fs.mkdir(draftsDir, { recursive: true });
  const files = (await fs.readdir(draftsDir)).filter((file) => file.endsWith(".json")).sort().reverse();
  const drafts: DraftProposal[] = [];
  for (const file of files) {
    drafts.push(JSON.parse(await fs.readFile(path.join(draftsDir, file), "utf8")) as DraftProposal);
  }
  return drafts;
}

export async function approveDraft(id: string): Promise<DraftProposal> {
  const draftsDir = path.join(knowledgeRoot(), "drafts");
  const file = path.join(draftsDir, `${id}.json`);
  const draft = JSON.parse(await fs.readFile(file, "utf8")) as DraftProposal;
  draft.status = "approved";
  await fs.writeFile(file, JSON.stringify(draft, null, 2), "utf8");
  await fs.appendFile(path.join(knowledgeRoot(), "log.md"), [
    "",
    `## [${new Date().toISOString()}] review | ${path.basename(draft.source.raw)}`,
    "",
    "- Status: aprovação registrada",
    "- Nenhuma alteração automática de conceito foi aplicada pelo fluxo automático.",
    "",
  ].join("\n"), "utf8");
  return draft;
}

if (process.argv[1]?.endsWith("ingest.js") || process.argv[1]?.endsWith("ingest.ts")) {
  const source = process.argv[2];
  if (!source) {
    console.error("Uso: npm run ingest -- <arquivo>");
    process.exitCode = 1;
  } else {
    createIngestDraft(source).then((draft) => {
      console.log(`Draft criado: knowledge/drafts/${draft.id}.json`);
      console.log(`Fonte preservada: ${draft.source.raw}`);
      console.log(`Páginas sugeridas: ${draft.affectedPages.map((page) => page.title).join(", ") || "nenhuma"}`);
      console.log("Nenhum conceito foi alterado automaticamente.");
    }).catch((error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    });
  }
}
