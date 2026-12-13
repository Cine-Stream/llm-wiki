---
id: LAB-002
title: "Laboratório 02 — Modelagem Orientada a Documentos (MongoDB)"
category: Banco de Dados
type: practical-lab
description: Conversão do modelo relacional do CineStream para coleções MongoDB com embedding, referencing e $jsonSchema.
tags:
  - mongodb
  - nosql
  - modelagem-documental
  - json-schema
technologies:
  - MongoDB
  - JSON Schema
  - Extended JSON
topics:
  - Embedded Documents
  - Referencing
  - Schema Validation
source_repositories:
  - Cinestream-MongoDB
related_labs:
  - LAB-001
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório — Bloco 02 (26/08/2026)
  - id: lab02-readme
    resource: raw/MATERIAIS-LABORATORIOS/mongo-db/README.md
    title: README do Lab 02 (modelagem e ordem de criação)
  - id: lab02-val-assinantes
    resource: raw/MATERIAIS-LABORATORIOS/mongo-db/validators/assinantes.validator.json
    title: Validator de assinantes (embedding)
  - id: lab02-val-obras
    resource: raw/MATERIAIS-LABORATORIOS/mongo-db/validators/obras.validator.json
    title: Validator de obras (referências estendidas)
  - id: lab02-val-faturas
    resource: raw/MATERIAIS-LABORATORIOS/mongo-db/validators/faturas.validator.json
    title: Validator de faturas
  - id: lab02-val-visualizacoes
    resource: raw/MATERIAIS-LABORATORIOS/mongo-db/validators/visualizacoes.validator.json
    title: Validator de visualizações
  - id: lab02-data-assinantes
    resource: raw/MATERIAIS-LABORATORIOS/mongo-db/data/assinantes.json
    title: Documento-exemplo de assinante
domain: Database
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Laboratório 02 — Modelagem Orientada a Documentos (MongoDB)

## Metadados

- **ID:** LAB-002
- **Nome:** Modelagem Orientada a Documentos (NoSQL)
- **Data:** 26/08/2026 (Bloco 02 do relatório)
- **Disciplina:** Banco de Dados II
- **Projeto relacionado:** CineStream (README interno intitulado "StreamFlix" — divergência registrada no inventário)
- **Tecnologias:** MongoDB, `$jsonSchema`, Extended JSON (`$oid`, `$date`, `$numberDecimal`)
- **Repositórios:** `Cinestream-MongoDB` (cópia em `raw/MATERIAIS-LABORATORIOS/mongo-db/`)
- **Palavras-chave:** embedding, referencing, Extended References, validation level
- **Tipo de conteúdo:** Prático (modelagem + validators) / Misto
- **Situação da implementação:** *Implementado como modelagem versionada* (7 validators + 7 documentos-exemplo); sem evidência de carga em instância MongoDB real

## 1. Objetivo

Reexpressar o modelo relacional de 16 tabelas do CineStream como coleções de documentos MongoDB, justificando para cada relacionamento se ele deve ser **embutido** (*embedded document*) ou **referenciado** (*referencing*), e expressar as restrições em validadores `$jsonSchema`.[^lab02-readme][^relatorio-cinestream]

## 2. Contextualização

O LAB-001 deixou o domínio no PostgreSQL/Supabase com integridade por FKs e RLS. O LAB-002 pergunta: "e se o mesmo domínio fosse modelado para leitura por documento, sem JOINs?" A resposta versionada tem 7 coleções — menos que as 16 tabelas — porque tabelas de apoio fracas (qualidade, classificação, status) viram **enums denormalizados** e associações 1:N frequentes viram arrays embutidos.[^lab02-readme]

## 3. Fundamentação Teórica

