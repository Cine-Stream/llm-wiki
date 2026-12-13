---
id: LAB-004
title: "Laboratório 04 — Estratégia de Caching e Otimização de Leitura"
category: Performance
type: practical-lab
description: Cache-Aside com Spring Cache e Redis nas listagens de obras e assinantes da API CineStream.
tags:
  - cache-aside
  - redis
  - spring-cache
  - performance
technologies:
  - Spring Boot
  - Spring Cache
  - Redis
  - H2
topics:
  - Cache Hit
  - Cache Miss
  - Cache Evict
  - TTL
source_repositories:
  - api
related_labs:
  - LAB-003
  - LAB-006
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório — Bloco 04 (23/09/2026), medição 535 ms → 6 ms
  - id: lab04-obra-service
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/obra/ObraService.java
    title: ObraService com @Cacheable/@CacheEvict
  - id: lab04-assinante-service
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/assinante/AssinanteService.java
    title: AssinanteService com cache
  - id: lab04-props
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/resources/application.properties
    title: Configuração de cache (simple/Redis, TTL 600000)
  - id: lab04-test-config
    resource: raw/MATERIAIS-LABORATORIOS/api/src/test/java/com/example/cinestream/common/RedisCacheConfigTest.java
    title: Teste de anotações e TTL do RedisCacheManager
  - id: lab04-test-integracao
    resource: raw/MATERIAIS-LABORATORIOS/api/src/test/java/com/example/cinestream/common/RedisCacheIntegracaoTest.java
    title: Teste de integração com Redis real (chave, TTL, invalidação)
  - id: lab04-cache-config
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/common/CacheConfig.java
    title: CacheConfig (classe vazia, @EnableCaching duplicado)
domain: Database
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Laboratório 04 — Estratégia de Caching e Otimização de Leitura

## Metadados

- **ID:** LAB-004
- **Nome:** Estratégia de Caching e Otimização de Leitura
- **Data:** 23/09/2026 (Bloco 04 do relatório)
- **Disciplina:** Banco de Dados II
- **Projeto relacionado:** CineStream (API Spring Boot)
- **Tecnologias:** Spring Boot 4.1.1, Spring Cache, Redis (opcional), H2 (testes)
- **Repositórios:** `api`
- **Palavras-chave:** Cache-Aside, hit, miss, `@Cacheable`, `@CacheEvict`, TTL
- **Tipo de conteúdo:** Prático
- **Situação da implementação:** *Implementado e testado* (anotações + testes de configuração e integração com Redis)

## 1. Objetivo

Reduzir a latência das leituras mais repetidas da API — as listagens de obras e de assinantes — mantendo o dado de referência no PostgreSQL, com uma camada de cache descartável entre a aplicação e o banco.[^relatorio-cinestream]

## 2. Contextualização

O LAB-003 apresentou o cache como um dos primeiros degraus da escala (antes de réplicas/sharding). O LAB-004 é onde a teoria vira código: a API passa a servir `GET /obras` e `GET /assinantes` a partir do cache no *hit* e a buscar no banco no *miss*, invalidando tudo nas escritas do mesmo recurso. Conceito relacionado: [Cache-Aside](./DB-008-CACHE-PERFORMANCE.md).

## 3. Fundamentação Teórica

**Cache-Aside** (*lazy loading*): a aplicação consulta o cache; em caso de *miss*, carrega do banco e **popula** o cache; em caso de *hit*, responde sem tocar o banco. O cache é sempre descartável — a fonte da verdade é o banco. Pontos de atenção:

- **Invalidação:** escritas devem remover/renovar as entradas afetadas, senão o sistema serve dado velho (*stale*). A estratégia adotada aqui é conservadora: `@CacheEvict(allEntries=true)` em criar/atualizar/excluir — simples e correta, ao custo de derrubar a listagem inteira a cada escrita.
- **TTL:** tempo de vida da entrada; limita a janela de inconsistência mesmo se uma invalidação escapar.
- **Escopo:** cachear a *listagem* (consulta cara e repetida) é diferente de cachear `GET /{id}`; o lab cacheia só a primeira.

