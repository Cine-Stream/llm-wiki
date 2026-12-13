---
id: DB-009
title: "Computação em Nuvem, Serviços Gerenciados e Provisionamento"
domain: Cloud Computing
category: Cloud
type: technical-concept
level: intermediate
tags:
  - cloud
  - iaas
  - paas
  - baas
  - provisionamento
keywords:
  - IaaS PaaS SaaS
  - BaaS
  - elasticidade
  - região zona de disponibilidade
  - responsabilidade compartilhada
  - serverless
  - backup PITR
related_concepts:
  - DB-010
  - DB-011
  - DB-007
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db009-lab001
    resource: conceitos/LAB-001-PROVISIONAMENTO-SEGURANCA-RLS.md
    title: PostgreSQL provisionado em nuvem (Supabase) e RLS
  - id: db009-seguranca
    resource: conceitos/DB-010-SEGURANCA-RLS-RBAC.md
    title: Provedor como plataforma de backend (Auth+RLS)
  - id: db009-inventario
    resource: conceitos/KB-INVENTARIO-MD.md
    title: O corpus só nomeia provedores — lacuna de teoria de nuvem
---

# Computação em Nuvem, Serviços Gerenciados e Provisionamento

## Metadados

- ID: DB-009 | Categoria: 06 — Cloud Computing e Infraestrutura
- Palavras-chave: IaaS/PaaS/SaaS, BaaS, elasticidade, região/Zona, responsabilidade compartilhada, provisionamento, PITR
- Conceitos relacionados: DB-010 (Segurança), DB-011 (Object Storage), DB-007 (Escalabilidade)
- Fontes originais: quase apenas **nomes** de provedores nos `.md` — página predominantemente complementar

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

"Está na nuvem" costuma significar apenas "o servidor é de outra empresa". A teoria útil distingue **o que** se aluga (máquina, plataforma, aplicação), **onde** ela mora (região/Zona), **quem responde pelo quê** (responsabilidade compartilhada) e **como ela se comporta sob carga e falha** (elasticidade, disponibilidade).

## 2. Definição

**[Complementar]** Computação em nuvem = recursos computacionais sob demanda, autoatendimento, elasticidade e pagamento por uso (definição NIST em essência). As fontes usam a palavra num único sentido concreto: **[Extraído]** PostgreSQL "hospedado" (Neon/Supabase) e buckets S3-compatíveis providos por terceiros.

## 3. Modelos de serviço

**[Complementar]** (as fontes citam apenas "BaaS" de passagem)

| Modelo | O que o provedor entrega | O que sobra ao cliente | Exemplo de papel |
|---|---|---|---|
| **IaaS** | Máquinas virtuais, rede, discos | Sistema operacional, banco, patches, backup | VM crua |
| **PaaS** | Plataforma + runtime | Código e dados | App hospedada |
| **SaaS** | Aplicação pronta | Configuração e uso | E-mail corporativo |
| **DBaaS/BaaS** | Banco gerenciado (+ auth/storage/tools no BaaS) | Schema, dados, políticas | PostgreSQL gerenciado; plataforma com PostgreSQL+Auth+RLS **[Extraído]** |

**[Interpretação]** O desenho extraído do corpus — PostgreSQL gerenciado com Auth e RLS embutidos, bucket S3-compatível por endpoint — é um BaaS/DBaaS na prática: o cliente provisiona *schema e políticas*, não servidores.

## 4. Fundamentos

### 4.1 Região, Zona de Disponibilidade e disponibilidade

**[Complementar]** Uma **região** é um agrupamento geográfico de datacenters; **Zonas de Disponibilidade** são instalações isoladas dentro dela (energia/rede próprias). Disponibilidade se constrói replicando **entre Zonas** (sobrevive à perda de uma) — é a aplicação prática do DB-013. SLA é contratualmente definido (ex.: 99,9%), não propriedade do produto.

### 4.2 Elasticidade × escalabilidade

**[Complementar]** **Escalabilidade** (DB-007) é a capacidade de crescer; **elasticidade** é crescer *automaticamente* e **encolher** quando a carga cai — a diferença econômica central da nuvem (paga-se o pico só no pico). Escalar vertical/horizontal continua sendo decisão do arquiteto (DB-007); a nuvem só muda quem executa o ato.

### 4.3 Responsabilidade compartilhada

**[Complementar]** O provedor responde por hardware, rede física e isolamento entre tenants; o cliente, por identidade/acesso (DB-010), configuração, dados e políticas. Erro clássico: tratar bucket público ou policy permissiva como "problema do provedor" — é o lado do cliente.

### 4.4 Serviços de dados gerenciados

**[Complementar]** O que um DBaaS entrega além da máquina: provisionamento em minutos, *autoscaling* de armazenamento/computação, backup contínuo/PITR (*point-in-time recovery*), réplicas e failover, pooling gerenciado (relevante em serverless, onde conexões efêmeras esgotam o banco — DB-007 §4.1), observabilidade. **[Extraído, implícito]** É esse pacote — não a versão do PostgreSQL — que as fontes descrevem ao dizer "hospedado no Neon/Supabase".

## 5. Aplicações e Limitações

**[Complementar]** Nuvem vence em: tempo-para-experimento, elasticidade, disponibilidade entre Zonas, custo operacional de sobressalto. Limites: custo variável imprevisível sem orçamento/observabilidade, *lock-in* por serviços proprietários (mitigado quando a API é padrão aberto — ex.: S3, DB-011), latência entre regiões, conformidade de dados (residência).

## 6. Relação com Outros Conceitos

DB-010 (autenticação provida pelo BaaS alimenta o JWT das policies) · DB-011 (storage como serviço) · DB-007 (elasticidade automatiza a progressão) · DB-013 (Zonas são a materialização da partição/falha independente).

## 7. Resumo Técnico

Nuvem é um espectro de responsabilidade (IaaS→SaaS) sobre regiões/Zonas, cujo ganho econômico é a elasticidade e cujo risco é transferir operação sem transferir as decisões — segurança, escala e custo continuam do cliente.

## Exercícios e perguntas de revisão

1. PostgreSQL gerenciado é IaaS, PaaS ou BaaS? O que sobra para você em cada camada?
2. Qual a diferença econômica entre escalar e elasticar?
3. É sua ou do provedor a responsabilidade por um bucket público? Por quê?

# Lacunas

As fontes não definem modelo de serviço, região/Zona, elasticidade, custo ou responsabilidade compartilhada — todo o arcabouço é complementar; extraído é apenas o uso concreto (PostgreSQL gerenciado, BaaS com Auth/RLS, buckets).

[^db009-lab001]: Provisionamento em nuvem e políticas no banco.
[^db009-seguranca]: Plataforma de backend como serviço com autenticação.
[^db009-inventario]: Registro de que nuvem aparece só como nome de provedor.