- **Embedding:** o documento filho vive dentro do pai (ex.: `perfis[]` dentro de `assinantes`). Vantagem: leitura do agregado em 1 documento. Custo: duplicação de fatos que mudam; limite de 16 MB por documento.
- **Referencing:** apenas o `_id` (ObjectId) do documento relacionado é armazenado; exige leitura adicional (*join* na aplicação ou `$lookup`). A variante **referência estendida** guarda também um atributo-cache (ex.: 
ome`), aceitando inconsistência temporária em troca de leitura sem join.
- **Schema validation:** `$jsonSchema` do MongoDB valida escritas com `required`, `enum`, `regex` e faixas. `validationLevel: Moderate` valida só inserts/atualizações de documentos já válidos; `Strict` valida tudo; `validationAction: Error` rejeita (vs `Warn`). O README do lab indica `Error` + `Moderate|Strict`.
- **Relacional × documental:** FKs garantem integridade declarativa e permitem consultas ad-hoc por qualquer caminho; documentos otimizam um padrão de acesso conhecido e trocam a garantia por convenção de `_id` consistente.

## 4. Tecnologias Utilizadas

| Tecnologia | Uso |
|---|---|
| MongoDB | Banco documental-alvo (via Compass, segundo o README) |
| `$jsonSchema` | Restrições por coleção (`validators/`) |
| Extended JSON | Documentos-exemplo com `$oid`/`$date`/`$numberDecimal` (`data/`) |

Sem driver, ORM ou linguagem de aplicação neste lab — apenas modelagem e dados.

## 5. Arquitetura da Solução

```mermaid
erDiagram
    assinantes ||--|{ perfis_embebidos : "perfis[] embutido"
    assinantes ||--|{ dispositivos_embebidos : "dispositivos[] embutido"
    assinantes ||--|{ historico_embebido : "historico_assinatura[] com snapshot do plano"
    planos ||--o{ assinantes : "id_plano ObjectId no histórico"
    obras ||--|{ episodios_embebidos : "episodios[] embutido"
    obras }o--|{ generos : "referências estendidas (id+nome)"
    obras }o--|{ profissionais : "elenco_equipe[] (id+nome+função)"
    assinantes ||--o{ faturas : "id_assinante ObjectId"
    assinantes ||--o{ visualizacoes : "id_assinante + numero_sequencial_perfil"
    obras ||--o{ visualizacoes : "id_obra ObjectId"
```

## 6. Estrutura do Projeto

```
mongo-db/
├── README.md                     justificativas e ordem de criação
├── validators/  7 arquivos       generos, profissionais, planos, assinantes,
│                                 obras, faturas, visualizacoes (.validator.json)
└── data/        7 arquivos       1 documento-exemplo por coleção (mesmos _id fixos)
```

Ordem de criação indicada no README: `generos → profissionais → planos → assinantes → obras → faturas → visualizacoes`; banco sugerido `streamflix`; para importar, envolver o conteúdo em `[ ]`.[^lab02-readme]

> Divergência menor: o README cita a pasta `dados_exemplo/`; a pasta real versionada é `data/`.

## 7. Implementação Técnica

Contagem executada sobre os arquivos: cada `data/*.json` contém **1 documento** (7 no total), todos inter-referenciados pelos mesmos `_id` fixos — são exemplos para Compass, não uma base populada.[^lab02-data-assinantes]

| Coleção | Embutido | Referenciado / denormalizado |
|---|---|---|
| `assinantes` | `perfis[]` (classificação enum + `avatar_url`), `dispositivos[]` (`_id` próprio, MAC regex), `historico_assinatura[]` com snapshot 
ome_plano_contratado` | — |
| `planos` | — | `qualidade_resolucao` vira **enum** `SD\|FULL-HD\|4K` (era FK) |
| `obras` | `episodios[]` (
umero_temporada/capitulo`, título, duração) | `generos[]` e `elenco_equipe[]` = **referências estendidas** (`id`+nome[+função enum `ATOR\|DIRETOR`]) |
| `generos`, `profissionais` | coleções próprias simples | — |
| `faturas` | — | `status_cobranca` vira **enum** `PENDENTE\|PAGA\|ATRASADA\|ESTORNADA`; `id_assinante` ObjectId |
| `visualizacoes` | — (coleção própria: alto volume de logs) | `id_assinante`, `id_obra` (obrigatórios); `id_dispositivo` nullable; 
umero_sequencial_perfil` |

**Validators** (`$jsonSchema`): `required` por coleção; regex de CPF (`^\d{3}\.\d{3}\.\d{3}-\d{2}$`) e de MAC em `assinantes`; enums de classificação/qualidade/status/função; faixas (`max_telas ≥ 1`, `porcentagem_assistida` 0–100); tipos `objectId`/`date`/`decimal` nos campos econômicos e temporais.[^lab02-val-assinantes][^lab02-val-obras][^lab02-val-faturas][^lab02-val-visualizacoes] **Não há** nenhum `createIndex` versionado: índices além do `_id` não foram definidos.

## 8. Fluxo de Funcionamento

```mermaid
flowchart TD
    A[Aplicação/Compass insere documento] --> B{Validação $jsonSchema}
    B -->|válido| C[(Coleção)]
    B -->|inválido| D[Rejeitado - validationAction Error]
    C --> E{Leitura do agregado}
    E -->|embedding| F[1 documento: assinante + perfis + dispositivos]
    E -->|referência estendida| G[Nome já embutido; detalhe exige nova leitura por _id]
```

## 9. Exemplos de Código

Estrutura real do validator de `assinantes` (resumo fiel do arquivo):

```json
{
  "$jsonSchema": {
    "bsonType": "object",
    "required": ["nome_completo", "cpf", "email", "telefone", "conta_ativa"],
    "properties": {
      "cpf": { "pattern": "^\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}$" },
      "perfis": { "items": { "required": ["numero_sequencial", "nome_exibicao", "classificacao_maturidade"] } },
      "historico_assinatura": { "items": { "required": ["id_plano", "nome_plano_contratado", "data_inicio", "valor_cobrado"] } }
    }
  }
}
```

## 10. Configuração e Execução

MongoDB Compass (alvo declarado no README): criar o banco `streamflix`, criar cada coleção aplicando o respectivo `validators/<colecao>.validator.json` como validação (`Error`/`Moderate|Strict`), na ordem do §6, e importar `data/<colecao>.json` envolvendo o documento único em `[ ]`. Nenhum script automatiza esse processo; nenhuma instância foi verificada na auditoria.

## 11. Resultados e Evidências

- **Implementado:** 7 validators `$jsonSchema` e 7 documentos-exemplo consistentes entre si (mesmos `_id`), cobrindo embedding, referência estendida e enums denormalizados.[^lab02-val-obras][^lab02-val-faturas]
- **Documentado:** justificativas de modelagem no README e no Bloco 02 do relatório.[^relatorio-cinestream]
- **Não identificado:** carga em instância real, consultas executadas, índices secundários, benchmarks comparativos com o PostgreSQL.

## 12. Problemas e Limitações

- Integridade referencial apenas por convenção de `_id`: apagar um `genero` não impede referências pendentes em `obras.generos[]`.
- Referências estendidas duplicam 
ome`/
ome_artistico`: renomear o documento-mestre não atualiza as cópias automaticamente.
- Sem índices definidos, consultas por campos não-`_id` dependeriam de *collection scan* — o trade-off não é discutido nos arquivos.
- Apenas 1 documento por coleção: nada é comprovado sobre volume, crescimento de arrays embutidos (ex.: histórico de assinatura) ou o limite de 16 MB.

## 13. Aprendizados

A decisão embedding × referencing é uma decisão de **padrão de acesso**: o que é lido junto e muda junto tende a embedding; o que é compartilhado por muitos documentos ou cresce sem bound (visualizações) tende a coleção própria. Enums denormalizados eliminam tabelas de domínio simples, ao custo de perder FK declarativa.

## 14. Relação com Outros Laboratórios

- Mesmo domínio do LAB-001, sem RLS: a fronteira de segurança deixa de ser a policy para ser a própria aplicação/cliente com acesso ao MongoDB.
- Os enums que aqui nascem como denormalização (`status_cobranca`, qualidade, classificação) reaparecem como tabelas/enums Java no LAB-004/006 (API Spring).
- Conceito relacionado: [Modelagem MongoDB](./DB-005-NOSQL-MODELO-DOCUMENTAL.md).

## 15. Referências e Fontes

Relatório (Bloco 02), README, 7 validators e 7 documentos-exemplo listados no frontmatter (cópias locais em `raw/`).

# Lacunas

Sem evidência de instância MongoDB real, carga, índices ou medições; o material comprova a *modelagem versionada*, não o comportamento em MongoDB executando.

[^relatorio-cinestream]: Bloco 02 do relatório geral (26/08/2026).
[^lab02-readme]: Justificativas embedding × referencing, ordem de criação e uso do Compass.
[^lab02-val-assinantes]: Embedding de perfis/dispositivos/histórico e regex de CPF/MAC.
[^lab02-val-obras]: Referências estendidas e episódios embutidos.
[^lab02-val-faturas]: Enum `status_cobranca` e tipos decimal/date.
[^lab02-val-visualizacoes]: Coleção própria de logs com refs nullable.
[^lab02-data-assinantes]: Documento-exemplo único por coleção, `_id` fixos interligados.
