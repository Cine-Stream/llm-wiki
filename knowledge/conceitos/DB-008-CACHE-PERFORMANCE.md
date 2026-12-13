---
id: DB-008
title: "Cache e Otimização de Performance: Latência, Hit/Miss e Invalidação"
domain: Database
category: Performance
type: technical-concept
level: intermediate
tags:
  - cache
  - cache-aside
  - latencia
  - ttl
keywords:
  - cache-aside
  - read-through
  - write-through
  - write-behind
  - hit miss
  - invalidação
  - stampede
  - throughput
  - gargalo
related_concepts:
  - DB-003
  - DB-007
  - DB-013
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db008-cache
    resource: conceitos/DB-008-CACHE-PERFORMANCE.md
    title: Fluxo hit/miss, invalidação total e TTL
  - id: db008-escalabilidade
    resource: conceitos/DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md
    title: Aside × Through × Behind e invalidação por TTL/eventos
  - id: db008-lab004
    resource: conceitos/LAB-004-CACHING.md
    title: Janela stale do clear assíncrono e limites do padrão
---

# Cache e Otimização de Performance: Latência, Hit/Miss e Invalidação

## Metadados

- ID: DB-008 | Categoria: 05 — Performance e Otimização
- Palavras-chave: latência, throughput, cache-aside/read-through/write-through/write-behind, hit/miss, TTL, invalidação, stampede
- Conceitos relacionados: DB-003 (Índices), DB-007 (Escalabilidade), DB-013 (Distribuídos)
- Fontes originais: `DB-008-CACHE-PERFORMANCE.md`, `DB-007-ESCALABILIDADE-REPLICACAO-SHARDING.md`

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

Cache é uma cópia descartável entre o consumidor e a fonte da verdade, comprada com o único propósito de transformar leituras repetidas e caras em leituras locais rápidas. Este capítulo define o vocabulário (latência, throughput, hit/miss), as quatro estratégias canônicas e o problema que nenhuma resolve de graça: **invalidação**.

## 2. Definição

**[Extraído]** Fluxo canônico do *cache-aside*: ① a aplicação verifica o cache; ② em *hit*, responde direto; ③ em *miss*, consulta o banco, grava o resultado no cache e responde. O cache é subordinado: a fonte da verdade é o banco.

**[Complementar]** Conceitos de medida que as fontes pressupõem: **latência** = tempo de uma operação (cauda importa: p95/p99); **throughput** = operações/tempo sob carga; **taxa de hit** = fração servida pelo cache — abaixo dela, o cache adiciona custo (rede, invalidação) sem benefício. Medição pontual de um ambiente não é benchmark universal **[Extraído, ressalva das próprias fontes]**.

## 3. Fundamentos: as quatro estratégias

**[Extraído]** A comparação Aside × Write-Through × Write-Behind aparece no corpus; **[Complementar]** o quadro completo com Read-Through e os custos:

| Estratégia | Leitura | Escrita | Custo característico |
|---|---|---|---|
| **Cache-Aside** | App consulta cache; miss → banco → popula | App invalida/atualiza o cache | Janela stale invalidação×repopulação (race) |
| **Read-Through** | Cache consulta a fonte no miss | Idem aside | Fornecedor do cache acoplado à fonte |
| **Write-Through** | Cache na frente | Escreve cache **e** banco síncrono | Latência de escrita maior; cache sempre fresco |
| **Write-Behind** | Cache na frente | Escreve no cache; banco depois (assíncrono) | Perda se cair antes do flush; janela de durabilidade |

**[Complementar]** Write-Behind "pode perder dados" não só por erro explícito: queda do processo/nó de cache antes do flush perde silenciosamente — é durabilidade deliberadamente trocada por velocidade de escrita.

## 4. Funcionamento Interno

```mermaid
sequenceDiagram
    participant App
    participant C as Cache
    participant DB as Banco (fonte da verdade)
    App->>C: ler chave
    alt hit
        C-->>App: valor (sem tocar o banco)
    else miss
        App->>DB: consultar
        DB-->>App: resultado
        App->>C: gravar com TTL
        C-->>App: ok
    end
    Note over App,C: escrita: invalidar no banco+cache<br/>clear pode ser assíncrono → janela stale
```

**[Extraído]** TTL (tempo de vida) limita a janela de inconsistência mesmo quando uma invalidação escapa; **[Complementar]** TTL é *expiração preguiçosa*, não garantia de atualidade dentro da janela.

## 5. Problemas Clássicos

**[Complementar]** (as fontes reconhecem apenas o clear assíncrono):

- **Corrida invalidação×repopulação:** leitura lenta lê o valor antigo, a escrita invalida, a leitura grava o valor velho depois — dado ressuscitado até o TTL.
- **Cache stampede (thundering herd):** chave quente expira; centenas de requisições caem no banco ao mesmo tempo. Mitigação: *single-flight* (um reconstrói, demais esperam), trava distribuída, *stale-while-revalidate*.
- **Penetração:** chaves inexistentes consultadas repetidamente nunca entram no cache (ou entram "não existe") — cache negativo com TTL curto.
- **Expulsão:** sob pressão de memória, políticas (LRU/LFU) decidem o que sai; projeto de chave (tenant:recurso:id) evita colisões e facilita invalidação seletiva.
- **Múltiplos nós:** cache local de cada instância invalida de forma divergente — invalidação distribuída vira problema de mensageria (DB-013).

## 6. Aplicações e Trade-offs

**[Extraído]** cachear a consulta repetida e custosa (listagem) vale; **[Complementar]** a conta é: custo evitado × taxa de hit × repetição **>** custo de invalidação + risco de stale que o domínio tolera. Alta mutação anula o ganho **[Extraído]**. CDN/cache de navegador são o mesmo padrão em outra camada (borda), com TTL por `Cache-Control`.

## 7. Comparações

Cache (DB-008) × índice (DB-003) × réplica de leitura (DB-007): índice acelera *encontrar* no banco; cache evita *ir* ao banco; réplica distribui *onde* ler. Ordem de adoção é a progressão do DB-007 — cache antes de otimizar a query trata sintoma.

## 8. Relação com Outros Conceitos

DB-003 (índices/phantom) · DB-007 (degrau 3) · DB-013 (invalidação distribuída, consistência eventual) · DB-006 (referência estendida é cache com nome documental).

## 9. Resumo Técnico

Cache compra latência de leitura com trabalho de invalidação; as quatro estratégias diferem em quem busca, quem escreve e quando a cópia pode estar velha — e o TTL limita, mas nunca elimina, a janela de inconsistência.

## Exercícios e perguntas de revisão

1. Descreva a corrida invalidação×repopulação e como o TTL se comporta nela.
2. Write-behind perde dados só quando há erro explícito? Justifique.
3. Chave quente expira sob pico: nomeie o problema e duas mitigações.

# Lacunas

Stampede, cache negativo, expulsão, single-flight e invalidação distribuída: conhecimento complementar (ausentes das fontes, que reconhecem só o clear assíncrono).

[^db008-cache]: Fluxo hit/miss e invalidação total extraídos.
[^db008-escalabilidade]: Comparativo Aside/Through/Behind e invalidação por TTL/eventos.
[^db008-lab004]: Clear assíncrono e janela stale observados na prática.
