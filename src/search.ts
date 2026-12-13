import { readPages, stripMarkdown, type WikiPage } from "./wiki.js";

export type SearchResult = {
  page: WikiPage;
  score: number;
  excerpts: string[];
};

// Sinônimos PT→EN dos termos técnicos (normalizados, sem acento): muitas tags/títulos
// misturam os dois idiomas; expandir a consulta melhora o ranking sem mudar o índice.
const SYNONYMS: Record<string, string[]> = {
  bloqueio: ["locking", "lock"],
  otimista: ["optimistic"],
  pessimista: ["pessimistic"],
  armazenamento: ["storage"],
  objeto: ["object"],
  objetos: ["object", "storage"],
  nuvem: ["cloud"],
  desempenho: ["performance"],
  latencia: ["latency"],
  indice: ["index"],
  indices: ["index", "indexes"],
  transacao: ["transaction"],
  transacoes: ["transaction", "transactions"],
  replicacao: ["replication"],
  particionamento: ["partitioning", "sharding"],
  distribuido: ["distributed"],
  distribuidos: ["distributed"],
  relacional: ["relational"],
  seguranca: ["security"],
  concorrencia: ["concurrency"],
};

function terms(question: string): string[] {
  const base = question.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length >= 2);
  const expanded = [...base];
  for (const term of base) {
    for (const synonym of SYNONYMS[term] ?? []) expanded.push(synonym);
  }
  return [...new Set(expanded)];
}

export async function searchWiki(question: string, limit = 4): Promise<SearchResult[]> {
  const normalizedTerms = terms(question);
  const pages = await readPages();
  const results = pages.map((page) => {
    const title = (page.frontmatter.title ?? page.id).toLowerCase();
    const tags = (page.frontmatter.tags ?? []).join(" ").toLowerCase();
    const text = stripMarkdown(page.body).toLowerCase();
    let score = 0;
    for (const term of normalizedTerms) {
      if (title.includes(term)) score += 6;
      if (tags.includes(term)) score += 4;
      if (text.includes(term)) score += 2;
    }
    const excerpts = stripMarkdown(page.body).split(/(?<=[.!?])\s+/)
      .filter((sentence) => normalizedTerms.some((term) => sentence.toLowerCase().includes(term)))
      .slice(0, 3);
    return { page, score, excerpts };
  });

  return results
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
