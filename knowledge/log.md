# Histórico de alterações

## 2026-12-09

- Criação inicial da Wiki OKF do CineStream.
- Preservação do PDF do relatório em `raw/relatorios/relatorio-cinestream.pdf`.
- Criação das páginas para os seis blocos documentados no relatório.
- Revisão humana pendente para conferir detalhes das páginas após a primeira ingestão.

## [2026-12-10T01:18:53.039Z] ingest | Relatório de Laboratório Prático — Projeto CineStream.pdf

- Fonte preservada: `knowledge/raw/relatorios/relatorio-cinestream.pdf`
- SHA-256: `625476bb1d044baf01ac0753c50f38ac1a5e2ae1586f3b8c776077719f1792ea`
- Páginas afetadas sugeridas: Armazenamento de Objetos compatível com S3, Concorrência, Baixa Latência e Alta Disponibilidade, Modelagem Orientada a Documentos, Cache-Aside
- Status: draft pendente de revisão humana

## [2026-12-10T01:19:51.754Z] review | relatorio-cinestream.pdf

- Status: aprovação registrada
- Nenhuma alteração automática de conceito foi aplicada pelo fluxo automático.

## [2026-12-10T01:21:32.858Z] review | relatorio-cinestream.pdf

- Status: aprovação registrada
- Nenhuma alteração automática de conceito foi aplicada pelo fluxo automático.

## [2026-12-10T01:26:00.594Z] review | relatorio-cinestream.pdf

- Status: aprovação registrada
- Nenhuma alteração automática de conceito foi aplicada pelo fluxo automático.

## Complementação de evidências dos laboratórios

- Revisados os repositórios de banco de dados (`Cine-Stream/banco-de-dados`, commit `da992a5bdf5ae83b3adecc973025ef371e5f4fd6`), MongoDB (`Cine-Stream/mongo-db`, commit `4f85cb2c98f0ae3860901db7306f13b066109a47`) e API (`Cine-Stream/api`, commit `b5a3a833bebe5049617a12ada77e09dce08dac73`).
- Complementadas as páginas de RLS, modelagem MongoDB, cache, armazenamento S3 e locking otimista com referências a arquivos específicos e afirmações delimitadas pelo código/documentação consultados.
- Revisados visualmente os 15 slides da apresentação de escalabilidade, disponibilizada como imagens no PDF; os principais tópicos e trade-offs foram registrados sem alegar implantação no CineStream.
- Atualizado `knowledge/index.md` para refletir o aprofundamento das seis páginas.
- Mantidas intactas as fontes originais em `knowledge/raw/`; documentos de exemplo do MongoDB não foram reproduzidos.
- Limitação: a apresentação não contém camada textual extraível. Outra divergência documental: alguns READMEs dos repositórios usam o nome “StreamFlix”, enquanto o relatório e a API usam “CineStream”; a nomenclatura não foi normalizada silenciosamente.
- Esta entrada complementa o histórico de ingestão e aprovação já existente; não remove nem reescreve entradas anteriores.

## Documentação técnica dos laboratórios (auditoria completa)

- Auditados integralmente os repositórios da pasta pai (`api`, `cinestream-db`, `Cinestream-MongoDB`, `CineStreamBD-II`, `MATERIAIS-LABORATORIOS`) e sua cópia em `knowledge/raw/MATERIAIS-LABORATORIOS/` (158/158 arquivos idênticos por SHA-256, excluindo `target/`); nenhum repositório de origem foi alterado e nenhum valor de segredo foi lido ou reproduzido.
- Criadas 11 páginas em `knowledge/conceitos/`: `00_INVENTARIO_GERAL.md`, `LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md` a `LAB-006-CONCORRENCIA.md` (seções 1–15, diagramas Mermaid, distinção implementado/documentado/estudado), `TRANSVERSAL-ARQUITETURA-CINESTREAM.md`, `GLOSSARIO_TECNICO.md`, `GUIA_DE_INGESTAO.md` e `RELATORIO_DE_AUDITORIA_DOCUMENTAL.md`.
- As 6 páginas de conceito preexistentes foram preservadas integralmente e apenas acrescidas de um link para o documento principal do seu laboratório (diff: apenas adições).
- Divergências relatório × código registradas sem normalização silenciosa: RLS 3×16 tabelas; locking em "planos" × só `Fatura`; Neon fixo × provedor S3-agnóstico; "StreamFlix" × "CineStream"; evidências de 22 × suíte atual de 34 testes.
- Atualizado `src/test/wiki.test.ts` ("exactly six concepts" → conjunto atual de 17 páginas com fontes e `type`).
- Validação executada após `npm install`: `npm run lint` → **Lint OK** (exit 0); `npm test` → **6/6 testes passam** (exit 0).
- Pendências registradas na auditoria: `.env` real presente também na cópia em `raw/` (recomenda-se mover para fora de `raw/`); cópia agregada `knowledge/raw/MATERIAIS-LABORATORIOS/` segue não rastreada no Git; estado das instâncias externas não verificado.

## Reestruturação por domínios de conhecimento (somente fontes .md, 5 partes commitadas)

