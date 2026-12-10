---
type: Conceito
title: Provisionamento, Segurança em Nuvem e RLS
description: Uso de PostgreSQL no Supabase e Row Level Security para isolar dados no CineStream.
tags:
  - rls
  - postgresql
  - supabase
  - seguranca
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
---

# Visão geral

O primeiro laboratório criou a infraestrutura PostgreSQL do CineStream no Supabase e passou a restringir o acesso a dados sensíveis com Row Level Security (RLS).

# O que foi aplicado

O relatório registra a ativação de RLS nas tabelas críticas Assinante, Perfil e Fatura. Foram criadas políticas de leitura e escrita para que os usuários acessem apenas seus próprios dados.

O SQL final com a ativação de RLS e as policies foi exportado pela equipe.

# Evidências registradas

- Projeto e banco PostgreSQL provisionados no Supabase.
- `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` aplicado às tabelas críticas.
- Políticas de leitura e escrita orientadas ao usuário.
- Script SQL final exportado.

# Contexto técnico complementar

RLS delega ao banco parte da autorização das linhas retornadas ou modificadas. A política efetiva depende da identidade autenticada e das cláusulas configuradas. Este texto complementar explica o conceito, mas não substitui a revisão do SQL exportado.

# Lacunas

O relatório não apresenta o SQL completo das policies neste arquivo. A implementação detalhada deve ser confirmada no script exportado ou no repositório indicado no briefing.

# Relações

- [Modelagem MongoDB](./modelagem-mongodb.md)
- [Concorrência e locking otimista](./concorrencia-optimistic-locking.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
