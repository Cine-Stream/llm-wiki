---
type: Conceito
title: Concorrência, Baixa Latência e Alta Disponibilidade
description: Uso de locking otimista e estratégias de performance para operações concorrentes no CineStream.
tags:
  - concorrencia
  - optimistic-locking
  - baixa-latencia
  - alta-disponibilidade
  - http-409
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
---

# Visão geral

O sexto laboratório abordou consistência sob acesso concorrente e estratégias voltadas à baixa latência e alta disponibilidade.

# Optimistic Locking

O relatório registra que o projeto implementou Optimistic Locking em operações concorrentes sensíveis. A técnica utiliza uma coluna de versão para detectar quando o conteúdo foi alterado desde que o usuário o leu.

# Comportamento registrado

A equipe registrou uma resposta HTTP `409 Conflict` como evidência visual da detecção de conflito em atualização concorrente.

# Estratégias de disponibilidade

O resumo também menciona estratégias voltadas a endpoints de maior carga, como o catálogo. O relatório não detalha componentes específicos de cache, balanceamento ou escala aplicados a esses endpoints.

# Contexto técnico complementar

O Optimistic Locking permite que várias operações leiam a mesma versão sem bloquear imediatamente a escrita. Ao atualizar, o sistema verifica a versão e rejeita uma alteração obsoleta. A resposta ao usuário deve explicar o conflito e permitir nova tentativa após leitura dos dados atuais.

# Lacunas

Não são definidos aqui o campo de versão exato, todas as entidades protegidas, a estratégia completa do catálogo, o balanceador ou as métricas de disponibilidade. Esses detalhes dependem de evidências externas.

# Relações

- [Escalabilidade](./escalabilidade.md)
- [Cache-Aside](./cache-aside.md)
- [Segurança RLS](./seguranca-rls.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
