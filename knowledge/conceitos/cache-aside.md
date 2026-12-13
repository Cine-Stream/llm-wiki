---
type: Conceito
title: Cache-Aside
description: Cache em serviços de obras e assinantes, com invalidação no CRUD e Redis opcional.
tags:
  - caching
  - spring-boot
  - cache-aside
  - latencia
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
  - id: api-obra-cache
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/obra/ObraService.java"
    title: Implementação de cache em ObraService
  - id: api-assinante-cache
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/assinante/AssinanteService.java"
    title: Implementação de cache em AssinanteService
  - id: api-cache-config
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/resources/application.properties"
    title: Configuração de cache e Redis
---

# Visão geral

No quarto laboratório, foi implementado Cache-Aside no backend Spring Boot. A revisão do repositório confirma o uso de `@Cacheable` em serviços de obras e assinantes e invalidação após operações de escrita.[^relatorio-cinestream][^api-obra-cache][^api-assinante-cache]

# Como funciona

No fluxo registrado:

1. A API verifica se o dado está em cache.
2. Em cache hit, o dado é retornado diretamente.
3. Em cache miss, a API consulta o banco, salva o resultado no cache e então responde ao usuário.

# Aplicação no projeto

Em `ObraService`, `listarComCache` aplica `@Cacheable` à consulta que carrega e mapeia todas as obras. Os métodos de criar, atualizar e excluir aplicam `@CacheEvict(allEntries = true)` para invalidar as entradas de cache de obras.[^api-obra-cache]

`AssinanteService` aplica o mesmo padrão de cache ao método de listagem e invalida todas as entradas do cache de assinantes quando cria, atualiza ou exclui registros.[^api-assinante-cache]

`application.properties` configura `simple` como tipo de cache padrão; a configuração permite usar Redis por `CACHE_TYPE=redis`, com TTL de 600000 ms (10 minutos) e host/porta configuráveis. Portanto, Redis é uma opção de configuração, não o único backend de cache.[^api-cache-config]

# Evidências e resultados

O relatório registra uma medição observada no laboratório:

| Cenário | Tempo registrado |
|---|---:|
| Primeiro GET sem cache | 535 ms |
| Segundo GET com cache | 6 ms |

Esses valores são medições registradas no relatório, não um benchmark universal ou garantia de desempenho. Os arquivos de código consultados confirmam o mecanismo e a invalidação, mas não reproduzem nem validam os tempos medidos.

# Lacunas

O relatório não informa o motor, as chaves ou o ambiente das medições. O código consultado revela chaves estáticas para listagens e invalidação integral em CRUD; não foi possível determinar, apenas pelos arquivos lidos, qual backend estava ativo na execução que gerou os tempos de 535 ms e 6 ms.

# Relações

- [Escalabilidade](./escalabilidade.md)
- [Concorrência e locking otimista](./concorrencia-optimistic-locking.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
[^api-obra-cache]: Anotações `@Cacheable` e `@CacheEvict` em `ObraService.java`.
[^api-assinante-cache]: Anotações `@Cacheable` e `@CacheEvict` em `AssinanteService.java`.
[^api-cache-config]: Padrão `simple`, opção Redis e TTL em `src/main/resources/application.properties`.

# Documento principal do laboratório

- [LAB-004-CACHING.md](./LAB-004-CACHING.md)

