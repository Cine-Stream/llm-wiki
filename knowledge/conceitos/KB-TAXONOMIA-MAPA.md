---
id: KB-TAX-001
title: "Taxonomia e Mapa de Conhecimento — Domínios da Base"
domain: Knowledge Base
category: Ingestão
type: taxonomy
level: intermediate
tags:
  - taxonomia
  - mapa-de-conhecimento
  - dominios
keywords:
  - domínios
  - fundamentos
  - relacional
  - nosql
  - escalabilidade
  - cache
  - cloud
  - segurança
  - objetos
  - concorrência
  - distribuídos
related_concepts:
  - KB-INV-001
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: kb-inventario-md
    resource: conceitos/KB-INVENTARIO-MD.md
    title: Inventário de fontes Markdown desta reestruturação
  - id: kb-transversal
    resource: conceitos/TRANSVERSAL-ARQUITETURA-CINESTREAM.md
    title: Mapa transversal anterior entre componentes
---

# Taxonomia e Mapa de Conhecimento

## Metadados

- ID: KB-TAX-001
- Categoria: Ingestão / Taxonomia
- Palavras-chave: domínios de conhecimento, pré-requisitos, relações entre conceitos
- Conceitos relacionados: KB-INV-001 (Inventário de fontes)
- Fontes originais: `.md` inventariados em KB-INV-001

## 1. Princípios desta organização

1. **Conceito tem uma página-mãe.** O que estava espalhado (página + glossário + transversal + LAB) foi consolidado por domínio; glossário e labs antigos permanecem como registro histórico, não como definição concorrente.
2. **Origem marcada em cada seção**: *Conhecimento extraído* (está nos `.md`), *Conhecimento complementar* (acrescido para aprofundar — nunca atribuído às fontes) e *Interpretação* (conexões construídas).
3. **Profundidade proporcional**: onde a fonte define (embedding, RLS, lost update), extrai-se e expande-se; onde só nomeia (ACID, índices, cloud), a página é majoritariamente complementar e diz isso.
4. **Cada página é recuperável sozinha**: contexto na introdução, sem "como vimos antes", com links relativos contextualizados.

## 2. Domínios e páginas

| Domínio | Página-mãe | Pré-requisitos | Ligações principais |
|---|---|---|---|
| 01 Fundamentos de BD | `DB-001` Fundamentos, modelagem e integridade | — | 02, 03, 09 |
| 02 Relacional / PostgreSQL | `DB-002` Modelo relacional, SQL e PostgreSQL | DB-001 | 07 (RLS), 09 (transações) |
| 02–03 Índices e transações | `DB-003` Índices, transações, ACID e isolamento | DB-001/002 | 04, 05, 09, 10 |
| 03 NoSQL / MongoDB | `DB-005` Bancos NoSQL e modelo documental | DB-001 | 04, 11 |
| 03 Modelagem documental | `DB-006` Embedding, referencing e validação | DB-005 | 01 (normalização), 11 |
| 04 Escalabilidade | `DB-007` Escala vertical/horizontal, replicação e sharding | DB-003, DB-005 | 05, 10 |
| 05 Performance / Cache | `DB-008` Cache e otimização de leitura | DB-003 | 04, 10 |
| 06 Cloud | `DB-009` Computação em nuvem e serviços gerenciados | 01 | 07, 08 |
| 07 Segurança | `DB-010` Segurança de dados, RBAC e RLS | DB-002, DB-009 | 02, 08 |
| 08 Object Storage | `DB-011` Armazenamento de objetos e protocolo S3 | DB-009 | 04, 07, 11 |
| 09 Concorrência | `DB-012` Concorrência, consistência e locking | DB-003 | 02, 10 |
| 10 Sistemas Distribuídos | `DB-013` Sistemas distribuídos, CAP e consistência eventual | DB-007 | 04, 05, 09 |
| 11 Transversal | `DB-014` Persistência poliglota e decisão entre modelos | DB-002, DB-005, DB-011 | todos |
| Glossário | `KB-GLOSSARIO` Glossário consolidado | — | todos |

As páginas-mãe são criadas progressivamente (commit por parte); esta tabela usa os códigos estáveis como referência textual até cada página existir como link navegável.

**Páginas já criadas:**

