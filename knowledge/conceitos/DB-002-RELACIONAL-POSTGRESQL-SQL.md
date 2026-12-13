---
id: DB-002
title: "Banco de Dados Relacional, PostgreSQL e SQL"
domain: Database
category: Relational Databases
type: technical-concept
level: intermediate
tags:
  - postgresql
  - sql
  - ddl
  - joins
  - views
keywords:
  - modelo relacional
  - DDL DML DCL TCL
  - JOIN
  - subconsulta
  - view
  - stored procedure
  - trigger
  - query planner
  - EXPLAIN
related_concepts:
  - DB-001
  - DB-003
  - DB-010
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db002-inventario
    resource: conceitos/KB-INVENTARIO-MD.md
    title: Conceitos extraídos dos READMEs relacionais e de políticas
  - id: db002-seguranca
    resource: conceitos/DB-010-SEGURANCA-RLS-RBAC.md
    title: RLS, USING/WITH CHECK e papéis no PostgreSQL
  - id: db002-lab001
    resource: conceitos/LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md
    title: Grants × policies como camadas independentes
---

# Banco de Dados Relacional, PostgreSQL e SQL

## Metadados

- ID: DB-002 | Categoria: 02 — Banco de Dados Relacionais
- Palavras-chave: PostgreSQL, SQL, DDL/DML/DCL/TCL, JOIN, subconsulta, view, planner, EXPLAIN
- Conceitos relacionados: DB-001 (Fundamentos), DB-003 (Índices/Transações), DB-010 (Segurança/RLS)
- Fontes originais: READMEs relacionais e `DB-010-SEGURANCA-RLS-RBAC.md`

> **[Extraído]** = nos `.md` de origem. **[Complementar]** = aprofundamento desta base. **[Interpretação]** = conexão construída.

## 1. Introdução

O modelo relacional representa dados como **relações** (conjuntos de tuplas sobre domínios tipados) e manipula essas relações com operadores relacionais — seleção, projeção, junção — expressos em SQL. O PostgreSQL é a implementação de referência aberta desse modelo, com extensões que o corpus usa (RLS, tipos ricos). Esta página cobre o modelo e a linguagem; DB-001 cobre a modelagem; DB-003 cobre índices e transações.

## 2. Definição

**[Extraído]** O corpus trata o PostgreSQL como banco de 16 tabelas com PKs/FKs/CHECKs e tabelas associativas para N:N, hospedado como serviço (Neon no projeto inicial; Supabase depois — ver DB-009).

**[Complementar]** Diferenças para memorizar: tabela **não é conjunto** em SQL (admite linhas duplicadas salvo PK/UNIQUE); `NULL` é valor desconhecido com lógica ternária (`NULL = NULL` é desconhecido, não verdadeiro) — fonte clássica de erros com `NOT IN` e comparações.

## 3. A linguagem SQL em quatro famílias

**[Complementar]** (as fontes usam SQL sem classificar; a taxonomia é padrão):

| Família | Comandos | Efeito |
|---|---|---|
| **DDL** | `CREATE/ALTER/DROP TABLE`, `CREATE INDEX` | Define schema e restrições |
| **DML** | `SELECT/INSERT/UPDATE/DELETE` | Consulta e manipula linhas |
| **DCL** | `GRANT/REVOKE` | Privilégios por papel (ver DB-010: grant × policy) |
| **TCL** | `BEGIN/COMMIT/ROLLBACK/SAVEPOINT` | Transações (DB-003) |

## 4. Consultas: joins, subconsultas, views

**[Complementar]**

- **JOIN** combina linhas de duas relações por uma condição (tipicamente FK=PK). Tipos: `INNER` (só pares), `LEFT/RIGHT` (preserva um lado, completa com `NULL`), `FULL`, `CROSS` (produto cartesiano), `SELF` (tabela consigo). O custo cresce com o tamanho dos lados sem índice de apoio (DB-003).
- **Subconsultas**: escalar (um valor), de linha, ou correlacionada (referência à query externa — a forma do padrão RLS de dono descrita nas fontes: `id IN (SELECT ... WHERE email = ...)`).
- **Views**: relações virtuais nomeadas sobre uma query — reuso, simplificação e, combinadas a grants/RLS, uma fronteira de exposição. View materializada troca atualidade por pré-cálculo (parente conceitual do cache, DB-008).

