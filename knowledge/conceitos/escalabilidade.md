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
  - id: escalabilidade-apresentacao
    resource: "https://drive.google.com/file/d/1WrO4jnvnLvXrB6NxQxoLAz8bCc4MqJUj/view?usp=sharing"
    title: Apresentação — A Engenharia da Escalabilidade
---

# Visão geral

O terceiro laboratório foi um seminário sobre estratégias de escalabilidade de bancos de dados. A apresentação vinculada tem 15 slides e aborda uma sequência de decisões incrementais, dos ajustes locais até sistemas distribuídos.[^relatorio-cinestream][^escalabilidade-apresentacao]

# Conceitos registrados

O relatório cita os temas abaixo; a apresentação acrescenta recortes e trade-offs:

- Escalabilidade vertical, ou scale-up.
- Escalabilidade horizontal, ou scale-out.
- Sharding.
- Read Replicas.
- Teorema CAP.
- Balanceamento de carga.

A apresentação foi realizada pela equipe em 09/09/2026.

## Conteúdo da apresentação

- **Sequência incremental:** índices e otimização de consultas, cache, réplicas de leitura, filas assíncronas e, como último recurso, sharding. A apresentação recomenda orientar essa progressão por métricas e considerar custo, reversibilidade e ganho.[^escalabilidade-apresentacao]
- **Otimização local:** índices B-tree, com alerta para write amplification; pooling de conexões com exemplos PgBouncer e HikariCP.[^escalabilidade-apresentacao]
- **Cache:** comparação entre Cache-Aside, Write-Through e Write-Behind. A apresentação destaca que alta taxa de mutação pode anular o ganho e que invalidação por TTL, eventos ou abordagem híbrida continua difícil; Write-Behind pode perder dados se a escrita assíncrona falhar.[^escalabilidade-apresentacao]
- **Réplicas:** escrita no primário e leitura em secundários; a apresentação compara replicação síncrona (RPO=0 no desenho, com maior latência) e assíncrona (exemplo de lag de 10–100 ms), incluindo riscos de consistência eventual e de quebrar read-your-writes.[^escalabilidade-apresentacao]
- **Processamento assíncrono:** desacoplar tarefas pesadas do caminho crítico por eventos e filas, com Kafka/SQS como exemplos de tecnologias.[^escalabilidade-apresentacao]
- **Particionamento e sharding:** diferencia divisão lógica no mesmo servidor — em que partition pruning pode reduzir I/O — de distribuição física entre nós, que aumenta a complexidade de roteamento. Compara range (bom para consultas por intervalo, sujeito a chaves quentes), hash (distribuição uniforme, mas ruim para intervalos), directory-based (mapa externo) e consistent hashing (movimentação mais granular ao adicionar nós).[^escalabilidade-apresentacao]
- **Hot shard:** a apresentação sugere salting da chave, divisão do shard e cache para aliviar uma chave excessivamente requisitada; alerta que consultas cross-shard podem exigir scatter/gather e complicar garantias transacionais.[^escalabilidade-apresentacao]
- **Persistência poliglota:** associa OLTP a PostgreSQL/MySQL, sessões/cache a Redis, busca textual a Elasticsearch e analytics a ClickHouse, cada um como exemplo para padrões de carga distintos — não como componentes confirmados do CineStream.[^escalabilidade-apresentacao]
- **Consistência distribuída:** apresenta CAP como trade-off durante partições de rede e contrapõe garantias ACID a propriedades BASE como disponibilidade, estado flexível e consistência eventual. A escolha depende do comportamento exigido pelo domínio, não de uma preferência universal.[^escalabilidade-apresentacao]

# Contexto técnico complementar

Scale-up aumenta recursos de um único servidor. Scale-out distribui carga e dados por vários servidores. Read replicas podem reduzir pressão de leitura, mas precisam considerar replicação e consistência. Sharding distribui dados por uma chave de particionamento e adiciona complexidade operacional.

Teorema CAP é um modelo de trade-off em sistemas distribuídos: diante de uma partição, a prioridade entre consistência e disponibilidade pode orientar o projeto.

# Lacunas

O relatório e a apresentação documentam pesquisa e seminário, não a adoção dessas arquiteturas pelo CineStream. A apresentação foi obtida como PDF, mas seus slides são imagens sem camada de texto; os 15 slides foram revisados visualmente. Não foram localizados, nas fontes consultadas, benchmarks ou resultados operacionais do CineStream para essas técnicas.

# Relações

- [Cache-Aside](./cache-aside.md)
- [Concorrência e locking otimista](./concorrencia-optimistic-locking.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
[^escalabilidade-apresentacao]: Apresentação vinculada no relatório, visualmente revisada: 15 slides sobre índices, pooling, cache, replicação, filas, particionamento, sharding, CAP e poliglota.

# Documento principal do laboratório

- [LAB-003-ESCALABILIDADE.md](./LAB-003-ESCALABILIDADE.md)

