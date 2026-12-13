# Wiki do CineStream

Esta Wiki reúne o conhecimento derivado dos laboratórios de Banco de Dados II do projeto CineStream. Os arquivos originais são preservados na pasta `raw/`; o conteúdo desta base é Markdown legível independentemente da interface web. As páginas foram complementadas com evidências dos repositórios dos laboratórios e da apresentação de escalabilidade; fontes externas estão vinculadas a commits ou recursos identificáveis.

## Assuntos

- [Segurança RLS](conceitos/seguranca-rls.md) — matriz de policies PostgreSQL/Supabase e tabelas protegidas.
- [Modelagem MongoDB](conceitos/modelagem-mongodb.md) — decisões de embedding/referencing e validação `$jsonSchema`.
- [Escalabilidade](conceitos/escalabilidade.md) — conteúdo do seminário e trade-offs de escala distribuída.
- [Cache-Aside](conceitos/cache-aside.md) — mecanismo, invalidação e configurações encontrados na API Spring Boot.
- [Object Storage S3](conceitos/object-storage-s3.md) — rotas, avatar, configuração compatível com S3 e limites.
- [Concorrência e locking otimista](conceitos/concorrencia-optimistic-locking.md) — `@Version` em Fatura e resposta HTTP 409.

## Documentação técnica dos laboratórios

- [00 Inventário Geral](conceitos/00_INVENTARIO_GERAL.md) — fontes, matriz de rastreabilidade, duplicações e divergências.
- [LAB-001 — Provisionamento, Segurança em Nuvem e RLS](conceitos/LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md) — 35 policies, grants e identidade por JWT no Supabase.
- [LAB-002 — Modelagem Orientada a Documentos](conceitos/LAB-002-MODELAGEM-MONGODB.md) — embedding × referencing e validators `$jsonSchema`.
- [LAB-003 — Escalabilidade](conceitos/LAB-003-ESCALABILIDADE.md) — seminário teórico (sharding, réplicas, CAP), sem implementação.
- [LAB-004 — Caching e Otimização de Leitura](conceitos/LAB-004-CACHING.md) — Cache-Aside com Spring Cache/Redis e testes de integração.
- [LAB-005 — Object Storage](conceitos/LAB-005-OBJECT-STORAGE.md) — rotas S3 genéricas, avatar, evidências e Postman.
- [LAB-006 — Concorrência e Baixa Latência](conceitos/LAB-006-CONCORRENCIA.md) — `@Version` em Fatura × lost update em Obra.
- [Transversal — Arquitetura do CineStream](conceitos/TRANSVERSAL-ARQUITETURA-CINESTREAM.md) — como banco, MongoDB, cache, S3 e locking se conectam.
- [Glossário Técnico](conceitos/GLOSSARIO_TECNICO.md) — termos usados nos laboratórios.
- [Guia de Ingestão (RAG/LLM)](conceitos/GUIA_DE_INGESTAO.md) — metadados, mapa de chunks e regras de confiança.
- [Relatório de Auditoria Documental](conceitos/RELATORIO_DE_AUDITORIA_DOCUMENTAL.md) — cobertura, problemas e pendências.

## Base de conhecimento por domínio (reestruturação)

- [Inventário de Fontes Markdown](conceitos/KB-INVENTARIO-MD.md) — corpus `.md` deduplicado (60 → 34), redundâncias e lacunas.
- [Taxonomia e Mapa de Conhecimento](conceitos/KB-TAXONOMIA-MAPA.md) — domínios DB-001…DB-014, pré-requisitos e temas transversais.
- [DB-001 Fundamentos, Modelagem e Integridade](conceitos/DB-001-FUNDAMENTOS-MODELAGEM-INTEGRIDADE.md) — SGBD, três níveis, PK/FK/CHECK, normalização.
- [DB-002 Relacional, PostgreSQL e SQL](conceitos/DB-002-RELACIONAL-POSTGRESQL-SQL.md) — DDL/DML/DCL/TCL, joins, views, planner, EXPLAIN.
- [DB-003 Índices, Transações, ACID e Isolamento](conceitos/DB-003-INDICES-TRANSACOES-ACID.md) — B-tree/write amplification, MVCC/WAL, níveis de isolamento.
- [DB-005 NoSQL e Modelo Documental](conceitos/DB-005-NOSQL-MODELO-DOCUMENTAL.md) — coleções, documentos, agregado, relacional × documental.
- [DB-006 Embedding, Referencing e Validação](conceitos/DB-006-EMBEDDING-REFERENCING-VALIDACAO.md) — critério de embutir, referência estendida, `$jsonSchema`.
- [DB-007 Escalabilidade, Replicação e Sharding](conceitos/DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md) — progressão incremental, réplicas, consistent hashing, hot shard.
- [DB-008 Cache e Performance](conceitos/DB-008-CACHE-PERFORMANCE.md) — aside/through/behind, hit/miss, TTL, stampede, invalidação.
- [DB-013 Sistemas Distribuídos e CAP](conceitos/DB-013-SISTEMAS-DISTRIBUIDOS-CAP.md) — partição como premissa, PACELC, quorum/consenso, consistência eventual.
- [DB-009 Cloud e Serviços Gerenciados](conceitos/DB-009-CLOUD-SERVICOS-GERENCIADOS.md) — IaaS/PaaS/SaaS/BaaS, região/Zona, elasticidade, responsabilidade compartilhada.
- [DB-010 Segurança, RBAC e RLS](conceitos/DB-010-SEGURANCA-RLS-RBAC.md) — autenticação×autorização, grants×policies, USING/WITH CHECK, menor privilégio.
- [DB-011 Armazenamento de Objetos e S3](conceitos/DB-011-ARMAZENAMENTO-OBJETOS-S3.md) — bloco/arquivo/objeto, bucket/chave, protocolo S3, URLs assinadas.
- [DB-012 Concorrência e Locking](conceitos/DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md) — lost update, otimista×pessimista, CAS, retry idempotente.
- [DB-014 Persistência Poliglota e Decisão entre Modelos](conceitos/DB-014-PERSISTENCIA-POLIGLOTA-DECISAO.md) — matriz relacional×documental×objetos, consistência sob cópias, dual-write.
- [Glossário Consolidado](conceitos/KB-GLOSSARIO-CONSOLIDADO.md) — ~45 termos PT/EN com página-mãe de referência.
- [Auditoria Final da Base](conceitos/FINAL_KNOWLEDGE_AUDIT.md) — cobertura (60→34 `.md`), consolidações, pendências.

## Navegação

Use a busca da aplicação ou consulte os arquivos Markdown diretamente. Toda página conceitual deve indicar suas fontes e registrar lacunas conhecidas.

As páginas distinguem os resultados descritos no relatório, o comportamento verificado nos repositórios e os tópicos apresentados no seminário. A revisão de fontes não significa que scripts ou serviços externos foram executados.

## Operações da Wiki

- Consultar em linguagem natural pela página `/consultar`.
- Importar novas fontes pela página `/ingest`.
- Revisar drafts em `/revisao`.
- Executar integridade estrutural e semântica em `/lint`.