## 4. Tecnologias Utilizadas

| Peça | Papel |
|---|---|
| Spring Cache (`spring-boot-starter-cache`) | Abstração de anotações `@Cacheable`/`@CacheEvict` |
| Redis (`spring-boot-starter-data-redis`) | `CacheManager` externo quando `CACHE_TYPE=redis` |
| Cache `simple` (default) | Cache em memória do processo; TTL do Redis é ignorado neste modo |
| PostgreSQL | Fonte da verdade consultada no *miss* |

## 5. Arquitetura da Solução

```mermaid
flowchart TD
    C[Cliente] --> Ctrl[ObraController / AssinanteController]
    Ctrl --> Svc[listarComCache]
    Svc -->|hit| Cache[(Cache: obra / assinantes<br/>chave listarComCache)]
    Svc -->|miss: carrega e popula| DB[(PostgreSQL)]
    DB --> Svc
    W[POST/PUT/DELETE] --> Evict["@CacheEvict allEntries=true"]
    Evict --> Cache
```

## 6. Estrutura do Projeto

```
api/src/main/java/com/example/cinestream/
├── CinestreamApplication.java     @EnableCaching (1ª habilitação)
├── common/CacheConfig.java        @EnableCaching redundante, classe sem beans
├── obra/ObraService.java          @Cacheable + @CacheEvict
└── assinante/AssinanteService.java idem
api/src/test/java/.../common/
├── RedisCacheConfigTest.java          anotações + TTL 10 min do manager
└── RedisCacheIntegracaoTest.java      Redis real: chave, TTL, hit ignora o banco, invalidação
```

## 7. Implementação Técnica

Em `ObraService` e `AssinanteService`, somente `listarComCache()` é anotado:

```java
@Cacheable(value = "obra", key = "'listarComCache'")
public List<ObraResponse> listarComCache() { ... }
```

Os controllers chamam esse método na listagem (`GET /obras`, `GET /assinantes`), retornando DTOs `ObraResponse`/`AssinanteResponse` (records `Serializable`). `criar`/`atualizar`/`excluir` têm `@CacheEvict(value=..., allEntries=true)`. `buscarPorId` **não** é cacheado em nenhum dos dois recursos, e os demais CRUDs (planos, gêneros, faturas etc.) não têm cache — o padrão genérico `GenericCrudService` não participa.[^lab04-obra-service][^lab04-assinante-service]

Configuração (`application.properties`): `spring.cache.type=${CACHE_TYPE:simple}`; com Redis, TTL de `600000` ms (10 min) via propriedades `spring.cache.redis.time-to-live`; host/porta `REDIS_HOST`/`REDIS_PORT` (defaults `localhost:6379`).[^lab04-props] A habilitação é duplicada: `@EnableCaching` em `CinestreamApplication` **e** em `CacheConfig`, que é uma classe vazia, sem bean de `CacheManager` customizado.[^lab04-cache-config]

## 8. Fluxo de Funcionamento

```mermaid
sequenceDiagram
    participant C as Cliente
    participant S as Service (Spring Cache)
    participant R as Redis/simple
    participant DB as PostgreSQL
    C->>S: GET /obras
    alt hit
        S->>R: get obra::listarComCache
        R-->>S: lista pronta
    else miss
        S->>DB: SELECT obras
        S->>R: put com TTL 600000 ms
    end
    S-->>C: 200 lista
    Note over C,R: POST/PUT/DELETE → @CacheEvict(allEntries=true) limpa o cache do recurso
```

## 9. Exemplos de Código

Trecho estrutural de `ObraService.java` (linhas das anotações conferidas na auditoria):

```java
@Cacheable(value = "obra", key = "'listarComCache'")
public List<ObraResponse> listarComCache() { return repository.findAll()...; }

@CacheEvict(value = "obra", allEntries = true)
public Obra criar(Obra o) { ... }

@CacheEvict(value = "obra", allEntries = true)
public void excluir(Integer id) { ... }
```

