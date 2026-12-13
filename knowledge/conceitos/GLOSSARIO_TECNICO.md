---
id: GLOSS-001
title: "Glossário Técnico — CineStream e Bancos de Dados II"
type: Glossario
description: Termos técnicos usados nos laboratórios, com definição ancorada no uso real do projeto.
tags:
  - glossario
  - terminologia
technologies:
  - PostgreSQL
  - MongoDB
  - Spring Boot
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório geral dos laboratórios
  - id: transversal
    resource: raw/MATERIAIS-LABORATORIOS/api/docs/laboratorios/README.md
    title: Síntese transversal dos labs da API
language: pt-BR
status: documented
---

# Glossário Técnico

Termos ordenados alfabeticamente. Cada definição indica onde o conceito aparece **no projeto** (não apenas a definição de manual).

- **Cache-Aside** — padrão em que a aplicação consulta o cache, e no *miss* carrega do banco e popula o cache. No CineStream: `@Cacheable` em `listarComCache()` de Obra/Assinante (LAB-004).
- **Cache Hit / Miss** — acerto/falha do cache numa leitura. No *miss*, o banco é consultado e o resultado é gravado no cache com TTL.
- **`@CacheEvict(allEntries=true)`** — invalidação total das entradas de um cache após escrita. É a estratégia usada em criar/atualizar/excluir nos dois serviços com cache.
- **CAP (teorema de Brewer)** — em partição de rede, um sistema distribuído escolhe consistência ou disponibilidade. Tema do seminário LAB-003; não exercido no projeto.
- **`$jsonSchema`** — validador declarativo de documentos do MongoDB (`required`, `enum`, `regex`, faixas). Usado nos 7 validators do LAB-002.
- **Consistent hashing** — particionamento por hash com anel virtual, que reduz remanejamento ao entrar/sair um nó. Citado no LAB-003.
- **CRUD genérico** — padrão `GenericCrudService<T,ID>` + `JpaRepository` repetido por domínio na API (16 recursos).
- **Denormalização** — duplicar um fato em outro lugar para leitura mais simples: enum `status_cobranca` no MongoDB; snapshot `nome_plano_contratado` no histórico embutido.
- **Embedded document (embedding)** — documento filho dentro do pai (`perfis[]` em `assinantes`); leitura do agregado em um documento.
- **Extended JSON** — serialização de tipos BSON (`$oid`, `$date`, `$numberDecimal`) em JSON; formato dos `data/*.json` do LAB-002.
- **Grant** — privilégio de comando sobre tabela/sequência concedido a um papel do PostgreSQL. No LAB-001, grants amplos + policies finas.
- **Hot shard** — shard que concentra carga desproporcional. Problema clássico do sharding (LAB-003), mitigável com *salting*.
- **`@Id` composto / `@EmbeddedId`** — chave primária formada por várias colunas (ex.: `PerfilId`, `EpisodioId`); espelha as PKs compostas do DDL.
- **Lost update** — atualização perdida quando duas escritas concorrentes se sobrescrevem. Reproduzido em teste com `Obra` sem `@Version` (LAB-006).
- **Object key / bucket** — identificador (chave) do objeto e o contêiner plano que o guarda no object storage (LAB-005).
- **Optimistic locking** — controle de concorrência sem trava na leitura: o UPDATE exige a versão lida (`@Version`); divergência ⇒ exceção/HTTP 409.
- **Path-style × virtual-hosted** — estilos de URL do S3 (`endpoint/bucket/chave` vs `bucket.endpoint/chave`). O projeto usa path-style quando há endpoint configurado.
- **Persistência poliglota** — usar bancos diferentes por padrão de acesso (relacional + documental + objetos). Conceito do LAB-003; no projeto: PostgreSQL + MongoDB (modelo) + bucket (bytes).
- **Policy / RLS** — Row Level Security: `ENABLE ROW LEVEL SECURITY` + `CREATE POLICY` com `USING` (linhas existentes) e `WITH CHECK` (linhas resultantes). Núcleo do LAB-001.
- **Pooling (PgBouncer/HikariCP)** — reutilização de conexões com o banco. HikariCP é o pool default da API; PgBouncer foi citado no seminário.
- **Referência estendida** — guardar `id` + atributo-cache do documento referenciado (ex.: `generos[]` com `id_genero`+`nome` em `obras`).
- **Replicação (síncrona/assíncrona) / read replica** — cópias do dataset; réplica de leitura alivia o primário. Estudado no LAB-003; não implementado.
- **Salting** — acrescentar sufixo aleatório à chave para dispersar escrita quente entre shards.
- **Sharding** — particionar os dados por chave entre nós (range, hash, directory, consistent hashing).
- **TTL** — tempo de vida de uma entrada de cache (Redis: 600000 ms = 10 min no LAB-004).
- **`@Version`** — anotação JPA que marca a coluna de versão otimista (só `Fatura.versao` no projeto).

# Lacunas

Glossário cobre os termos presentes nas fontes analisadas; termos de infraestrutura não utilizados nos labs (ex.: Kubernetes, mensageria interna ao projeto) não foram incluídos por não terem evidência.

# Relações

- [Transversal — Arquitetura do CineStream](./TRANSVERSAL-ARQUITETURA-CINESTREAM.md)
- [00_INVENTARIO_GERAL](./00_INVENTARIO_GERAL.md)

[^relatorio-cinestream]: Fonte dos blocos e das datas dos laboratórios.
[^transversal]: Síntese dos labs implementados na API (cache, S3, locking).