- Corpus: 60 arquivos `.md` na pasta pai → 34 únicos por SHA-256 (13 de repositórios ×3 cópias idênticas + 21 da wiki). Nenhum código-fonte foi lido nesta etapa; detalhes de implementação de projeto foram ignorados.
- Parte 1 (`KB-INVENTARIO-MD`, `KB-TAXONOMIA-MAPA`): inventário deduplicado, redundâncias, lacunas/imprecisões das fontes e taxonomia DB-001…DB-014 — commit `fec0773`.
- Parte 2 (DB-001 fundamentos/modelagem, DB-002 relacional/PostgreSQL/SQL, DB-003 índices/transações/ACID, DB-005 NoSQL, DB-006 embedding/referencing/validação) — commit `d108cb0`.
- Parte 3 (DB-007 escalabilidade, DB-008 cache/performance, DB-013 distribuídos/CAP) — commit `e2e020b`.
- Parte 4 (DB-009 cloud, DB-010 segurança/RBAC/RLS, DB-011 object storage/S3, DB-012 concorrência/locking) — commits `5b422aa` + fix `1038437` (aspas em título YAML iniciado por `@`).
- Parte 5: DB-014 persistência poliglota/decisão, `KB-GLOSSARIO-CONSOLIDADO`, `FINAL_KNOWLEDGE_AUDIT`; `src/test/wiki.test.ts` atualizado para 34 páginas.
- Cada página de domínio separa **[Extraído] / [Complementar] / [Interpretação]**; imprecisões das fontes (ex.: cache "ACID/CAP", Mongo "sem esquema/sem joins", CAP simplificado) corrigidas com registro, nunca atribuídas às fontes.
- Validação final: `npm run lint` → Lint OK (exit 0); `npm test` → 6/6 (exit 0). Páginas LAB/conceitos anteriores preservadas como histórico; definições canônicas vivem nas páginas de domínio.

## Limpeza: remoção dos conceitos/glossário redundantes

- Removidas 7 páginas substituídas pelas páginas de domínio: `seguranca-rls.md`, `modelagem-mongodb.md`, `escalabilidade.md`, `cache-aside.md`, `object-storage-s3.md`, `concorrencia-optimistic-locking.md`, `GLOSSARIO_TECNICO.md` (conteúdo recuperável no Git, commits `02dc296`/`522156c`).
- Links internos e `sources[].resource` que apontavam para elas foram religados às páginas DB correspondentes (DB-005/007/008/010/011/012, KB-GLOSSARIO); `knowledge/index.md` atualizado (seção Assuntos removida, com nota explicativa); teste atualizado para 27 páginas e id `DB-008-CACHE-PERFORMANCE`.
- Mantidos: LAB-001…006, inventário, transversal, guia de ingestão e auditorias.
- Validação: `npm run lint` → Lint OK (exit 0); `npm test` → 6/6 (exit 0); consulta CLI funcional.

## Higiene e ajustes pós-reestruturação (3 commits)

- `64af99b`: `knowledge/raw/` podado de 283 para **38 arquivos** — exatamente os referenciados em `sources[]` (removidos 245: `target/`, `.idea/`, `.git` embutido, `.env` real duplicado, Java não citado). Os 38 restantes foram versionados (o `raw/` era untracked; clone limpo agora resolve todas as fontes locais). `.gitignore` ganhou `target/` e `.obsidian/`; teste de contagem virou mínimo (`>= 27`).
- `8ed7102`: referências textuais às 7 páginas removidas substituídas pelas páginas DB equivalentes (incl. mapa de chunks do guia); banners de substituído em `00_INVENTARIO_GERAL`, `RELATORIO_DE_AUDITORIA_DOCUMENTAL` e `TRANSVERSAL`; ordem DB-009…DB-014 corrigida no índice.
- Commit de busca: sinônimos PT→EN em `src/search.ts` (ex.: `bloqueio otimista` → `locking/optimistic`). Consultas-teste (locking, S3, sharding, cache/TTL) passaram a rankear a página de domínio em 1º; novo teste trava esse comportamento.
- Validação: `npm run lint` → Lint OK; `npm test` → 7/7.

## Pendências executadas + push

- Lint endurecido (`682bd05`): página órfã virou erro; `id` de frontmatter e título duplicados são detectados.
- Frontmatter padronizado (`a6b7c1d`): `domain/level/source_type` nas 10 páginas LAB/legadas que não tinham.
- LABs enxutos (`fa6bdfd`): a fundamentação teórica duplicada (§3) virou link para a página de domínio correspondente; evidências/divergências específicas permanecem.
- Exercícios (`<este commit>`): seção "Exercícios e perguntas de revisão" (3/Página) nas 13 páginas DB-001…DB-014.
- OCR dos slides executado em rodada seguinte (pdfjs-dist + tesseract.js em pasta temporária): imagens embutidas extraídas (15/15), transcrição bruta em `raw/MATERIAIS-LABORATORIOS/slides/ocr-slides.txt` e mapa slide a slide incorporado à seção "Transcrição dos slides do seminário (OCR)" de DB-007; LAB-003 atualizado. Qualidade média em diagramas.
- Validação: lint OK; testes 7/7. Push para `origin/main` executado ao final desta rodada.