```mermaid
flowchart LR
    Q[Query SQL] --> P[Parser]
    P --> PL[Query Planner<br/>escolhe plano por custo]
    PL --> E[Executor]
    E -->|usa| IX[(Índices)]
    E -->|lê/escreve| HP[(Heap/páginas)]
    E -. EXPLAIN mostra o plano .-> DEV[Desenvolvedor]
```

## 5. Objetos programáveis: procedures e triggers

**[Complementar]** *Stored procedures/functions* executam lógica no servidor (transação própria ou da chamada); *triggers* disparam em DML por linha/instrução. São poderosos para regras centralizadas — e o lugar errado para regra de negócio complexa que a aplicação também implementa (duas verdades). **[Extraído]** O corpus **não** usa nenhum dos dois: as regras vivem em CHECK/FK (banco) e nas policies (DB-010) — escolha coerente com a ideia de integridade declarativa (DB-001).

## 6. PostgreSQL: o que o diferencia

**[Complementar]**

- **MVCC**: cada transação enxerga um snapshot; leitores não bloqueiam escritores (detalhe em DB-003/DB-012).
- **Tipos ricos**: arrays, JSONB (documento *dentro* do relacional — ponte para DB-005), intervalos, `uuid`, enums tipados, tipos monetários exatos.
- **Índices além de B-tree**: hash, GiST/GiN (busca textual/JSON), BRIN; parciais e de expressão (DB-003).
- **Extensibilidade** (tipos/operadores/funções de janela/agregação `FILTER`), **RLS nativo** (DB-010) e ecossistema de hospedagem gerenciada (DB-009).

## 7. Planner, EXPLAIN e otimização

**[Complementar]** O *planner* estima custo (páginas/registros tocados) de planos candidatos — ordem de joins, varredura sequencial × índice — usando estatísticas do catálogo (`ANALYZE`). `EXPLAIN` mostra o plano estimado; `EXPLAIN ANALYZE` executa e mostra tempos reais e linhas por nó. Leitura prática: `Seq Scan` em tabela grande com filtro seletivo = índice ausente ou estatística velha; custo estimado muito diferente do real = estatística/distribuição mal estimada. Otimizar consulta = ajustar modelo (DB-001), índice (DB-003) ou query — nessa ordem de custo de manutenção.

## 8. Aplicações, vantagens e limitações

**[Complementar]** O relacional vence quando: integridade multi-entidade é requisito, consultas são ad-hoc/imprevisíveis, transações complexas importam. Perde (relativamente) quando o padrão de leitura é sempre o agregado inteiro e cresce sem bound — é a fronteira que DB-005 e DB-014 exploram. **[Extraído]** As fontes registram os dois lados sem medir: FKs com integridade declarativa de um lado; ausência de índices além de PK/UNIQUE do outro (lacuna que DB-003 trata).

## 9. Relação com Outros Conceitos

DB-001 (modelagem que gera o schema) · DB-003 (índices/transações que fazem o schema performar) · DB-010 (grants/RLS como DCL avançado) · DB-005 (JSONB como ponte relacional↔documental).

## 10. Resumo Técnico

Relacional = relações + restrições declarativas + SQL declarativo executado por um planner custeado; PostgreSQL adiciona MVCC, tipos ricos e RLS; `EXPLAIN` fecha o ciclo entre o modelo escrito e o plano executado.

## Exercícios e perguntas de revisão

1. Escreva a consulta dos assinantes ativos com suas faturas em atraso (qual join, qual predicado?).
2. O que EXPLAIN ANALYZE mostra que EXPLAIN não mostra?
3. View materializada é cache? Compare com DB-008.

# Lacunas

Views/procedures/triggers/planner são conhecimento complementar (ausentes das fontes). O uso de RLS/grants é extraído e desenvolvido em DB-010.

[^db002-inventario]: O que os READMEs afirmam sobre o modelo relacional e políticas.
[^db002-seguranca]: `USING`/`WITH CHECK`, papéis e negação por ausência de policy.
[^db002-lab001]: Grants e policies como camadas conjuntivas e independentes.
