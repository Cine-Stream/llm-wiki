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
  - id: rls-policy-overview
    resource: "https://github.com/Cine-Stream/banco-de-dados/blob/da992a5bdf5ae83b3adecc973025ef371e5f4fd6/src/docs/politicas/README.md"
    title: Documentação geral das políticas RLS
  - id: rls-activation-script
    resource: "https://github.com/Cine-Stream/banco-de-dados/blob/da992a5bdf5ae83b3adecc973025ef371e5f4fd6/src/supabase/ativacao_rls.sql"
    title: Script de ativação de RLS
  - id: rls-assinante
    resource: "https://github.com/Cine-Stream/banco-de-dados/blob/da992a5bdf5ae83b3adecc973025ef371e5f4fd6/src/supabase/policies/assinante.sql"
    title: Policies da tabela assinante
  - id: rls-perfil
    resource: "https://github.com/Cine-Stream/banco-de-dados/blob/da992a5bdf5ae83b3adecc973025ef371e5f4fd6/src/supabase/policies/perfil.sql"
    title: Policies da tabela perfil
  - id: rls-assinatura-fatura
    resource: "https://github.com/Cine-Stream/banco-de-dados/blob/da992a5bdf5ae83b3adecc973025ef371e5f4fd6/src/supabase/policies/assinatura.sql"
    title: Policies de histórico de assinatura e faturas
  - id: rls-catalogo
    resource: "https://github.com/Cine-Stream/banco-de-dados/blob/da992a5bdf5ae83b3adecc973025ef371e5f4fd6/src/supabase/policies/catalogo.sql"
    title: Policies do catálogo
  - id: rls-dispositivo
    resource: "https://github.com/Cine-Stream/banco-de-dados/blob/da992a5bdf5ae83b3adecc973025ef371e5f4fd6/src/supabase/policies/dispositivo.sql"
    title: Policies da tabela dispositivo
  - id: rls-visualizacao
    resource: "https://github.com/Cine-Stream/banco-de-dados/blob/da992a5bdf5ae83b3adecc973025ef371e5f4fd6/src/supabase/policies/visualizacao.sql"
    title: Policies da tabela visualizacao
---

# Visão geral

O primeiro laboratório criou a infraestrutura PostgreSQL do CineStream no Supabase e configurou Row Level Security (RLS). O relatório destaca Assinante, Perfil e Fatura; os scripts do repositório mostram a ativação em 16 tabelas e políticas organizadas por grupos de dados.[^relatorio-cinestream][^rls-activation-script]

# O que foi aplicado

## Identidade e papéis

As policies identificam o usuário autenticado pelo e-mail no JWT (`auth.jwt() ->> 'email'`). Administradores são reconhecidos pelo valor `app_metadata.role = 'admin'`. As tabelas sem policy para o papel `anon` não concedem acesso anônimo por RLS.[^rls-policy-overview][^rls-assinante]

## Regras por grupo

| Grupo de dados | Usuário autenticado | Anônimo | Administrador |
|---|---|---|---|
| Assinante | SELECT e UPDATE do próprio registro | Sem acesso | Acesso completo |
| Perfil e dispositivo | SELECT/INSERT/UPDATE/DELETE dos próprios registros | Sem acesso | Acesso completo |
| Histórico de assinatura e fatura | SELECT dos registros próprios | Sem acesso | Acesso completo |
| Visualização | SELECT/INSERT/UPDATE das próprias linhas; sem DELETE | Sem acesso | Acesso completo |
| Catálogo público | SELECT | SELECT | Acesso completo |
| `status_cobranca` | SELECT | Sem acesso | Acesso completo |

As associações a dados próprios usam `id_assinante` relacionado ao e-mail autenticado. A policy de assinante compara diretamente o e-mail; as policies de perfil, dispositivo, histórico, fatura e visualização consultam a tabela `assinante` para determinar o `id_assinante`.[^rls-assinante][^rls-perfil][^rls-dispositivo][^rls-assinatura-fatura][^rls-visualizacao]

Nas policies de UPDATE, o repositório usa `USING` para restringir linhas existentes e `WITH CHECK` para validar também os valores resultantes. O grupo de catálogo é legível por `anon` e `authenticated`, com a exceção de `status_cobranca`, disponível apenas a autenticados.[^rls-catalogo]

O script geral habilita RLS em 16 tabelas, incluindo dados de assinantes, tabelas de catálogo e tabelas de relacionamento. Habilitar RLS não define por si só cada regra: as permissões efetivas vêm das policies específicas.[^rls-activation-script]

# Evidências registradas

- O relatório descreve o provisionamento PostgreSQL no Supabase.
- `ativacao_rls.sql` contém os comandos `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
- `src/supabase/policies/` contém scripts SQL separados por grupo de dados.
- A documentação `src/docs/politicas/` descreve as matrizes de acesso correspondentes.[^relatorio-cinestream][^rls-activation-script][^rls-policy-overview]

# Contexto técnico complementar

RLS delega ao banco parte da autorização das linhas retornadas ou modificadas. A policy efetiva depende do papel do banco, da identidade e das expressões `USING` e `WITH CHECK`. Esta explicação é contexto técnico; as regras descritas acima são as encontradas nos arquivos consultados.

# Lacunas

O repositório documenta e contém os scripts das policies, mas esta consulta não executou esses scripts contra a instância Supabase. Portanto, a existência dos arquivos comprova a configuração versionada, não o estado atual do banco hospedado. O resumo do relatório menciona três tabelas críticas; o SQL versionado habilita RLS em 16, diferença entre o recorte do relatório e a abrangência encontrada nos scripts.

# Relações

- [Modelagem MongoDB](./modelagem-mongodb.md)
- [Concorrência e locking otimista](./concorrencia-optimistic-locking.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
[^rls-policy-overview]: Matriz geral de papéis e regras em `src/docs/politicas/README.md`.
[^rls-activation-script]: Lista de tabelas com RLS habilitado em `src/supabase/ativacao_rls.sql`.
[^rls-assinante]: Regras SELECT/UPDATE do próprio assinante e acesso administrativo em `src/supabase/policies/assinante.sql`.
[^rls-perfil]: Acesso CRUD a perfis vinculados ao assinante em `src/supabase/policies/perfil.sql`.
[^rls-assinatura-fatura]: Leitura própria e escrita administrativa em histórico e faturas em `src/supabase/policies/assinatura.sql`.
[^rls-catalogo]: Leitura pública de catálogo, com exceção de `status_cobranca`, em `src/supabase/policies/catalogo.sql`.
[^rls-dispositivo]: Acesso CRUD próprio a dispositivos em `src/supabase/policies/dispositivo.sql`.
[^rls-visualizacao]: SELECT/INSERT/UPDATE próprios sem DELETE de usuário em `src/supabase/policies/visualizacao.sql`.

# Documento principal do laboratório

- [LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md](./LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md)

