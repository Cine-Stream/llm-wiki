---
id: LAB-003
title: "Laboratório 03 — Escalabilidade de Banco de Dados"
category: Sistemas Distribuídos
type: theoretical-seminar
description: Seminário sobre escala de bancos de dados — escalonamento vertical/horizontal, sharding, replicação, CAP — sem implementação no CineStream.
tags:
  - escalabilidade
  - sharding
  - replicacao
  - cap
  - pooling
technologies:
  - PostgreSQL
topics:
  - Escalabilidade vertical
  - Escalabilidade horizontal
  - Sharding
  - Read replicas
  - Teorema CAP
  - Balanceamento de carga
source_repositories:
  - MATERIAIS-LABORATORIOS/slides
related_labs:
  - LAB-004
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório — Bloco 03 (09/09/2026)
  - id: lab03-slides
    resource: raw/MATERIAIS-LABORATORIOS/slides/Architecting_Scalable_Databases_PDF.pdf
    title: "Architecting Scalable Databases (15 slides, imagens)"
domain: Database
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: studied-only
---

# Laboratório 03 — Escalabilidade de Banco de Dados

## Metadados

- **ID:** LAB-003
- **Nome:** Escalabilidade de Banco de Dados
- **Data:** 09/09/2026 (Bloco 03 do relatório)
- **Disciplina:** Banco de Dados II
- **Projeto relacionado:** CineStream (sem aplicação das técnicas ao projeto)
- **Tecnologias:** nenhuma implementada; conceitos discutidos sobre PostgreSQL e sistemas distribuídos
- **Repositórios:** `MATERIAIS-LABORATORIOS/slides/` (apresentação do seminário)
- **Palavras-chave:** escalonamento vertical/horizontal, sharding, replicação, CAP, pooling, filas
- **Tipo de conteúdo:** Teórico (seminário)
- **Situação da implementação:** *Estudado* — explicitamente sem adoção dessas arquiteturas pelo CineStream

## 1. Objetivo

Compreender como bancos de dados continuam operando quando dados e/ou requisições crescem além da capacidade de uma única máquina, e quais *trade-offs* cada estratégia de escala impõe — estudando, não implementando, os mecanismos.[^relatorio-cinestream]

## 2. Contextualização

Nos labs anteriores o CineStream cabia em um único PostgreSQL (LAB-001) ou em documentos (LAB-002). O LAB-003 desloca a pergunta para "o que quebra primeiro quando isso deixa de caber?" e percorre a progressão incremental de otimizações antes de sair da máquina única: índices, *pooling* de conexões, cache, réplicas de leitura — e só então particionamento (*sharding*) e persistência poliglota.[^lab03-slides] A página de conceito [Escalabilidade](./DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md) registra o conteúdo slide a slide a partir de revisão visual.

## 3. Fundamentação Teórica

Conteúdo atribuído à apresentação (revisão visual dos 15 slides, registrada no conceito; o PDF local não tem camada de texto):

- **Progressão incremental:** otimizar antes de distribuir — índices B-tree (com custo de *write amplification*), *pooling* (PgBouncer e, no ecossistema Java, HikariCP), cache (Aside/Through/Behind), réplicas de leitura, filas (Kafka/SQS).
- **Escalonamento vertical (*scale-up*):** máquina maior (CPU/RAM/SSD). Simples, com teto físico e de custo.
- **Escalonamento horizontal (*scale-out*):** mais nós; exige particionar os dados ou replicá-los.
- **Replicação:** cópias do dataset em vários nós. Síncrona = mais consistência, mais latência de escrita; assíncrona = escritas rápidas, risco de divergência/leitura defasada. *Read replicas* atendem leituras e aliviam o primário.
- **Sharding:** cada nó guarda uma **fatia** dos dados. Estratégias de partição: *range*, *hash*, *directory-based* e *consistent hashing*; problemas clássicos: *hot shard* (desequilíbrio) e necessidade de *salting* para dispersar chaves quentes.
- **Teorema CAP:** em partição de rede, um sistema distribuído escolhe consistência (CP) ou disponibilidade (AP). Sistemas de nó único não enfrentam a escolha da mesma forma.
- **Persistência poliglota:** usar bancos diferentes para padrões de acesso diferentes (relacional × documental × objetos — ponte direta com LAB-002 e LAB-005).

## 4. Tecnologias Utilizadas

