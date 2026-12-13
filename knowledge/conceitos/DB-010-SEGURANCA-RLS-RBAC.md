---
id: DB-010
title: "Segurança de Dados: Autenticação, Autorização, RBAC e RLS"
domain: Security
category: Data Security
type: technical-concept
level: intermediate
tags:
  - seguranca
  - rls
  - rbac
  - autenticacao
  - autorizacao
keywords:
  - autenticação
  - autorização
  - least privilege
  - default deny
  - grant
  - policy
  - USING WITH CHECK
  - JWT
  - defesa em profundidade
related_concepts:
  - DB-002
  - DB-009
  - DB-011
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db010-seguranca
    resource: conceitos/DB-010-SEGURANCA-RLS-RBAC.md
    title: RLS, USING/WITH CHECK, papéis e negação tácita
  - id: db010-lab001
    resource: conceitos/LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md
    title: Grants × policies, identidade por JWT e matriz por papel
  - id: db010-transversal
    resource: conceitos/TRANSVERSAL-ARQUITETURA-CINESTREAM.md
    title: Segurança em camadas e o contorno por papel único de conexão
---

# Segurança de Dados: Autenticação, Autorização, RBAC e RLS

## Metadados

- ID: DB-010 | Categoria: 07 — Segurança de Dados
- Palavras-chave: autenticação×autorização, RBAC, RLS, grant, policy, menor privilégio, default-deny, defesa em profundidade
- Conceitos relacionados: DB-002 (PostgreSQL/DCL), DB-009 (Cloud/BaaS), DB-011 (Permissões de objeto)
- Fontes originais: `DB-010-SEGURANCA-RLS-RBAC.md`, `LAB-001` (matriz de papéis bem especificada por tabela)

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

Segurança de dados responde a duas perguntas distintas que as fontes frequentemente fundem: **quem é você?** (autenticação) e **o que você pode tocar?** (autorização). Esta página separa as duas, define RBAC e o mecanismo que as fontes especificam em detalhe — RLS no PostgreSQL — e fecha com o princípio que organiza tudo: defesa em profundidade.

## 2. Definição

**[Complementar]** **Autenticação** prova identidade (senha, token assinado/JWT, MFA). **Autorização** decide acesso a recursos/ações/lacres. **[Extraído]** No desenho das fontes, a autorização chega ao banco como *papel da sessão* derivado do token: anônimo, autenticado (dono resolvido pelo e-mail do JWT) ou administrador (claim de papel `app_metadata.role = 'admin'`).

## 3. Fundamentos

### 3.1 RBAC e menor privilégio

**[Complementar]** **RBAC** (*role-based access control*): permissões são atribuídas a **papéis**, usuários recebem papéis — revogar/expandir vira troca de papel, não caça por usuário. Princípios correlatos: **menor privilégio** (só o mínimo necessário, pelo menor tempo) e **default-deny** (sem permissão explícita, nega).

**[Extraído]** O corpus aplica os três sem nomeá-los: papéis `anon/authenticated/admin` (papel ≠ usuário), negação tácita sem policy (default-deny), escrita de dados financeiros restrita a admin (menor privilégio).

### 3.2 Grants × Policies (RLS) — as duas camadas

**[Extraído]** Grants autorizam o **comando** sobre tabela/sequência para um papel; policies autorizam **linhas**. As camadas são conjuntivas e independentes: grant sem policy é bloqueado pela RLS; policy sem grant não produz acesso. Desenho defendido nas fontes: grant relativamente amplo + policies restritivas, com o filtro fino na policy.

**[Complementar, corretivo]** Grant amplo + policy fina **não** é sinônimo de menor privilégio: é um desenho válido (simples de raciocinar) que concentra toda a proteção nas policies — qualquer `FORCE RLS`/bypass mal configurado expõe tudo. E grant/papel do PostgreSQL são ortogonais à identidade da aplicação: dono da tabela e superusuário **contornam** RLS salvo `FORCE ROW LEVEL SECURITY` — detalhe ausente das fontes.

### 3.3 RLS: USING × WITH CHECK

**[Extraído]** `USING` filtra **linhas existentes** (SELECT; linha antiga em UPDATE/DELETE); `WITH CHECK` valida **linhas resultantes** (INSERT; linha nova em UPDATE). Habilitar RLS sem policy permissiva nega tudo (default-deny). Policies permissivas múltiplas combinam por **OR**; restritivas por **AND** **[Complementar]**.

