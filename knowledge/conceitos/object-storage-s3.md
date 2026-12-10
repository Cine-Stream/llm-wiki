---
type: Conceito
title: Armazenamento de Objetos compatível com S3
description: Uso de buckets do NeonDB Store para mídias do CineStream por protocolo compatível com S3.
tags:
  - object-storage
  - s3
  - neondb-store
  - midias
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
---

# Visão geral

O quinto laboratório configurou Object Storage para armazenar mídia do CineStream em vez de binários no banco relacional.

# Aplicação no projeto

O relatório registra:

- Configuração de buckets no NeonDB Store.
- Definição de permissões de acesso.
- Comunicação de upload e download por API compatível com S3.
- Uma rota da API para adicionar foto de perfil.
- Visualização do bucket no NeonDB Store.

# Quando usar Object Storage

Object Storage é apropriado para objetos relativamente grandes e estáticos, como capas, trailers e avatares. Ele separa o armazenamento de mídia do armazenamento transacional.

# Evidências registradas

O PDF contém referência à rota de API de foto de perfil e à visualização do bucket. Os detalhes visuais devem ser consultados no arquivo original.

# Lacunas

Não foram documentadas aqui regras completas de permissões, URLs públicas ou privadas, nomes dos buckets e configurações da API.

# Relações

- [Segurança RLS](./seguranca-rls.md)
- [Modelagem MongoDB](./modelagem-mongodb.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
