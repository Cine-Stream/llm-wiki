---
type: Conceito
title: Modelagem Orientada a Documentos
description: Conversão conceitual do modelo relacional do CineStream para coleções MongoDB.
tags:
  - mongodb
  - nosql
  - embedding
  - documents
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
---

# Visão geral

O segundo laboratório migrou conceitualmente o modelo relacional do CineStream para MongoDB, avaliando embedding e referencing.

# Modelagem aplicada

O relatório registra estas decisões:

- Criação de banco no MongoDB.
- Conversão das entidades em coleções.
- Embedding de Perfis, Histórico de Assinaturas e Dispositivos na coleção Assinante.
- Embedding de arrays de Gêneros e Elenco na coleção Obra.
- Definição de validações de esquema.

# Justificativa

No modelo orientado a documentos, dados consultados juntos podem ser agrupados no mesmo documento para favorecer flexibilidade e leitura. Referências continuam úteis quando os dados têm ciclo de vida, tamanho ou uso independentes.

# Evidências registradas

O relatório menciona criação do banco, conversão das entidades, padrões de embedding e validações. Capturas visuais podem estar presentes no PDF original.

# Lacunas

Não há aqui uma cópia completa do esquema MongoDB nem uma confirmação de quais consultas motivaram cada decisão. A validação detalhada deve ser feita nos arquivos externos do repositório indicado ou no relatório completo.

# Relações

- [Segurança RLS](./seguranca-rls.md)
- [Cache-Aside](./cache-aside.md)
- [Object Storage S3](./object-storage-s3.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
