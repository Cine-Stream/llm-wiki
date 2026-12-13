---
id: KB-INV-001
title: "Inventário de Fontes Markdown — Base de Conhecimento"
domain: Knowledge Base
category: Ingestão
type: inventory
level: intermediate
tags:
  - inventario
  - markdown
  - fontes
keywords:
  - deduplicação
  - sha-256
  - corpus
related_concepts:
  - KB-TAX-001
source_type:
  - original-markdown
language: pt-BR
status: documented
sources:
  - id: kb-inventario-geral
    resource: conceitos/00_INVENTARIO_GERAL.md
    title: Inventário geral anterior (repositórios e duplicações)
  - id: kb-auditoria-anterior
    resource: conceitos/RELATORIO_DE_AUDITORIA_DOCUMENTAL.md
    title: Auditoria documental anterior
---

# Inventário de Fontes Markdown

## Metadados

- ID: KB-INV-001
- Categoria: Ingestão / Taxonomia
- Palavras-chave: inventário, corpus Markdown, deduplicação, SHA-256
- Conceitos relacionados: KB-TAX-001 (Taxonomia e Mapa)
- Fontes originais: arquivos `.md` da pasta de trabalho (ver §2)

## 1. Introdução

Esta reestruturação parte **somente de arquivos Markdown**. Código-fonte, SQL, JSON de dados e configurações foram excluídos do escopo: deles se extrai apenas aquilo que os próprios `.md` afirmam como conhecimento (definições, mecanismos, comparações), ignorando implementações específicas de projetos (endpoints, classes, configurações).

## 2. Corpus encontrado

Varredura recursiva da pasta pai (excluindo `node_modules/`, `.git/`, `target/`, `dist/`, `.obsidian/`): **60 arquivos `.md`**, reduzidos a **34 conteúdos únicos** por SHA-256.

| Grupo | Arquivos únicos | Cópias | Conteúdo |
|---|---|---|---|
| `api/` | 3 | ×3 | `README.md`, `AGENTS.md`, `docs/laboratorios/README.md` |
| `cinestream-db/` (banco inicial) | 1 | ×3 | `README.md` (modelo relacional, minimundo) |
| `Cinestream-MongoDB/` | 1 | ×3 | `README.md` (modelagem documental — o `.md` conceitualmente mais rico do corpus) |
| `CineStreamBD-II/` (Supabase) | 8 | ×3 | `README.md` + 7 docs em `src/docs/politicas/` |
| Wiki (`wiki-llm/`) | 21 | ×1 | `AGENTS.md`, `README.md`, `knowledge/index.md`, `knowledge/log.md`, 17 páginas em `knowledge/conceitos/` |
| **Total** | **34 únicos** | **60 arquivos** | As 3 cópias de cada `.md` de repositório são: repo de origem, agregador `MATERIAIS-LABORATORIOS/` e cópia em `knowledge/raw/` — byte a byte idênticas |

## 3. O que cada grupo contribui como conhecimento

### 3.1 Repositórios (13 `.md` únicos) — conhecimento extraído

- **Modelagem documental** (`Cinestream-MongoDB/README.md`): critério explícito embutir × referenciar ("pequeno, dependente e sempre lido em conjunto" × "reaproveitado por vários ou cresce sem limite"), `$jsonSchema` como "contrato", Extended JSON, enum para domínio pequeno/fixo, cópia mínima (id+nome) para evitar joins.
- **RLS** (`CineStreamBD-II/README.md` + `politicas/*.md`): matriz de 3 papéis (admin por claim JWT, autenticado pelo dono da linha, anônimo só catálogo), negação tácita sem policy, escrita de dados sensíveis restrita a admin.
- **Lost update e bloqueio otimista** (`api/README.md`, `api/docs/laboratorios/README.md`): única definição formal do corpus — duas leituras, duas escritas, a segunda sobrescreve em silêncio; mecanismo `UPDATE ... WHERE versao = ?` → 0 linhas → conflito.
- **Object storage** (idem): binários fora do banco, referência/URL no banco, chave determinística sobrescreve sem resíduo × chave aleatória; headers `nosniff`/CSP ao servir conteúdo.
- **Modelo relacional** (`cinestream-db/README.md`, `CineStreamBD-II/README.md`): minimundo, N:N por tabela associativa, histórico temporal de assinatura; normalização, PK/FK/CHECK apenas **citados**, nunca definidos.
- **Cache** (`api/docs/laboratorios/README.md`): cache-aside com invalidação total nas escritas e TTL; reconhece que o `clear` pode ser assíncrono (janela de leitura antiga) sem nomear o problema.