- [DB-001 Fundamentos, Modelagem e Integridade](./DB-001-FUNDAMENTOS-MODELAGEM-INTEGRIDADE.md)
- [DB-002 Relacional, PostgreSQL e SQL](./DB-002-RELACIONAL-POSTGRESQL-SQL.md)
- [DB-003 Índices, Transações, ACID e Isolamento](./DB-003-INDICES-TRANSACOES-ACID.md)
- [DB-005 NoSQL e Modelo Documental](./DB-005-NOSQL-MODELO-DOCUMENTAL.md)
- [DB-006 Embedding, Referencing e Validação](./DB-006-EMBEDDING-REFERENCING-VALIDACAO.md)
- [DB-007 Escalabilidade, Replicação e Sharding](./DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md)
- [DB-008 Cache e Performance](./DB-008-CACHE-PERFORMANCE.md)
- [DB-013 Sistemas Distribuídos, CAP e Consistência Eventual](./DB-013-SISTEMAS-DISTRIBUIDOS-CAP.md)
- [DB-009 Cloud e Serviços Gerenciados](./DB-009-CLOUD-SERVICOS-GERENCIADOS.md)
- [DB-010 Segurança, RBAC e RLS](./DB-010-SEGURANCA-RLS-RBAC.md)
- [DB-011 Armazenamento de Objetos e S3](./DB-011-ARMAZENAMENTO-OBJETOS-S3.md)
- [DB-012 Concorrência e Locking](./DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md)
- [DB-014 Persistência Poliglota e Decisão entre Modelos](./DB-014-PERSISTENCIA-POLIGLOTA-DECISAO.md)
- [Glossário Consolidado](./KB-GLOSSARIO-CONSOLIDADO.md)
- [Auditoria Final da Base de Conhecimento](./FINAL_KNOWLEDGE_AUDIT.md)

## 3. Mapa de relações (leitura)

```mermaid
flowchart TD
    DB1[DB-001 Fundamentos] --> DB2[DB-002 Relacional]
    DB1 --> DB5[DB-005 NoSQL/Documental]
    DB2 --> DB3[DB-003 Índices e Transações]
    DB5 --> DB6[DB-006 Embedding/Referencing]
    DB3 --> DB7[DB-007 Escalabilidade]
    DB3 --> DB8[DB-008 Cache/Performance]
    DB3 --> DB12[DB-012 Concorrência]
    DB7 --> DB13[DB-013 Distribuídos/CAP]
    DB9[DB-009 Cloud] --> DB10[DB-010 Segurança/RLS]
    DB9 --> DB11[DB-011 Object Storage]
    DB2 --> DB10
    DB10 --> DB11
    DB2 --> DB14[DB-014 Poliglota/Decisão]
    DB5 --> DB14
    DB11 --> DB14
    DB13 --> DB8
    DB13 --> DB12
```

## 4. Temas transversais nomeados (interpretação consolidada)

Extraídos como padrão repetido nos `.md`, nomeados aqui pela primeira vez:

- **Consistência adiada, não eliminada** — cache pode servir dado velho; réplica assíncrona atrasa; referência estendida congela um nome; metadado e objeto divergem. O problema muda de forma, não desaparece.
- **Cópias para otimizar leitura** — embedding, snapshot, referência estendida, cache e réplica são a mesma decisão: duplicar para ler junto/rápido, pagando propagação de atualização.
- **Fonte da verdade** — banco como verdade e cache como derivado; metadado no banco e bytes no objeto dividem a verdade; versionamento exige o cliente no protocolo.

## 5. Convenção de nomenclatura

`DB-NNN-<slug>.md` para páginas de domínio; `KB-<...>.md` para infraestrutura da base (inventário, taxonomia, glossário, auditoria). IDs estáveis no frontmatter (`id:`) independem do nome do arquivo.

# Lacunas

Domínios 01, 06 e a metade teórica de 10 são os mais carentes nas fontes — suas páginas serão predominantemente de conhecimento complementar, devidamente marcadas. Páginas-mãe são criadas por partes; até a conclusão, códigos na tabela do §2 sem link são referência planejada, não destino quebrado.

# Relações

- [Inventário de Fontes Markdown](./KB-INVENTARIO-MD.md)
- [Transversal — Arquitetura do CineStream (registro anterior)](./TRANSVERSAL-ARQUITETURA-CINESTREAM.md)

[^kb-inventario-md]: Corpus de 60 `.md` → 34 únicos, redundâncias e lacunas.
[^kb-transversal]: Mapa anterior entre PostgreSQL, MongoDB, cache, S3 e locking.