## 10. Configuração e Execução

- Sem Redis: `CACHE_TYPE` ausente/`simple` → cache em memória, comportamento funcional idêntico, sem TTL.
- Com Redis: subir Redis em `localhost:6379` e definir `CACHE_TYPE=redis` (variáveis em `.env`/ambiente; valores são do ambiente local).
- Testes: `RedisCacheConfigTest` (sem Redis) e `RedisCacheIntegracaoTest` (Redis real; usa `assumeTrue` e é **abortado** se Redis não estiver acessível).[^lab04-test-config][^lab04-test-integracao]

## 11. Resultados e Evidências

- **Implementado/testado:** anotações de cache-aside com invalidação total nas escritas; teste de integração provamanager `RedisCacheManager`, chave `obra::listarComCache` gravada com TTL, segunda leitura ignorando escrita direta no banco, e invalidação em criar/atualizar/excluir (com polling, pois o clear do Redis é assíncrono).[^lab04-test-integracao]
- **Documentado (relatório):** medição de **535 ms → 6 ms** na listagem. Não há benchmark versionado que reproduza esses números (hardware, volume e backend ativo não são determináveis a partir dos arquivos).[^relatorio-cinestream]
- Os relatórios Surefire locais (não versionados) registraram verdes as classes de cache na execução intermediária de dez/2026.

## 12. Problemas e Limitações

- **Cobertura parcial:** só as listagens de Obra/Assinante; `GET /{id}` e todos os outros recursos não usam cache.
- **`allEntries=true`:** cada escrita limpa o cache inteiro do recurso — correto, mas perde o benefício para outras leituras concorrentes; sem invalidação por chave.
- **Sem Redis, sem TTL:** no modo `simple`, o TTL de 10 min não se aplica (cache em memória do processo, sem expiração equivalente configurada).
- **`@EnableCaching` duplicado** e `CacheConfig` vazia: redundância inofensiva, mas indica configuração não consolidada.
- A medição de 535→6 ms é um dado do relatório, não reproduzível a partir do repositório.

## 13. Aprendizados

Cache-Aside reduz latência de leitura repetida transferindo o custo para o *miss* e para a invalidação. O par `@Cacheable` na listagem + `@CacheEvict(allEntries=true)` nas escritas é a forma mais simples e segura de manter o cache consistente — e também a mais grosseira sob carga de escrita.

## 14. Relação com Outros Laboratórios

- É a realização prática do degrau "cache" do LAB-003, em nó único, sem réplicas.
- Divide a API com LAB-005 (upload/download também afeta latência percebida, mas por outra via) e LAB-006 (consistência de escrita sob concorrência — o eixo oposto: lá, o problema é a escrita, aqui é a leitura).

## 15. Referências e Fontes

Relatório (Bloco 04), `ObraService`, `AssinanteService`, `application.properties`, `CacheConfig` e os dois testes de Redis do frontmatter.

# Lacunas

Backend ativo e ambiente da medição 535→6 ms desconhecidos; sem benchmark versionado; comportamento do cache em produção (múltiplas instâncias) não exercitado.

[^relatorio-cinestream]: Bloco 04 do relatório geral (23/09/2026), incluindo a tabela de latência.
[^lab04-obra-service]: `@Cacheable/@CacheEvict` em `listarComCache/criar/atualizar/excluir`.
[^lab04-assinante-service]: Mesmo padrão no recurso Assinante, cache `assinantes`.
[^lab04-props]: `CACHE_TYPE`, TTL 600000 ms e `REDIS_HOST/PORT`.
[^lab04-test-config]: Reflexão sobre anotações e TTL do `RedisCacheManager` montado manualmente.
[^lab04-test-integracao]: Redis real em `localhost:6379`; aborta sem Redis via `assumeTrue`.
[^lab04-cache-config]: Classe vazia com `@EnableCaching` repetido.
