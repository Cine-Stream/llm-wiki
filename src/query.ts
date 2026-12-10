import { searchWiki, type SearchResult } from "./search.js";
import { askLlm } from "./llm-provider.js";
import { titleForPage } from "./wiki.js";

export type WikiAnswer = {
  question: string;
  provider: "local" | "openai-compatible";
  answer: string;
  facts: string[];
  gaps: string[];
  sources: Array<{ title: string; resource: string }>;
  pages: Array<{ id: string; title: string }>;
  results: SearchResult[];
};

export async function queryWiki(question: string): Promise<WikiAnswer> {
  const results = await searchWiki(question);
  const facts: string[] = [];
  const gaps: string[] = [];
  const sources = new Map<string, string>();

  for (const result of results) {
    for (const excerpt of result.excerpts) facts.push(excerpt);
    for (const source of result.page.frontmatter.sources ?? []) {
      if (source.resource) sources.set(source.resource, source.title ?? source.resource);
    }
    const lacunas = result.page.body.match(/# Lacunas[\r\n]+([\s\S]*?)(?=\n# |\n---|\n*$)/i)?.[1]?.trim();
    if (lacunas) gaps.push(`${titleForPage(result.page)}: ${lacunas.replace(/[#*_]/g, "").replace(/\s+/g, " ").slice(0, 280)}`);
  }

  const context = results.map((result) => [
    `Página: ${titleForPage(result.page)} (/page/${result.page.id})`,
    result.excerpts.join("\n") || "Nenhum trecho específico recuperado.",
    `Fontes: ${(result.page.frontmatter.sources ?? []).map((source) => `${source.title ?? source.resource ?? ""} (${source.resource ?? ""})`).join("; ")}`,
  ].join("\n")).join("\n\n");

  const system = [
    "Você é um assistente da Wiki do CineStream.",
    "Responda apenas com base no contexto fornecido.",
    "Diferencie fatos registrados no relatório, explicação técnica complementar e lacunas.",
    "Não invente implementações, tecnologias, resultados ou detalhes ausentes.",
    "Sempre indique as páginas e fontes usadas.",
  ].join(" ");

  const llm = await askLlm([
    { role: "system", content: system },
    { role: "user", content: `Pergunta: ${question}\n\nContexto da Wiki:\n${context || "Nenhuma página relacionada encontrada."}` },
  ]);

  let answer = llm.answer;
  if (!answer) {
    if (!results.length) {
      answer = "Não encontrei uma página da Wiki relacionada à pergunta. Isso pode indicar uma lacuna no conhecimento documentado.";
    } else {
      answer = results.map((result) =>
        `**${titleForPage(result.page)}**\n${result.excerpts.length ? result.excerpts.join("\n\n") : result.page.frontmatter.description ?? "Página encontrada sem trecho específico."}`
      ).join("\n\n");
    }
  }

  return {
    question,
    provider: llm.provider,
    answer,
    facts: [...new Set(facts)].slice(0, 12),
    gaps: [...new Set(gaps)].slice(0, 8),
    sources: [...sources].map(([resource, title]) => ({ title, resource })),
    pages: results.map((result) => ({ id: result.page.id, title: titleForPage(result.page) })),
    results,
  };
}
