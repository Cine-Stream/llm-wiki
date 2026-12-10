---
type: Conceito
title: Cache-Aside
description: Estratégia de cache de leitura implementada em um endpoint Spring Boot do CineStream.
tags:
  - caching
  - spring-boot
  - cache-aside
  - latencia
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
---

# Visão geral

No quarto laboratório, foi implementado o padrão Cache-Aside em um endpoint do backend Spring Boot do CineStream.

# Como funciona

No fluxo registrado:

1. A API verifica se o dado está em cache.
2. Em cache hit, o dado é retornado diretamente.
3. Em cache miss, a API consulta o banco, salva o resultado no cache e então responde ao usuário.

# Aplicação no projeto

A lógica foi desenvolvida no endpoint selecionado pela equipe e integrada ao backend Spring Boot.

# Evidências e resultados

O relatório registra uma medição observada no laboratório:

| Cenário | Tempo registrado |
|---|---:|
| Primeiro GET sem cache | 535 ms |
| Segundo GET com cache | 6 ms |

Esses valores são medições registradas no relatório, não um benchmark universal ou garantia de desempenho.

# Lacunas

O relatório não informa o motor de cache, a chave utilizada, a política de invalidação, o volume de testes ou o hardware da medição.

# Relações

- [Escalabilidade](./escalabilidade.md)
- [Concorrência e locking otimista](./concorrencia-optimistic-locking.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
