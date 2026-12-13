---
id: LAB-001
title: "Laboratório 01 — Provisionamento, Segurança em Nuvem e RLS"
category: Banco de Dados
type: practical-lab
description: Provisionamento de PostgreSQL no Supabase e autorização por linha com Row Level Security no CineStream.
tags:
  - rls
  - postgresql
  - supabase
  - seguranca
  - grants
technologies:
  - PostgreSQL
  - Supabase
  - SQL
topics:
  - RLS
  - Policies
  - Grants
  - Controle de acesso
source_repositories:
  - CineStreamBD-II
related_labs:
  - LAB-002
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório — Bloco 01 (12/08/2026)
  - id: lab01-ativacao
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/supabase/ativacao_rls.sql
    title: Ativação de RLS nas 16 tabelas
  - id: lab01-assinante
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/supabase/policies/assinante.sql
    title: Policies de assinante
  - id: lab01-catalogo
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/supabase/policies/catalogo.sql
    title: Policies do catálogo (20 policies)
  - id: lab01-grants-anon
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/supabase/grants_tabelas/grant_anons.sql
    title: Grants do papel anon
  - id: lab01-grants-auth
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/supabase/grants_tabelas/grant_authenticateds.sql
    title: Grants do papel authenticated
  - id: lab01-schema
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/supabase/scripts_criacoes/criacao_tabelas.sql
    title: DDL das 16 tabelas
  - id: lab01-docs
    resource: raw/MATERIAIS-LABORATORIOS/supabase/src/docs/politicas/README.md
    title: Matriz de acesso documentada
domain: Database
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Laboratório 01 — Provisionamento, Segurança em Nuvem e RLS

## Metadados

- **ID:** LAB-001
- **Nome:** Provisionamento, Segurança em Nuvem e RLS
- **Data:** 12/08/2026 (Bloco 01 do relatório)
- **Disciplina:** Banco de Dados II
- **Projeto relacionado:** CineStream
- **Tecnologias:** PostgreSQL, Supabase, SQL
- **Repositórios:** `CineStreamBD-II` (cópia em `raw/MATERIAIS-LABORATORIOS/supabase/`)
- **Palavras-chave:** RLS, policies, grants, JWT, `app_metadata`, defesa em profundidade
- **Tipo de conteúdo:** Prático (scripts versionados) / Misto
- **Situação da implementação:** *Implementado como scripts versionados*; execução contra a instância Supabase real não comprovada nos arquivos

## 1. Objetivo

Provisionar o PostgreSQL do CineStream em nuvem (Supabase) e restringir, **no próprio banco**, quais linhas cada usuário pode ler e escrever — sem depender apenas da aplicação.[^relatorio-cinestream][^lab01-docs]

## 2. Contextualização

O projeto nasceu em Banco de Dados I como DDL PostgreSQL (16 tabelas, testado em Neon). O LAB-001 reutiliza exatamente esse schema — `criacao_tabelas.sql` é semanticamente idêntico a `banco_inicio/sql/schema.sql` (diferença apenas de newline final) — e adiciona a camada de segurança do Supabase: ativação de RLS, policies por grupo de tabelas, grants por papel e promoção de usuários a admin.[^lab01-schema] A página de conceito [Segurança RLS](./DB-010-SEGURANCA-RLS-RBAC.md) resume a matriz de acesso; este documento detalha a implementação.

## 3. Fundamentação Teórica

**Row Level Security (RLS)** é um mecanismo do PostgreSQL em que, após `ENABLE ROW LEVEL SECURITY`, nenhuma linha é visível/modificável salvo se uma *policy* permitir. Duas cláusulas definem cada policy:

- `USING (condição)` — filtra **linhas existentes** em SELECT/UPDATE/DELETE;
- `WITH CHECK (condição)` — valida **linhas resultantes** em INSERT/UPDATE.

A autorização tem duas camadas independentes e **ambas** precisam permitir: (1) *grants* de privilégio sobre tabela/sequência para o papel (`anon`, `authenticated`); (2) policies de linha. Grant amplo + policy restrita é o desenho adotado aqui — o comentário de `grant_authenticateds.sql` reconhece: *"GRANT libera o comando; quem filtra linha a linha são as POLICIES"*.[^lab01-grants-auth] Uma policy sem grant correspondente é inócua (o grant barra antes), e um grant sem policy correspondente é bloqueado pela RLS — ver inconsistência real em §12.

No Supabase, o usuário chega ao PostgreSQL com o papel `anon` (sem login) ou `authenticated` (JWT válido). As policies identificam a pessoa por `auth.jwt() ->> 'email'` e o administrador por `((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin'`. Não existe papel PostgreSQL `admin`: promoção é `UPDATE auth.users SET raw_app_meta_data = ... '{"role":"admin"}'` (`logica_usuarios/colocar_como_admin.sql`).

## 4. Tecnologias Utilizadas