```mermaid
flowchart LR
    REQ[Acesso do cliente] --> G{GRANT do papel<br/>permite o comando?}
    G -->|não| NEGA[Nega]
    G -->|sim| P{POLICY permissiva<br/>USING/WITH CHECK passa?}
    P -->|não| NEGA
    P -->|sim| OK[Acesso à linha]
    ADM[Claim admin / dono / superuser] -. contorno se mal configurado .-> P
```

### 3.4 Identidade: JWT, claims e o risco do e-mail

**[Extraído]** Identidade do dono resolvida por `auth.jwt() ->> 'email'` comparado à linha do usuário; admin por claim de papel em `app_metadata`.

**[Complementar, corretivo]** E-mail é atributo **mutável** (e reutilizável após troca): autorizar pela igualdade de string com e-mail é frágil — o desenho robusto autoriza pelo identificador imutável do sujeito (`sub` do JWT) mapeado uma única vez a um usuário interno. Papel/admin em `app_metadata` (controlado pelo servidor) é a parte correta; fazê-lo em metadado editável pelo usuário seria a falha clássica a evitar.

## 4. Funcionamento Interno

**[Complementar]** O planner avalia policies como predicados sobre cada linha (subconsultas por linha têm custo por linha — DB-003: policy com subquery correlacionada pode transformar índice em varredura). Fluxo: conexão assume papel → comando passa pelo grant → predicados RLS filtram/validam → resultado. Auditoria de "quem leu o quê" é camada separada (logs), não vem do RLS.

## 5. Aplicações e Limitações

**[Extraído + Complementar]** RLS brilha em isolamento *por linha/tenant* direto no banco (dados pessoais/financeiros por dono; catálogo público + escrita admin) — a matriz anotada abaixo é o padrão. Limites: custo por linha em subconsultas, bypass de dono/superusuário, e — **[Interpretação]** o ponto que as fontes do corpus expõem sem teorizar — RLS não protege um caminho que **o contorna**: se a aplicação conecta com um papel único privilegiado, a camada inteira é decorativa p/ esse caminho. Autorização precisa existir **em todas** as fronteiras (banco, API, storage — DB-011).

| Dado | Anônimo | Autenticado (dono) | Admin |
|---|---|---|---|
| Catálogo público | SELECT | SELECT | tudo |
| Conta/perfil/dispositivo | — | CRUD próprio | tudo |
| Financeiro (fatura/histórico) | — | SELECT próprio | tudo |
| Visualização | — | SELECT/INSERT/UPDATE próprios | tudo |
| Tabela de apoio restrita | — | SELECT | tudo |

## 6. Ameaças Relacionadas

**[Complementar]** Injeção de SQL (a autorização do banco não salva query montada por concatenação), escalação de privilégio via claim editável, vazamento por papel único compartilhado, órfãos de permissão RR — mitigados por menor privilégio, rotação de credenciais fora de repositório **[Extraído: `.env` nunca versionado é regra explícita nas fontes]**, e teste sistemático da matriz por papel (as fontes especificam a matriz por tabela, sem suíte que a exercite).

## 7. Relação com Outros Conceitos

DB-002 (DCL/grants) · DB-009 (Auth do BaaS emite o JWT) · DB-011 (permissões de bucket/objeto são o análogo fora do banco) · DB-013 (isolamento entre tenants como partição lógica).

## 8. Resumo Técnico

Autenticar prova quem; autorizar decide o quê — por papel (RBAC), com negação por padrão e menor privilégio. No PostgreSQL, grant libera o comando e a policy (USING/WITH CHECK) filtra a linha; as duas camadas são necessárias, e nenhuma protege caminho que as contorne.

## Exercícios e perguntas de revisão

1. Grant sem policy e policy sem grant: o que acontece nos dois casos?
2. Por que autorizar por e-mail do JWT é frágil e qual o substituto?
3. RLS protege uma API que conecta como papel único privilegiado?

# Lacunas

Policies permissivas×restritivas, FORCE RLS/bypass, RLS×planner (custo) e o risco do e-mail como identidade: conhecimento complementar. A matriz por papel é extraída.

[^db010-seguranca]: USING/WITH CHECK, papéis e default-deny tácito.
[^db010-lab001]: Grants × policies e promoção por claim, em detalhe.
[^db010-transversal]: Camadas de segurança e o contorno pelo papel de conexão.
