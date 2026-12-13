---
type: Conceito
title: Armazenamento de Objetos compatível com S3
description: API CineStream com armazenamento S3 compatível; Neon Object Storage aparece como provedor possível.
tags:
  - object-storage
  - s3
  - neondb-store
  - midias
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
  - id: api-storage-readme
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/README.md"
    title: Documentação do módulo de armazenamento S3
  - id: api-s3-controller
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/armazenamento/ArquivoS3Controller.java"
    title: Endpoints genéricos de arquivos S3
  - id: api-s3-service
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/armazenamento/ArmazenamentoS3Service.java"
    title: Operações do serviço S3
  - id: api-s3-config
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/armazenamento/S3Config.java"
    title: Configuração do cliente S3
  - id: api-s3-properties
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/armazenamento/S3Properties.java"
    title: Propriedades de configuração S3
  - id: api-s3-application-config
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/resources/application.properties"
    title: Configuração da aplicação para S3 e uploads
  - id: api-avatar-controller
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/perfil/PerfilAvatarController.java"
    title: Endpoint de avatar de perfil
  - id: api-avatar-service
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/perfil/PerfilAvatarService.java"
    title: Fluxo de armazenamento de avatar
---

# Visão geral

O quinto laboratório descreve a adoção de Object Storage compatível com S3 para mídias. O repositório da API confirma um módulo S3 e um fluxo separado para avatares de perfil.[^relatorio-cinestream][^api-storage-readme]

# Aplicação no projeto

## Arquivos genéricos

O controller genérico oferece:

- `POST /arquivos` com multipart `arquivo`, validando arquivo vazio e limite de tamanho; a chave recebe prefixo `arquivos/` e UUID.
- `GET /arquivos/{id}` para download.
- `GET /arquivos/{id}/visualizar` para visualização inline apenas de tipos considerados seguros.
- `DELETE /arquivos/{id}` para exclusão.

As respostas de download/visualização incluem `X-Content-Type-Options: nosniff` e `Content-Security-Policy: sandbox; default-src 'none'`. O serviço traduz condições como acesso negado, objeto ausente e falha do SDK em respostas HTTP apropriadas.[^api-s3-controller][^api-s3-service]

## Avatar de perfil

O endpoint `POST /perfis/{assinanteId}/{numeroSequencial}/avatar` recebe o arquivo em multipart. O serviço aceita PNG, JPEG e WebP, respeita o limite configurado, grava o objeto numa chave determinística baseada no perfil e atualiza `perfil.avatar_url`; remoção apaga o objeto e limpa essa URL.[^api-avatar-controller][^api-avatar-service]

## Configuração

O cliente usa AWS SDK for Java v2 e permite endpoint override e path-style para provedores compatíveis com S3. Bucket, região, endpoint, credenciais opcionais, URL pública e tamanho máximo são configuráveis. O README cita Neon Object Storage como provedor compatível, mas o código não fixa o sistema a esse fornecedor.[^api-s3-config][^api-s3-properties][^api-s3-application-config][^api-storage-readme]

O limite de upload padrão é 5 MiB; a configuração multipart da aplicação também limita o tamanho máximo de requisição a 6 MB. Credenciais devem ficar fora do repositório e ser fornecidas pelo ambiente ou pelo mecanismo padrão de credenciais da AWS.[^api-s3-properties][^api-s3-application-config][^api-storage-readme]

# Quando usar Object Storage

Object Storage é apropriado para objetos relativamente grandes e estáticos, como capas, trailers e avatares. Ele separa o armazenamento de mídia do armazenamento transacional.

# Evidências registradas

O relatório mostra evidências de rota de avatar e bucket. O README e o código detalham contratos e tratamento de erros. Os testes versionados do controller e serviço cobrem validação de uploads, MIME, headers, permissões e erros S3; esta revisão consultou os arquivos de teste, mas não executou a aplicação conectada a um bucket real.[^api-storage-readme][^api-s3-controller]

# Lacunas

O repositório descreve permissões mínimas necessárias e deixa a URL pública opcional; a política real do bucket e a configuração usada na demonstração dependem do ambiente e não foram verificadas. O README registra testes locais com bucket configurado, mas esta revisão não reproduziu esse ambiente.

# Relações

- [Segurança RLS](./seguranca-rls.md)
- [Modelagem MongoDB](./modelagem-mongodb.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
[^api-storage-readme]: Arquitetura, contratos, configuração, requisitos de permissões e evidências descritos no `README.md` do repositório da API.
[^api-s3-controller]: Rotas, validação multipart e headers de segurança em `ArquivoS3Controller.java`.
[^api-s3-service]: Operações S3, geração de chave/avatar e tradução de erros em `ArmazenamentoS3Service.java`.
[^api-s3-config]: AWS SDK v2, endpoint override, path-style e providers de credenciais em `S3Config.java`.
[^api-s3-properties]: Propriedades de bucket, região, endpoint e limite em `S3Properties.java`.
[^api-s3-application-config]: Limites multipart e mapeamento de variáveis de ambiente em `src/main/resources/application.properties`.
[^api-avatar-controller]: Contrato das rotas de avatar em `PerfilAvatarController.java`.
[^api-avatar-service]: Validação de conteúdo, armazenamento determinístico e atualização da URL em `PerfilAvatarService.java`.

# Documento principal do laboratório

- [LAB-005-OBJECT-STORAGE.md](./LAB-005-OBJECT-STORAGE.md)