| Tecnologia | Uso no lab |
|---|---|
| PostgreSQL (Supabase) | Banco relacional hospedado, 16 tabelas |
| Supabase Auth | Emissão do JWT (`email`, `app_metadata.role`) consumido pelas policies |
| SQL | DDL, `ENABLE ROW LEVEL SECURITY`, `CREATE POLICY`, `GRANT` |
| Neon | Ambiente do projeto em BD I (schema de origem); não é o alvo deste lab |

## 5. Arquitetura da Solução

```mermaid
flowchart LR
    CL[Cliente / API] -->|JWT| SB[Supabase PostgREST/Auth]
    SB -->|papel anon ou authenticated| PG[(PostgreSQL)]
    PG --> GR{Grants de tabela/sequência}
    GR -->|nega| BLOQ[Bloqueado]
    GR -->|permite o comando| POL{Policies RLS por grupo}
    POL -->|USING/WITH CHECK falha| BLOQ
    POL -->|linha permitida| OK[Linha visível/modificável]
    ADM[app_metadata.role=admin] -.-> POL
```

## 6. Estrutura do Projeto

```
supabase/src/supabase/
├── scripts_criacoes/   criacao_tabelas.sql | derrubar_tabelas.sql (TRUNCATE ... RESTART IDENTITY)
├── ativacao_rls.sql    ENABLE ROW LEVEL SECURITY nas 16 tabelas
├── policies/           assinante.sql(3) assinatura.sql(4) catalogo.sql(20)
│                       dispositivo.sql(2) perfil.sql(2) visualizacao.sql(4)  = 35 policies
├── grants_tabelas/     grant_anons.sql | grant_authenticateds.sql
└── logica_usuarios/    colocar_como_admin.sql | colocar_como_usuario.sql
supabase/src/docs/politicas/  README.md + 1 .md por grupo
```

## 7. Implementação Técnica

**Identidade.** A policy de `assinante` compara diretamente `email = auth.jwt() ->> 'email'`. Nas demais tabelas de dono (perfil, dispositivo, histórico, fatura, visualização), a condição resolve o dono por subquery: `id_assinante IN (SELECT id_assinante FROM public.assinante WHERE email = auth.jwt() ->> 'email')`.[^lab01-assinante]

**Matriz por grupo** (35 policies no total):

| Grupo | Autenticado (dono) | `anon` | Admin (`FOR ALL USING/WITH CHECK true`) |
|---|---|---|---|
| `assinante` (3) | SELECT+UPDATE do próprio registro; **sem INSERT/DELETE** | sem policy | gerencia |
| `historico_assinatura`, `fatura` (4) | SELECT dos próprios registros | sem policy | gerencia |
| Catálogo: `plano`, `qualidade_resolucao`, `classificacao_maturidade`, `obra`, `genero`, `profissional`, `obra_genero`, `obra_profissional`, `episodio` (20) | SELECT (`USING(true)`) | SELECT (`USING(true)`) | gerencia |
| `status_cobranca` (incl. no catálogo) | SELECT | **sem policy** (exceção: só autenticado) | gerencia |
| `dispositivo`, `perfil` (2+2) | CRUD completo dos próprios (`USING`+`WITH CHECK`) | sem policy | gerencia |
| `visualizacao` (4) | SELECT/INSERT/UPDATE próprios; **sem DELETE** | sem policy | gerencia |

**Grants.** `grant_anons.sql`: `USAGE` no schema + SELECT em **8** tabelas de catálogo (nega explicitamente os dados pessoais e `status_cobranca`/`classificacao_maturidade`).[^lab01-grants-anon] `grant_authenticateds.sql`: `USAGE,SELECT` nas sequences e grants amplos (inclusive INSERT/UPDATE/DELETE) a `authenticated` nas tabelas — o filtro fino fica 100% nas policies.[^lab01-grants-auth]

**Schema protegido.** As 16 tabelas são as do BD I: `assinante`, `qualidade_resolucao`, `plano`, `historico_assinatura` (PK composta), `status_cobranca`, `fatura`, `dispositivo`, `classificacao_maturidade`, `perfil` (PK composta com FK composta para `assinante`), `obra`, `genero`, `profissional`, `visualizacao`, `obra_genero`, `obra_profissional`, `episodio`. Nenhum índice secundário além de PK/UNIQUE.[^lab01-schema]

## 8. Fluxo de Funcionamento

```mermaid
sequenceDiagram
    participant U as Usuário autenticado
    participant S as Supabase
    participant P as PostgreSQL + RLS
    U->>S: login (JWT com email)
    U->>P: SELECT FROM perfil
    P->>P: grant authenticated? sim (comando liberado)
    P->>P: policy "usuario gerencia seus perfis": USING id_assinante = dono(email do JWT)
    P-->>U: somente linhas dos perfis do próprio assinante
    Note over U,P: admin: app_metadata.role='admin' → policy FOR ALL libera todas as linhas
```

