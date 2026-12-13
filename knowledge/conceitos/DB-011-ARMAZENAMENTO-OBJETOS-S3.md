---
id: DB-011
title: "Armazenamento de Objetos, Protocolo S3 e Tipos de Storage"
domain: Cloud Computing
category: Object Storage
type: technical-concept
level: intermediate
tags:
  - object-storage
  - s3
  - bucket
  - block-storage
  - file-storage
keywords:
  - bucket
  - object key
  - metadados
  - URL assinada
  - multipart
  - versionamento
  - lifecycle
  - path-style
related_concepts:
  - DB-009
  - DB-010
  - DB-014
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
sources:
  - id: db011-objetos
    resource: conceitos/DB-011-ARMAZENAMENTO-OBJETOS-S3.md
    title: Separação mídia×transacional, credenciais e headers
  - id: db011-lab005
    resource: conceitos/LAB-005-OBJECT-STORAGE.md
    title: Bucket plano, chave, portabilidade S3 e dual-write
  - id: db011-transversal
    resource: conceitos/TRANSVERSAL-ARQUITETURA-CINESTREAM.md
    title: Bytes opacos × metadado e ausência de transação conjunta
---

# Armazenamento de Objetos, Protocolo S3 e Tipos de Storage

## Metadados

- ID: DB-011 | Categoria: 08 — Armazenamento de Objetos
- Palavras-chave: object/block/file storage, bucket, chave, metadados, S3, URL assinada, multipart, versionamento, lifecycle
- Conceitos relacionados: DB-009 (Cloud), DB-010 (Segurança), DB-014 (Poliglota)
- Fontes originais: `DB-011-ARMAZENAMENTO-OBJETOS-S3.md`, `LAB-005`

> **[Extraído]** = nos `.md`. **[Complementar]** = aprofundamento. **[Interpretação]** = conexão construída.

## 1. Introdução

Nem todo dado é linha: imagens, vídeos e backups são **bytes opacos** com metadado mínimo. Guardá-los no banco relacional mistura dois regimes (transação × volume); guardá-los em **object storage** separa os mundos — o banco fica com a referência, o bucket com os bytes.

## 2. Definição

**[Extraído]** Um bucket é um contêiner plano de objetos; cada objeto tem chave textual, conteúdo opaco e metadados de apresentação (content-type, cache-control). Não há pastas reais (prefixos simulam), JOINs nem transações multi-objeto; em troca, escala horizontalmente por desenho do provedor.

## 3. Os três tipos de storage (comparação)

**[Complementar]** (as fontes comparam apenas objeto × banco; o quadro 3-vias é complementar)

| | **Bloco** | **Arquivo** | **Objeto** |
|---|---|---|---|
| Unidade | "Disco" cru (setores) | Arquivos em diretórios | Objeto nomeado por chave em bucket plano |
| Interface típica | SO monta como disco | POSIX/NFS/SMB | API HTTP (REST S3 e afins) |
| Acesso | Local, baixa latência | Hierárquico compartilhado | HTTP, metadado + range |
| Bom para | VM, bancos de dados | Compartilhamento por caminho | Mídia, backup, lake de dados, estáticos |
| Fraco em | Compartilhamento | Escala/metadado posicional | POSIX (rename, lock por arquivo), latência fina |

**[Interpretação]** Banco relacional não é nenhum dos três: é um quarto regime (linhas+transações, DB-002) — por isso "objeto × linha" é a comparação que importa na prática (DB-014).

## 4. Fundamentos: o protocolo S3

**[Extraído]** O S3 tornou-se padrão de fato: provedores distintos expõem **endpoints compatíveis**, e trocar de provedor é, no desenho descrito, trocar endpoint+credenciais — com *path-style* (`endpoint/bucket/chave`) quando há endpoint configurado.

**[Complementar, corretivo]** Portabilidade real é menor que "só endpoint": diferem modelo de permissões/identidade, consistência, classes de storage, regiões e semânticas de URL/listagem. O *path-style* é legado — provedores modernos preferem *virtual-hosted* (`bucket.endpoint/chave`); suportar os dois atrás de configuração é o desenho defensável, que é o que as fontes descrevem.

## 5. Funcionamento Interno

```mermaid
flowchart LR
    APP[Aplicação] -->|metadado: chave/URL/status| DB[(Banco relacional)]
    APP -->|bytes: PUT/GET/DELETE objeto| BK[(Bucket S3)]
    CLI[Cliente] -->|leitura pública ou<br/>URL assinada| BK
    CLI -. via aplicação .-> APP
    note2["Sem transação conjunta:<br/>objeto sem metadado ou<br/>metadado sem objeto são possíveis"]
```

**[Extraído]** Decisões típicas de desenho: chave aleatória p/ upload genérico; chave **determinística** quando se quer sobrescrever um objeto único sem órfãos; bucket privado com URLs construídas pela aplicação × objetos públicos; limites de tamanho; confinamento a prefixo; validação de tipo.

**[Complementar]** Mecanismos que as fontes não cobrem e completam o quadro: **URLs pré-assinadas** (acesso temporário sem expor credencial — o análogo, no storage, da policy por linha do DB-010), **multipart upload** (arquivos grandes com retomada), **versionamento** (cada PUT vira versão), **lifecycle** (transição p/ classes frias/expiração), **ETag/checksum** (integridade), consistência do provedor (leitura-após-escrita forte no S3 moderno) e CDN à frente.

## 6. Aplicações e Limitações

**[Complementar]** Vence onde o acesso é por chave conhecida e o conteúdo é imutável/quase: mídia, avatares, artefatos, backups, datasets. Perde onde se quer consultar dentro do conteúdo, atualizar trechos ou transacionar junto com linhas. **[Extraído]** O problema estrutural permanente: metadado e bytes vivem em sistemas sem transação conjunta — desenhos corretos tratam a cópia dos dois lados como eventual (outbox/saga/reconciliação, DB-013), não como ilusão de atomicidade.

## 7. Comparação com Banco Relacional

**[Interpretação consolidada]** Linha = pequeno, estruturado, consultável, transacional com outras linhas. Objeto = grande/opaco, endereçado por chave, escalável por desenho, isolado transacionalmente. A fronteira sã é a do corpus: banco guarda referência+metadado; bucket guarda bytes (ver DB-014 para a matriz de decisão).

## 8. Relação com Outros Conceitos

DB-009 (storage como serviço) · DB-010 (bucket privado/URLs assinadas ≙ menor privilégio) · DB-013 (dual-write é atomicidade distribuída) · DB-014 (poliglota).

## 9. Resumo Técnico

Object storage endereça bytes opacos por chave num contêiner plano via API S3 (padrão de fato, portável com ressalvas); blocos montam como disco e arquivos compartilham por caminho. No desenho aplicado, o banco guarda o metadado — e a ausência de transação conjunta vira problema de consistência eventual a gerenciar, não a ignorar.

## Exercícios e perguntas de revisão

1. Bloco, arquivo e objeto: qual usar para (a) disco de VM, (b) pasta compartilhada, (c) foto de avatar?
2. O que uma URL pré-assinada resolve que URL pública não resolve?
3. O que é dual-write e por que ele não tem rollback?

# Lacunas

Comparação bloco/arquivo/objeto, URLs assinadas, multipart, versionamento/lifecycle/consistência do provedor: conhecimento complementar.

[^db011-objetos]: Separação mídia×transacional e credenciais fora do repo.
[^db011-lab005]: Bucket plano, chaves e portabilidade S3 (com ressalvas).
[^db011-transversal]: Bytes opacos × metadado; sem transação conjunta.
