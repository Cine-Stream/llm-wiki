---
type: Conceito
title: Escalabilidade de Banco de Dados
description: Seminário sobre escalabilidade vertical e horizontal no contexto do CineStream.
tags:
  - escalabilidade
  - sharding
  - replicas
  - cap
  - balanceamento
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
---

# Visão geral

O terceiro laboratório foi dedicado à pesquisa e apresentação sobre estratégias de escalabilidade de bancos de dados.

# Conceitos registrados

O relatório apresenta:

- Escalabilidade vertical, ou scale-up.
- Escalabilidade horizontal, ou scale-out.
- Sharding.
- Read Replicas.
- Teorema CAP.
- Balanceamento de carga.

A apresentação foi realizada pela equipe em 09/09/2026.

# Contexto técnico complementar

Scale-up aumenta recursos de um único servidor. Scale-out distribui carga e dados por vários servidores. Read replicas podem reduzir pressão de leitura, mas precisam considerar replicação e consistência. Sharding distribui dados por uma chave de particionamento e adiciona complexidade operacional.

Teorema CAP é um modelo de trade-off em sistemas distribuídos: diante de uma partição, a prioridade entre consistência e disponibilidade pode orientar o projeto.

# Lacunas

O briefing não define qual arquitetura o CineStream adotou em produção. O relatório registra estudo e apresentação, não uma implantação completa de todas as técnicas.

# Relações

- [Cache-Aside](./cache-aside.md)
- [Concorrência e locking otimista](./concorrencia-optimistic-locking.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