Nenhuma tecnologia foi implantada no CineStream neste lab. As ferramentas citadas no seminário (PgBouncer, HikariCP, Kafka, SQS) são **referências teóricas**. No estado atual do projeto, o único elemento dessa lista presente no código é o pool HikariCP padrão do Spring Boot (pool de 5 conexões, `application.properties`) — configuração default da API, não uma entrega do LAB-003.

## 5. Arquitetura da Solução

Não há solução implantada. O diagrama abaixo representa apenas o *conceito* estudado de escala horizontal com sharding e réplicas — **não** uma arquitetura do CineStream:

```mermaid
flowchart LR
    LB[Balanceador de carga] --> N1[ Nó 1 - shard A + réplica]
    LB --> N2[ Nó 2 - shard B + réplica]
    LB --> N3[ Nó N - shard N + réplica]
    N1 -. replicação entre shards? .-> N2
    note["Conceito do seminário — NÃO implementado no CineStream"]
```

## 6. Estrutura do Projeto

```
MATERIAIS-LABORATORIOS/slides/
└── Architecting_Scalable_Databases_PDF.pdf   15 páginas, só imagens (0 streams de texto)
```

## 7. Implementação Técnica

**Inexistente por desenho do lab.** Verificação nos demais repositórios confirma: nenhum DDL cria índice secundário além de PK/UNIQUE; não há configuração de réplicas, sharding, PgBouncer ou balanceador; a API usa um único PostgreSQL (`DB_URL`). O que existe de tangível é a apresentação e o Bloco 03 do relatório.[^lab03-slides][^relatorio-cinestream]

## 8. Fluxo de Funcionamento

Não aplicável (sem implementação). Como *fluxo conceitual* de escrita/leitura em réplica assíncrona estudada: escrita vai ao primário, replicação propaga ao secundário, leituras podem ser servidas pelo secundário com possível defasagem — nenhum desses passos ocorre no CineStream atual.

## 9. Exemplos de Código

Nenhum código produzido neste lab. O fato verificável mais próximo está na API (fora do escopo do LAB-003): `spring.datasource.hikari.maximum-pool-size=5` e `spring.jpa.hibernate.ddl-auto=validate` em `application.properties` — defaults do Spring Boot, sem relação de entrega com o seminário.

## 10. Configuração e Execução

Não aplicável. Reproduzir o *estudo* significa ler a apresentação e o Bloco 03 do relatório.

## 11. Resultados e Evidências

- **Estudado:** conteúdo dos 15 slides e o Bloco 03 do relatório, com a ressalva explícita de não adoção pelo projeto.[^relatorio-cinestream]
- **Implementado:** nada atribuível a este lab nos repositórios.
- **Métricas:** nenhuma.

## 12. Problemas e Limitações

- O PDF dos slides é somente imagens (36 objetos de imagem, 0 de texto): o conteúdo só é recuperável por revisão visual, não por extração — limitação já registrada na wiki e no log.
- A fronteira entre "estudado" e "implementado" é fácil de perder: por isso esta página e o conceito [Escalabilidade](./DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md) marcam o lab como *studied-only*.

## 13. Aprendizados

Escala é uma progressão de *trade-offs*, não uma troca de produto: primeiro índices/pool/cache no nó único; réplicas e sharding só quando a escrita ou o volume exigem — e cada passo cobra em consistência, operação ou custo (CAP).

## 14. Relação com Outros Laboratórios

- **LAB-004** é a continuação prática parcial: cache (um dos degraus da progressão) foi de fato implementado na API, ainda que em nó único.
- **LAB-006** trata do outro eixo — *consistência sob concorrência* em nó único (`@Version`), não escala distribuída. "Alta disponibilidade" do título do Bloco 06 não corresponde às técnicas deste lab.

## 15. Referências e Fontes

Relatório (Bloco 03) e apresentação `Architecting_Scalable_Databases_PDF.pdf`. Conceito relacionado: [Escalabilidade](./DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md).

# Lacunas

Conteúdo dos slides acessível apenas por revisão visual (sem camada de texto); nenhuma técnica comprovada em execução no CineStream; nenhum benchmark de escala.

[^relatorio-cinestream]: Bloco 03 do relatório geral (09/09/2026).
[^lab03-slides]: Apresentação de 15 slides em imagem; conteúdo atribuído via revisão visual registrada no conceito de escalabilidade.
