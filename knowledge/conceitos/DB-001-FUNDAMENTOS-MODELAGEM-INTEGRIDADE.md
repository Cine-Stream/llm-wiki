---
id: DB-001
title: "Fundamentos de Banco de Dados, Modelagem e Integridade"
domain: Database
category: Database Fundamentals
type: technical-concept
level: intermediate
tags:
  - fundamentos
  - modelagem
  - integridade-referencial
  - normalizacao
keywords:
  - SGBD
  - modelo conceitual
  - modelo lógico
  - modelo físico
  - cardinalidade
  - chave primária
  - chave estrangeira
  - histórico temporal
related_concepts:
  - DB-002
  - DB-003
  - DB-005
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db001-inventario
    resource: conceitos/KB-INVENTARIO-MD.md
    title: Inventário das fontes Markdown (conceitos extraídos dos READMEs)
  - id: db001-transversal
    resource: conceitos/TRANSVERSAL-ARQUITETURA-CINESTREAM.md
    title: Comparações PostgreSQL × MongoDB do mesmo domínio
  - id: db001-lab002
    resource: conceitos/LAB-002-MODELAGEM-MONGODB.md
    title: Fundamentação de modelagem documental (contraste)
---

# Fundamentos de Banco de Dados, Modelagem e Integridade

## Metadados

- ID: DB-001 | Categoria: 01 — Fundamentos de Banco de Dados
- Palavras-chave: SGBD, modelagem conceitual/lógica/física, cardinalidade, PK/FK, integridade referencial, normalização, desnormalização
- Conceitos relacionados: DB-002 (Relacional), DB-003 (Índices e Transações), DB-005 (NoSQL)
- Fontes originais: READMEs de `cinestream-db` e `CineStreamBD-II` (via KB-INV-001)

> **Convenções de origem desta página:** **[Extraído]** = afirmação presente nos Markdown de origem. **[Complementar]** = aprofundamento adicionado nesta base, não atribuído às fontes. **[Interpretação]** = conexão construída entre materiais.

## 1. Introdução

Um banco de dados não é "uma pasta de arquivos": é um sistema — o **SGBD** — que impõe estrutura (schema), regras de integridade e acesso concorrente sobre dados persistidos, liberando a aplicação de reinventar essas garantias a cada programa. Toda a modelagem que aparece nos materiais (tabelas de streaming 1:N e N:N, histórico temporal de assinatura, domínios pequenos como qualidade/status) é uma aplicação destes fundamentos.

## 2. Definição

**[Extraído]** Os READMEs descrevem o domínio como um *minimundo* de streaming — assinantes, planos, perfis, obras, episódios por temporada, dispositivos, visualizações e faturas mensais — modelado em tabelas com "chaves primárias, chaves estrangeiras, restrições de integridade e regras de negócio via `CHECK`", incluindo tabelas associativas para relacionamentos muitos-para-muitos e um histórico de assinaturas porque "um assinante pode trocar de plano ao longo do tempo".

**[Complementar]** Definições precisas que as fontes pressupõem:

- **SGBD (DBMS):** software que gerencia armazenamento, consultas, transações, segurança e recuperação; o programador declara *o que* quer (SQL declarativo), o SGBD decide *como* executar.
- **Dado × metadado × schema:** o schema é a descrição (tipos, restrições) aplicada a todas as linhas; metadados são dados sobre os dados (catálogo do SGBD).
- **Persistência:** dado sobrevive à queda do processo — é o que distingue um banco de uma estrutura em memória.

## 3. Contexto e Motivação

**[Complementar]** Antes dos SGBDs, cada aplicação formatava seus próprios arquivos: sem integridade declarativa, sem concorrência controlada e sem consulta ad-hoc. O modelo relacional (Codd, 1970) venceu por dar três coisas ao mesmo tempo: (1) **independência de dados** — a aplicação não depende da organização física; (2) **integridade declarativa** — as regras vivem no banco, não espalhadas no código; (3) **linguagem única** (SQL) para definir e consultar.

## 4. Fundamentos Teóricos

### 4.1 Os três níveis de modelagem

**[Extraído]** Os READMEs nomeiam "Esquema Conceitual" e "Esquema Relacional" (diagramas brModelo) e listam "modelagem entidade-relacionamento, normalização e implementação do esquema em SQL" — sem definir nenhum dos três.

**[Complementar]**

| Nível | Pergunta que responde | Artefato típico |
|---|---|---|
| Conceitual | *O que existe* no domínio? (entidades, atributos, relacionamentos, cardinalidades) | Diagrama ER |
| Lógico | *Como* isso vira tabelas? (PKs, FKs, tipos, restrições) | Esquema relacional |
| Físico | *Como* o SGBD armazena e acessa? (índices, particionamento, parâmetros) | DDL + índices (DB-003, DB-007) |

Confundir os níveis é erro comum: cardinalidade é decisão conceitual; a tabela associativa que a realiza é decisão lógica; o índice sobre a FK é decisão física.

### 4.2 Cardinalidades e relacionamentos

**[Extraído]** Do minimundo: assinante 1:N perfis/dispositivos/faturas; obra N:N gênero e N:N profissional via tabelas associativas; episódio como dependente da obra (temporada/capítulo).

**[Complementar]** Cardinalidade (1:1, 1:N, N:N) descreve quantas instâncias de um lado podem se associar a uma do outro. Regras práticas:

