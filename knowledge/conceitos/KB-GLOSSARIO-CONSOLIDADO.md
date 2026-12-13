---
id: KB-GLOSS-001
title: "Glossário Consolidado da Base de Conhecimento"
domain: Knowledge Base
category: Glossary
type: glossary
level: intermediate
tags:
  - glossario
  - terminologia
keywords:
  - definições
  - siglas
related_concepts:
  - DB-001
  - DB-014
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: kbgloss-inventario
    resource: conceitos/KB-INVENTARIO-MD.md
    title: Termos e imprecisões extraídos das fontes
  - id: kbgloss-glossario-antigo
    resource: conceitos/KB-GLOSSARIO-CONSOLIDADO.md
    title: Glossário anterior ancorado no projeto (substituído nas definições)
---

# Glossário Consolidado

## Metadados

- ID: KB-GLOSS-001 | Categoria: 12 — Glossário
- Palavras-chave: definições, siglas, PT/EN
- Conceitos relacionados: DB-001…DB-014 (cada termo aponta sua página-mãe)
- Nota: consolida e **corrige** o glossário anterior (ancorado em implementação); definições abaixo são neutras quanto a projeto. **[Complementar]** onde marcado.

## Termos

### A–C

- **ACID** (Atomicidade, Consistência, Isolamento, Durabilidade) [EN: ACID] — as quatro garantias clássicas de transações num SGBD; ver DB-003. *"Consistência" aqui é validade das restrições, não replicação igual.*
- **Agregado** [EN: aggregate] — fronteira de consistência do modelo documental: o que muda junto, vive junto (DB-005/006).
- **Atomicidade** — tudo-ou-nada de uma transação (DB-003).
- **BaaS/DBaaS** — banco/backend como serviço gerenciado (DB-009). **[Extraído]** só o nome, nas fontes.
- **BASE** — acrônimo programático ("Basically Available, Soft state, Eventually consistent"); **não** é modelo formal simétrico ao ACID (DB-013). **[Complementar]**
- **Bucket** — contêiner plano de objetos no object storage (DB-011).
- **Cache-Aside / Read-Through / Write-Through / Write-Behind** — estratégias de cache: quem busca e quando escreve (DB-008).
- **CAP (teorema de Brewer)** — *durante partição*, consistência × disponibilidade (DB-013). Fora da partição, mais PACELC.
- **CAS (compare-and-swap)** — escrita condicional à versão lida; generalização do locking otimista (DB-012).
- **Chave (object key)** — identificador textual do objeto no bucket (DB-011).

### D–I

- **Deadlock** — ciclo de espera entre transações; SGBD aborta uma vítima (DB-003/012).
- **Default-deny** — sem permissão explícita, nega (DB-010). **[Extraído]** como comportamento (ausência de policy).
- **Desnormalização** — duplicar pré-computando p/ leitura;≠ colocar enum (DB-001/006).
- **Documento / Coleção** — registro auto-contido / conjunto deles no MongoDB (DB-005).
- **Dual-write** — escrever em dois sistemas sem transação conjunta (DB-011/014).
- **Embedding** — documento filho dentro do pai (DB-006).
- **ENUM de domínio** — conjunto fechado de valores (tabela, CHECK ou campo); as três formas no mesmo conceito (DB-001).
- **Eventual consistency** — convergência de réplicas sem prazo garantido (DB-013).
- **Failover** — promoção de réplica a primário após falha (DB-007/013). **[Complementar]**
- **FK/PK/UNIQUE/CHECK** — chave estrangeira / primária / unicidade / restrição por linha (DB-001).
- **Grant** — privilégio de comando concedido a papel (schema, tabela, sequência...) (DB-010).
- **Hot shard** — shard com carga desproporcional; mitigação por salting ao custo de scatter (DB-007).

### J–P

- **JOIN** — combinação de relações por condição; `$lookup` é o parente limitado no Mongo (DB-002/005).
- **JWT (JSON Web Token)** — token assinado com claims; identidade `sub` estável > e-mail mutável (DB-010).
- **Lost update** — 2 leem, 2 gravam, a 2ª sobrescreve em silêncio (DB-012). **[Extraído]**
- **MVCC** — controle de concorrência por versões/snapshots (DB-003).
- **Object storage** — bytes opacos por chave em bucket plano via API HTTP (DB-011).
- **Optimistic / Pessimistic locking** — detectar por versão×prevenir por trava (DB-012).
- **PACELC** — CAP sob partição + latência×consistência fora dela (DB-013). **[Complementar]**
- **Path-style × Virtual-hosted** — estilos de URL S3: `endpoint/bucket/chave` × `bucket.endpoint/chave` (DB-011).
- **Persistência poliglota** — um motor por padrão de acesso (DB-014).
- **Policy / RLS** — regra de linha (`USING`/`WITH CHECK`) sob `ENABLE ROW LEVEL SECURITY` (DB-010).
- **Pooling** — reutilizar conexões; em processo (app) × externo (PgBouncer) (DB-007).

### Q–Z

- **Quorum** — maioria intersectante de réplicas p/ leitura/escrita (DB-013). **[Complementar]**
- **Race condition** — resultado dependente de timing (DB-012).
- **Read-your-writes** — garantia de sessão: relê o que escreveu (DB-007/013).
- **Referência estendida** — guardar `id` + atributo-cache; estagna sem propagação (DB-006).
- **Replicação síncrona/assíncrona** — confirma antes×depois da cópia; RPO=0 só sob desenho quórum (DB-007).
- **Salting** — sufixo na chave p/ dispersar escrita quente; leitura vira scatter (DB-007).
- **Scale-up / Scale-out** — vertical (máquina maior) × horizontal (mais nós) (DB-007).
- **Schema-flexible** — esquema por documento, validável; ≠ *schemaless* (DB-005/006).
- **Sharding** — particionar dados por chave entre nós: range/hash/directory/consistent hashing (DB-007).
- **Scatter/gather** — consultar todos os shards e consolidar (DB-007).
- **TTL** — tempo de vida da entrada de cache; expiração preguiçosa ≠ atualidade (DB-008).
- **WAL** — write-ahead log: intenção gravada antes da página (DB-003).
- **Write amplification** — custo de manter índices a cada escrita (DB-003).

# Lacunas

Termos sem ocorrência nas fontes (quorum, failover, PACELC, CAS) entram como conhecimento complementar marcados; o glossário anterior permanece no histórico como registro ancorado em projeto.

# Relações

- [DB-014 Persistência Poliglota e Decisão](./DB-014-PERSISTENCIA-POLIGLOTA-DECISAO.md)
- [Inventário de Fontes](./KB-INVENTARIO-MD.md)

[^kbgloss-inventario]: Termos/imprecisões das fontes que motivaram correções.
[^kbgloss-glossario-antigo]: Glossário anterior, ancorado em implementação de projeto.
