import { promises as fs } from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { knowledgeRoot, parseFrontmatter } from "./wiki.js";

export type Issue = { file: string; message: string; severity?: "error" | "warning" };

export async function lintWiki(): Promise<Issue[]> {
  const issues: Issue[] = [];
  const root = knowledgeRoot();
  const conceptsDir = path.join(root, "conceitos");
  const entries = await fs.readdir(conceptsDir, { withFileTypes: true });
  const conceptFiles = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".md"));
  const ids = new Set(conceptFiles.map((entry) => path.basename(entry.name, ".md")));
  const indexedIds = new Set<string>();
  const inbound = new Map<string, number>();
  conceptFiles.forEach((entry) => inbound.set(path.basename(entry.name, ".md"), 0));

  for (const entry of conceptFiles) {
    const filePath = path.join(conceptsDir, entry.name);
    const markdown = (await fs.readFile(filePath, "utf8")).replace(/\r\n/g, "\n");
    if (!markdown.startsWith("---\n")) {
      issues.push({ file: `conceitos/${entry.name}`, message: "Arquivo sem frontmatter." });
      continue;
    }
    const end = markdown.indexOf("\n---\n", 4);
    if (end === -1) {
      issues.push({ file: `conceitos/${entry.name}`, message: "Frontmatter sem delimitador final." });
      continue;
    }
    try {
      YAML.parse(markdown.slice(4, end));
    } catch (error) {
      issues.push({ file: `conceitos/${entry.name}`, message: `YAML inválido: ${error instanceof Error ? error.message : "erro desconhecido"}` });
    }
    const parsed = parseFrontmatter(markdown);
    if (!parsed.frontmatter.type) {
      issues.push({ file: `conceitos/${entry.name}`, message: "Campo type ausente." });
    }
    if (!Array.isArray(parsed.frontmatter.sources) || parsed.frontmatter.sources.length === 0) {
      issues.push({ file: `conceitos/${entry.name}`, message: "Página sem fontes." });
    } else {
      for (const source of parsed.frontmatter.sources) {
        if (!source.resource) {
          issues.push({ file: `conceitos/${entry.name}`, message: "Fonte sem resource." });
          continue;
        }
        if (/^https?:\/\//.test(source.resource)) continue;
        const sourcePath = path.resolve(root, source.resource);
        try {
          await fs.access(sourcePath);
        } catch {
          issues.push({ file: `conceitos/${entry.name}`, message: `Fonte inexistente: ${source.resource}` });
        }
      }
    }
    const links = [...markdown.matchAll(/\[[^\]]+\]\(([^)#]+)(?:#[^)]+)?\)/g)].map((match) => match[1]);
    for (const link of links) {
      if (/^(https?:|mailto:)/.test(link)) continue;
      const resolved = link.startsWith("/") ? path.resolve(root, `.${link}`) : path.resolve(path.dirname(filePath), decodeURIComponent(link));
      if (!resolved.endsWith(".md") || resolved.includes("raw")) {
        continue;
      }
      try {
        await fs.access(resolved);
        const targetId = path.basename(resolved, ".md");
        inbound.set(targetId, (inbound.get(targetId) ?? 0) + 1);
      } catch {
        issues.push({ file: `conceitos/${entry.name}`, message: `Link interno quebrado: ${link}` });
      }
    }

    const sourceIds = new Set(
      (parsed.frontmatter.sources ?? [])
        .map((source) => source.id)
        .filter((id): id is string => Boolean(id)),
    );
    const footnotes = [...markdown.matchAll(/\[\^([^\]]+)\]:/g)].map((match) => match[1]);
    for (const footnote of footnotes) {
      if (!sourceIds.has(footnote)) {
        issues.push({ file: `conceitos/${entry.name}`, message: `Footnote sem source.id correspondente: ${footnote}`, severity: "warning" });
      }
    }
    if (!/# Lacunas/i.test(markdown)) {
      issues.push({ file: `conceitos/${entry.name}`, message: "Página sem seção Lacunas.", severity: "warning" });
    }
  }

  for (const [id, count] of inbound) {
    // Órfã é erro (não warning): página sem inbound some da navegação/busca estruturada.
    if (count === 0 && id !== "index") {
      issues.push({ file: `conceitos/${id}.md`, message: "Página órfã: nenhuma página conceitual aponta para ela." });
    }
  }

  // IDs de frontmatter e títulos devem ser únicos (chaves estáveis de citação/recuperação).
  const frontmatterIds = new Map<string, string[]>();
  const titles = new Map<string, string[]>();
  for (const entry of conceptFiles) {
    const markdownDup = await fs.readFile(path.join(conceptsDir, entry.name), "utf8");
    const parsedDup = parseFrontmatter(markdownDup);
    const fid = typeof parsedDup.frontmatter.id === "string" ? parsedDup.frontmatter.id : undefined;
    if (fid) frontmatterIds.set(fid, [...(frontmatterIds.get(fid) ?? []), entry.name]);
    const titleDup = typeof parsedDup.frontmatter.title === "string" ? parsedDup.frontmatter.title.trim().toLowerCase() : undefined;
    if (titleDup) titles.set(titleDup, [...(titles.get(titleDup) ?? []), entry.name]);
  }
  for (const [fid, files] of frontmatterIds) {
    if (files.length > 1) {
      issues.push({ file: "conceitos/", message: `id de frontmatter duplicado "${fid}": ${files.join(", ")}` });
    }
  }
  for (const [titleDup, files] of titles) {
    if (files.length > 1) {
      issues.push({ file: "conceitos/", message: `titulo duplicado "${titleDup}": ${files.join(", ")}` });
    }
  }
  const indexPath = path.join(root, "index.md");
  let indexMarkdown = "";
  try {
    indexMarkdown = await fs.readFile(indexPath, "utf8");
  } catch {
    issues.push({ file: "index.md", message: "index.md ausente." });
  }
  for (const id of ids) {
    if (!indexMarkdown.includes(`/page/${id}`) && !indexMarkdown.includes(`conceitos/${id}.md`) && !indexMarkdown.includes(`${id}.md`)) {
      indexedIds.add(id);
    }
  }
  for (const id of indexedIds) {
    issues.push({ file: "index.md", message: `Página ausente no índice: conceitos/${id}.md` });
  }

  return issues;
}

if (process.argv[1]?.endsWith("lint.js") || process.argv[1]?.endsWith("lint.ts")) {
  lintWiki().then((issues) => {
    if (issues.length === 0) {
      console.log("Lint OK: nenhuma inconsistência encontrada.");
    } else {
      console.error(`Lint encontrou ${issues.length} inconsistência(s):`);
      for (const issue of issues) console.error(`- ${issue.file}: ${issue.message}`);
      process.exitCode = issues.some((issue) => issue.severity !== "warning") ? 1 : 0;
    }
  }).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