### 3.2 Wiki (21 `.md`) — conhecimento extraído

- `DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md` é a página teórica mais rica: progressão incremental (índices → pooling → cache → réplicas → filas → sharding), estratégias de chave de sharding, hot shard/salting, persistência poliglota, CAP×ACID/BASE.
- `DB-008-CACHE-PERFORMANCE.md`, `DB-011-ARMAZENAMENTO-OBJETOS-S3.md`, `DB-010-SEGURANCA-RLS-RBAC.md`, `DB-005-NOSQL-MODELO-DOCUMENTAL.md`, `DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md`: núcleos conceituais corretos, porém finos e entremeados de implementação.
- `TRANSVERSAL-ARQUITETURA-CINESTREAM.md`: comparações úteis (bytes opacos × metadado; ausência de transação conjunta banco+bucket; segurança em camadas).
- `LAB-001…006`: fundamentação teórica por lab reutilizável (RLS grant×policy; embedding×referencing; cache-aside/TTL; objeto×relacional; otimista×pessimista).
- Inventário/auditoria/guia anteriores: rastreabilidade e regras de ingestão.

## 4. Redundâncias identificadas

1. **Triplicação física**: ×3 cópias de cada `.md` de repositório (ver §2) — eliminadas por deduplicação de leitura.
2. **Definições repetidas** em página-conceito + glossário + transversal (cache-aside, RLS, embedding, optimistic locking, object storage): teoria concentrada numa fonte, eco nas demais. Nas páginas de domínio desta KB, cada conceito terá **uma** definição-mãe.
3. **Minimundo repetido** nos três READMEs de modelagem (CineStream × StreamFlix) — tratado como exemplo único em "modelagem de dados", sem repetir o domínio inteiro.
4. **Domínios pequenos/fixos** (qualidade, status, classificação) aparecem como tabela, CHECK e enum em três arquivos — um único tratamento comparativo.

## 5. Lacunas e imprecisões das fontes (extraído × complementar)

**Lacunas conceituais** (só nomeados, não definidos): ACID, CAP (1 ocorrência), normalização, PK/FK/CHECK, índices (exceto write amplification), transações/isolamento, BaaS/cloud, `USING`×`WITH CHECK`, JWT, TTL como mecanismo, pessimistic locking, réplicas/sharding em profundidade, URLs assinadas, multipart.

**Imprecisões registradas** (tratadas nas páginas de domínio como *complementar/corretivo*, nunca atribuídas às fontes):

- "Cache com invalidação total na mesma linha de evidências (ACID/CAP)" — evicção de cache não é ACID nem trade-off CAP; o `clear` assíncrono admite leitura stale (consistência eventual não declarada).
- "MongoDB sem esquema" × `$jsonSchema` como contrato no mesmo arquivo — formulação correta: *schema-flexible*, validável.
- "Sem joins nativos" — simplificação (`$lookup` existe; o ponto válido é a ausência de JOIN declarativo com integridade do SGBD).
- Identidade de autorização por e-mail mutável — frágil; o identificador estável do sujeito é preferível.
- CAP simplificado no glossário ("escolhe consistência ou disponibilidade") omite que a partição é premissa, não opção.
- ACID × BASE como polos excludentes — sistemas reais misturam garantias por operação.

## 6. Escopo negativo (o que foi ignorado, por regra)

Código Java/SQL/JSON, endpoints, classes, DTOs, configurações de aplicação, estrutura interna de projetos, medições de projeto e histórico de desenvolvimento — nada disso alimenta as páginas de domínio; exemplos de código só quando ilustram um mecanismo (ex.: `UPDATE ... WHERE versao=?`, padrão `USING`/`WITH CHECK`).

# Lacunas

Os slides do LAB-003 não são `.md` e ficaram fora desta reestruturação (o conhecimento deles vem via `DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md`/`LAB-003`, já em Markdown). Nenhum `.md` de aula/seminário além dos READMEs foi encontrado no corpus.

# Relações

- [Taxonomia e Mapa de Conhecimento](./KB-TAXONOMIA-MAPA.md)
- [Inventário Geral](./00_INVENTARIO_GERAL.md)

[^kb-inventario-geral]: Inventário anterior de repositórios, duplicações físicas e matriz de rastreabilidade.
[^kb-auditoria-anterior]: Auditoria anterior com contagens por repositório e divergências.