## 9. Exemplos de Código

Trecho real simplificado de `policies/assinante.sql` (estrutura das 35 policies):

```sql
ALTER TABLE public.assinante ENABLE ROW LEVEL SECURITY;  -- ativacao_rls.sql (16 tabelas)

CREATE POLICY "assinante lê apenas seu registro"
  ON public.assinante FOR SELECT
  USING (email = (auth.jwt() ->> 'email'));

CREATE POLICY "admin gerencia assinantes"
  ON public.assinante FOR ALL
  USING (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin')
  WITH CHECK (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin');
```

## 10. Configuração e Execução

Ordem implícita dos scripts: (1) `criacao_tabelas.sql`; (2) `ativacao_rls.sql`; (3) `policies/*.sql`; (4) `grants_tabelas/*.sql`; (5) `logica_usuarios/*.sql` para promover um e-mail específico. **Não há** script único de instalação nem evidência versionada de execução/teste contra a instância. `derrubar_tabelas.sql` contém `TRUNCATE` das 16 tabelas com `RESTART IDENTITY CASCADE` (não é `DROP`).

## 11. Resultados e Evidências

- **Implementado (arquivos):** DDL das 16 tabelas, RLS habilitado nas 16, 35 policies nomeadas, grants para `anon`/`authenticated`, scripts de promoção admin/user, documentação de políticas por grupo.[^lab01-ativacao][^lab01-catalogo][^lab01-docs]
- **Documentado (relatório):** provisionamento no Supabase com destaque para Assinante, Perfil e Fatura.[^relatorio-cinestream]
- **Não comprovado:** comportamento em instância viva (nenhum log, teste ou dump de saída no repositório).

## 12. Problemas e Limitações

- **Divergência relatório × SQL:** o PDF cita 3 tabelas críticas; o SQL habilita RLS em 16. Registrada, não resolvida silenciosamente.
- **Grant × policy conflitantes:** `catalogo.sql` concede SELECT `anon` a `classificacao_maturidade`, mas `grant_anons.sql` não dá GRANT nessa tabela → anon não lê na prática (o grant barra antes da policy).[^lab01-grants-anon][^lab01-catalogo]
- **Defesa confusa:** `grant_authenticateds.sql` concede DELETE em `visualizacao` e INSERT/DELETE em `assinante` sem policy correspondente — bloqueados pela RLS, não pelo grant.[^lab01-grants-auth]
- **Sem testes:** nenhuma suíte exercitando as policies com papéis distintos.
- **Acoplamento a e-mail:** identity por `auth.jwt()->>'email'` + subquery por linha em várias policies — correto no escopo acadêmico, mas sensível a desempenho/escala (ver LAB-003).

## 13. Aprendizados

RLS permite implementar autorização de dados no próprio banco, com grants e policies em camadas complementares. Os dois erros acima (grant ausente para policy existente; grant excedente sem policy) mostram que a matriz de acesso precisa ser testada por papel, e não apenas escrita.

## 14. Relação com Outros Laboratórios

- O schema de 16 tabelas é o mesmo consumido pela API Spring (LAB-004/005/006) — porém a API **não** usa Supabase Auth/RLS: ela conecta como papel único do banco e não tem Spring Security (ver [LAB-006](./LAB-006-CONCORRENCIA.md) §12). A proteção por linha deste lab, portanto, não se aplica ao caminho da API.
- [Modelagem MongoDB](./LAB-002-MODELAGEM-MONGODB.md) reaproveita o mesmo domínio sem RLS (validação por `$jsonSchema`).

## 15. Referências e Fontes

Relatório (Bloco 01) e scripts do repositório `CineStreamBD-II` listados no frontmatter. Conceito relacionado: [Segurança RLS](./DB-010-SEGURANCA-RLS-RBAC.md).

# Lacunas

Scripts versionados ≠ execução comprovada na instância Supabase; não há testes de policies nem evidência do estado atual do banco hospedado. Divergências relatório × SQL registradas em §12.

[^relatorio-cinestream]: Bloco 01 do relatório geral (12/08/2026).
[^lab01-ativacao]: `ativacao_rls.sql` — 16 comandos `ENABLE ROW LEVEL SECURITY`.
[^lab01-assinante]: Identidade por e-mail do JWT e subquery de dono.
[^lab01-catalogo]: 20 policies de catálogo (leitura pública + escrita admin).
[^lab01-grants-anon]: SELECT anônimo restrito a 8 tabelas de catálogo.
[^lab01-grants-auth]: Grants amplos a `authenticated`; filtro fino delegado às policies (comentário no próprio arquivo).
[^lab01-schema]: `criacao_tabelas.sql`, idêntico ao schema do BD I.
[^lab01-docs]: Matriz de papéis e regras em `src/docs/politicas/README.md`.