- **1:N** vira FK no lado "N".
- **N:N** exige **tabela associativa** (entidade junction) com FKs para os dois lados — e a PK costuma ser o par delas; atributos do relacionamento (ex.: função do profissional) moram na associativa.
- **Entidade fraca/dependente** (episódio, perfil): sua identidade **inclui** a do dono — PK composta (no projeto: `(id_obra, temporada, capítulo)`, `(id_assinante, numero_sequencial)`). **[Extraído]** Os READMEs mostram exatamente esse desenho nas PKs compostas.
- **Histórico temporal:** quando a mesma associação muda com o tempo (assinante×plano), o desenho correto não é sobrescrever — é uma entidade histórica com data (`historico_assinatura` com `data_inicio`, valores cobrados), **[Extraído]** presente nos dois modelos (tabela no relacional; array embutido no documental).

### 4.3 Chaves e integridade referencial

**[Complementar]** (as fontes citam PK/FK/CHECK sem definir)

- **Chave primária (PK):** identificador único e não-nulo da linha. Pode ser surrogada (`IDENTITY`) ou natural/composta.
- **Chave estrangeira (FK):** referência declarada a uma PK; o SGBD passa a **rejeitar** inserções órfãs e governa deleções por ação referencial (`CASCADE`, `RESTRICT`, `SET NULL` — todas aparecem no DDL de origem).
- **`UNIQUE`:** unicidade além da PK (ex.: `cpf`, `email`, `endereco_mac` — **[Extraído]** no schema descrito nos READMEs).
- **`CHECK`:** restrição de domínio por linha (ex.: status ∈ {paga, pendente…}, percentual 0–100, função ∈ {ATOR, DIRETOR}).
- **`NOT NULL`, `DEFAULT`:** presença obrigatória e valor padrão.

**[Interpretação]** A tríade PK/FK/CHECK transforma integridade de *convenção da aplicação* em *propriedade do banco*: qualquer escritor — aplicação, script, outra ferramenta — é barrado do mesmo jeito. É esse contraste que o modelo documental (DB-006) abandona deliberadamente.

### 4.4 Normalização e desnormalização

**[Complementar]** (a palavra "normalização" aparece uma vez nas fontes, sem definição — por isso esta seção é complementar)

**Normalização** é o processo de decompor relações para eliminar redundância e anomalias de atualização/inserção/remoção, guiado pelas formas normais (1FN: atomicidade; 2FN/3FN: dependência funcional sem transitivas; BCNF). O preço é mais tabelas e mais JOINs na leitura.

**Desnormalização** é o movimento inverso, deliberado: duplicar ou pré-computar para baratear uma leitura conhecida, **aceitando** o custo de propagar a mudança e o risco de inconsistência. **[Extraído]** O corpus usa a palavra num caso específico — enum de status denormalizado nas faturas documentais — e em snapshots (nome do plano copiado no histórico). **[Interpretação]** Enum no lugar de tabela de domínio não é desnormalização no sentido clássico: é *substituição* de uma relação pequena por um domínio enumerado — o relacional expressa o mesmo com `CHECK`/tipo, como o próprio corpus relacional faz.

## 5. Funcionamento Interno

**[Complementar]** Um SGBD relacional executa quatro subsistemas sobre o mesmo dado: (1) **parser/otimizador** — SQL vira plano de execução (DB-003); (2) **armazenamento** — páginas/blocos, heap e índices; (3) **transações** — atomicidade, isolamento e durabilidade (DB-003/DB-012); (4) **concorrência/recuperação** — MVCC, WAL e checkpoint. A modelagem (lógico) define o que as restrições verificam; é nos subsistemas (3) e (4) que "integridade" deixa de ser regra escrita e vira comportamento sob falha.

## 6. Vantagens e Limitações

**[Complementar]** Vantagens do desenho relacional bem modelado: integridade imposta uma única vez; consultas ad-hoc por qualquer caminho; evolução de schema governada por restrições. Limitações: JOINs custam quando o padrão de leitura é sempre o agregado inteiro (motivação do DB-005); normalização em excesso pode penalizar leituras dominantes — daí a desnormalização *deliberada e localizada*, nunca acidental.

## 7. Exemplos

**[Extraído, como padrão didático]** As três formas de tratar um domínio pequeno e fixo (qualidade SD/FULL-HD/4K) no corpus: tabela de domínio com CHECK; enum/check no relacional; campo enum no documental — o mesmo conceito, três mecanismos, ver DB-014.

## 8. Relação com Outros Conceitos

- DB-002 implementa estes fundamentos em SQL/PostgreSQL (DDL, joins, views).
- DB-005 troca FK/integridade declarativa por convenção de `_id` + validação de schema.
- DB-003 depende daqui para índices (estrutura física) e transações (garantias).

## 9. Resumo Técnico

Modelar é decidir, em três níveis (conceitual → lógico → físico), entidades, cardinalidades e restrições; PK/FK/UNIQUE/CHECK tornam a integridade automática e única; normalizar protege contra anomalias, desnormalizar troca consistência por velocidade de leitura — sempre como decisão explícita.

## 10. Referências

Fontes `.md` em KB-INV-001 §§3.1–3.2. Complementar: fundamentos clássicos de modelagem relacional (Codd; Elmasri/Navathe) — não atribuído às fontes do corpus.

## Exercícios e perguntas de revisão

1. Por que histórico de assinatura é entidade própria, e não coluna "plano atual" no assinante?
2. Qual a diferença entre decidir a cardinalidade (conceitual) e criar a tabela associativa (lógico)?
3. Quando um CHECK resolve um domínio e quando ele deveria virar tabela?

# Lacunas

As fontes nomeiam normalização, PK/FK e CHECK sem definir; §§4.3–4.4 são conhecimento complementar. O desenho do minimundo (entidades/cards) é extraído; a hierarquia conceitual→lógico→físico é complementar.

[^db001-inventario]: Corpus `.md`, deduplicação e o que cada grupo de fontes afirma.
[^db001-transversal]: Mesmo domínio modelado em PostgreSQL e MongoDB.
[^db001-lab002]: Contraste relacional × documental e perda da FK declarativa.
