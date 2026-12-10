import { promises as fs } from "node:fs";
import path from "node:path";
import YAML from "yaml";

export type OkfFrontmatter = {
  type?: string;
  title?: string;
  description?: string;
  tags?: string[];
  sources?: Array<{ id?: string; resource?: string; title?: string }>;
  [key: string]: unknown;
};

export type WikiPage = {
  id: string;
  filePath: string;
  frontmatter: OkfFrontmatter;
  body: string;
};

export function parseFrontmatter(markdown: string): { frontmatter: OkfFrontmatter; body: string } {
  const normalized = markdown.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { frontmatter: {}, body: markdown };
  }
  const end = normalized.indexOf("\n---\n", 4);
  if (end === -1) {
    return { frontmatter: {}, body: markdown };
  }
  const yamlText = normalized.slice(4, end);
  const body = normalized.slice(end + 5);
  try {
    const value = YAML.parse(yamlText);
    return { frontmatter: value && typeof value === "object" ? value : {}, body };
  } catch {
    return { frontmatter: {}, body };
  }
}

export function knowledgeRoot(): string {
  return path.resolve(process.cwd(), "knowledge");
}

export async function readPages(): Promise<WikiPage[]> {
  const root = knowledgeRoot();
  const conceptsDir = path.join(root, "conceitos");
  const entries = await fs.readdir(conceptsDir, { withFileTypes: true });
  const pages: WikiPage[] = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const filePath = path.join(conceptsDir, entry.name);
    const markdown = await fs.readFile(filePath, "utf8");
    const parsed = parseFrontmatter(markdown);
    pages.push({
      id: path.basename(entry.name, ".md"),
      filePath,
      frontmatter: parsed.frontmatter,
      body: parsed.body,
    });
  }
  return pages.sort((a, b) => (a.frontmatter.title ?? a.id).localeCompare(b.frontmatter.title ?? b.id));
}

export function titleForPage(page: WikiPage): string {
  return page.frontmatter.title ?? page.id;
}

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/[#>*_`~|[\]{}()-]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([.!?])/g, "$1")
    .trim();
}
