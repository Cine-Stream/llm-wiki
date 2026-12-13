---
id: LAB-005
title: "Laboratório 05 — Armazenamento de Objetos (Object Storage)"
category: Nuvem
type: practical-lab
description: Upload/download de arquivos via API S3-compatível (AWS SDK v2), com rotas genéricas e avatar de perfil no CineStream.
tags:
  - s3
  - object-storage
  - avatar
  - aws-sdk
technologies:
  - Amazon S3 (protocolo)
  - AWS SDK Java v2
  - Spring Boot
topics:
  - Buckets
  - Upload e download
  - Permissões
  - URL pública
source_repositories:
  - api
related_labs:
  - LAB-001
  - LAB-004
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório — Bloco 05 (26/10/2026), "NeonDB Store"
  - id: lab05-service
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/armazenamento/ArmazenamentoS3Service.java
    title: Serviço S3 (Put/Head/Get/DeleteObject)
  - id: lab05-controller
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/armazenamento/ArquivoS3Controller.java
    title: Rotas genéricas /arquivos
  - id: lab05-config
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/armazenamento/S3Config.java
    title: Bean S3Client (endpoint override, path-style, credenciais)
  - id: lab05-props-config
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/armazenamento/S3Properties.java
    title: Propriedades app.s3 e isConfigurado()
  - id: lab05-avatar-service
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/perfil/PerfilAvatarService.java
    title: Upload de avatar com chave determinística
  - id: lab05-evidencia-testes
    resource: raw/MATERIAIS-LABORATORIOS/api/docs/evidencias/s3-test-report.txt
    title: Relatório da suíte S3 (22 testes, 03/12/2026)
  - id: lab05-evidencia-live
    resource: raw/MATERIAIS-LABORATORIOS/api/docs/evidencias/s3-live-http-report.txt
    title: Fluxo HTTP real contra o bucket configurado (5 passos)
  - id: lab05-postman
    resource: raw/MATERIAIS-LABORATORIOS/api/postman/cinestream-s3.postman_collection.json
    title: Coleção Postman das rotas /arquivos (5 requests)
domain: Cloud Computing
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Laboratório 05 — Armazenamento de Objetos (Object Storage)

## Metadados

- **ID:** LAB-005
- **Nome:** Armazenamento de Objetos (Object Storage)
- **Data:** 26/10/2026 (Bloco 05 do relatório)
- **Disciplina:** Banco de Dados II
- **Projeto relacionado:** CineStream (API Spring Boot)
- **Tecnologias:** AWS SDK Java v2 `s3 2.20.0`, protocolo S3, endpoint S3-compatível
- **Repositórios:** `api`
- **Palavras-chave:** bucket, object key, `PutObject`, `GetObject`, path-style, avatar
- **Tipo de conteúdo:** Prático
- **Situação da implementação:** *Implementado e testado*; provedor concreto (docs afirmam Neon Object Storage) não é verificável pelo código, que é provedor-agnóstico

## 1. Objetivo

Tirar arquivos binários (mídia do catálogo e avatares) do banco relacional e armazená-los em *object storage* acessado pelo protocolo S3, com upload, download, visualização inline e exclusão operados pela API.[^relatorio-cinestream]

## 2. Contextualização

O banco guarda linhas pequenas e relacionais; bytes de imagem/vídeo são grandes, não relacionais e não se beneficiam de SQL. O desenho separa os dois mundos: o PostgreSQL guarda metadado (ex.: `perfil.avatar_url`, VARCHAR(255)) e o bucket guarda os bytes, referenciados por uma chave (*object key*). Conceito relacionado: [Object Storage S3](./DB-011-ARMAZENAMENTO-OBJETOS-S3.md).

## 3. Fundamentação Teórica

**Object storage × banco de dados:** um *bucket* é um contêiner plano de objetos; cada objeto é identificado por uma chave (string), tem o conteúdo opaco e metadados (content-type, cache-control). Não há "pastas" reais, nem JOINs, nem transações multi-objeto — em troca, escala horizontalmente por desenho (é a infraestrutura sobre a qual o LAB-003 imagina shards). O protocolo S3 tornou-se o padrão de fato: provedores como AWS S3, MinIO, LocalStack e o Object Storage da Neon expõem endpoints compatíveis, permitindo trocar o provedor só mudando endpoint/credenciais.

Decisões típicas do desenho: **chaves** (aleatórias para upload genérico, determinísticas para sobrescrever avatar), **permissões** (bucket privado + URLs montadas pela aplicação vs objetos públicos), **limites** (tamanho máximo na aplicação e no servidor HTTP) e **confinamento** (a API só enxerga o prefixo que ela própria criou).

## 4. Tecnologias Utilizadas

| Peça | Papel |
|---|---|
| AWS SDK Java v2 (`s3`) | Cliente `S3Client` das operações Put/Head/Get/Delete |
| Spring Boot multipart | Upload (`MultipartFile`), limites da requisição |
| PostgreSQL | Metadado: somente `perfil.avatar_url` |
| Postman | Coleção das 5 rotas genéricas (sem screenshots — ausência declarada no README) |

## 5. Arquitetura da Solução

```mermaid
flowchart LR
    C[Cliente] --> API[API Spring Boot]
    API -->|avatar| PS[(PostgreSQL: perfil.avatar_url)]
    API -->|Put/Get/Head/DeleteObject| BK[(Bucket S3-compatível)]
    BK -. objetos públicos ou via URL da API .-> C
    API -. sem S3_BUCKET → 503 .-> C
```

Dois fluxos compartilham o mesmo `ArmazenamentoS3Service`:

- **(a) Genérico** — sem tabela; chave `arquivos/<UUID>`; a URL pública é montada por `S3_PUBLIC_BASE_URL` > endpoint/bucket/chave > URL virtual-hosted no estilo AWS.[^lab05-service]
- **(b) Avatar** — chave determinística `{assinanteId}/{numeroSequencial}/avatar`; sobrescrever o avatar reutiliza a mesma chave (sem órfãos) e grava apenas a URL em `perfil.avatar_url`.[^lab05-avatar-service]

## 6. Estrutura do Projeto

```
api/src/main/java/com/example/cinestream/
├── armazenamento/
│   ├── S3Properties.java        @ConfigurationProperties app.s3 (isConfigurado = bucket não-branco)
│   ├── S3Config.java            bean S3Client (endpointOverride + path-style só se endpoint houver)
│   ├── ArmazenamentoS3Service.java  enviar/baixar/remover (+record ArquivoS3)
│   ├── ArquivoS3Controller.java POST/GET/GET-visualizar/DELETE /arquivos
│   └── ArquivoS3Response.java   record (chave, contentType, tamanho)
└── perfil/
    ├── PerfilAvatarController.java  POST/DELETE /perfis/{id}/avatar
    └── PerfilAvatarService.java     valida tipo/tamanho/perfil, grava avatar_url
api/docs/evidencias/  s3-test-report.txt · s3-live-http-report.txt
api/postman/          cinestream-s3.postman_collection.json (só rotas genéricas)
```

## 7. Implementação Técnica

`S3Config` constrói o `S3Client` com `checksumValidationEnabled(false)` sempre; `endpointOverride` e `forcePathStyle(true)` **somente quando há endpoint configurado**; credenciais estáticas (`AwsBasicCredentials`/`AwsSessionCredentials`) quando chave+segredo presentes, senão `DefaultCredentialsProvider`.[^lab05-config] `S3Properties.isConfigurado()` exige bucket não-branco — sem bucket, as rotas de arquivo/avatar respondem **503** e o restante da API segue funcionando.[^lab05-props-config]

`ArmazenamentoS3Service` executa: `PutObject` (com `CacheControl: public, max-age=86400`), `HeadObject`+`DeleteObject` na remoção genérica, `DeleteObject` direto no avatar, `GetObjectAsBytes` no download; traduz erros do S3 para HTTP — 404 (`NoSuchKey|NotFound`), 403 (`AccessDenied`), demais `SdkException` → **502**.[^lab05-service]

Rotas genéricas (`ArquivoS3Controller`, sem repositório): `POST /arquivos` (multipart campo `arquivo`, **201** `ArquivoS3Response`), `GET /arquivos/{id:UUID}` (attachment), `GET /arquivos/{id}/visualizar` (*inline* apenas para tipos da allowlist — png/jpeg/gif/webp/text/plain/pdf), `DELETE /arquivos/{id}` (**204**).[^lab05-controller] Headers de segurança em download/visualização: `X-Content-Type-Options: nosniff` e `Content-Security-Policy: sandbox; default-src 'none'`; HTML forçado a *attachment* independentemente do tipo declarado. Avatar: `POST /perfis/{assinanteId}/{numeroSequencial}/avatar` (PNG/JPEG/WebP — validação pelo `contentType` declarado pelo cliente), `DELETE …/avatar` (204); `PerfilAvatarService` é `@Transactional` para a gravação da URL, mas a operação S3 está **fora** da transação do banco (risco de inconsistência: objeto criado sem URL gravada, ou URL sem objeto).[^lab05-avatar-service]

Limites: 5 MiB na aplicação (`app.s3.max-bytes`) e 5 MB/6 MB de multipart/requisição em `application.properties` (arquivo vazio → 400; acima do limite → **413**).

## 8. Fluxo de Funcionamento

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant S as Bucket S3
    participant DB as PostgreSQL
    C->>A: POST /arquivos (multipart)
    A->>A: valida bucket/tamanho/tipo
    A->>S: PutObject arquivos/UUID (CacheControl max-age=86400)
    S-->>A: ETag
    A-->>C: 201 {chave, contentType, tamanho}
    C->>A: GET /arquivos/{uuid}/visualizar
    A->>S: GetObjectAsBytes
    A-->>C: 200 inline + nosniff + CSP sandbox (se tipo permitido)
    Note over A,S: sem S3_BUCKET → 503; NoSuchKey → 404; AccessDenied → 403; outros → 502
```

## 9. Exemplos de Código

Chave determinística do avatar (`PerfilAvatarService.chaveAvatar`, estrutura real):

```java
String chaveAvatar(Integer assinanteId, Integer numeroSequencial) {
    return assinanteId + "/" + numeroSequencial + "/avatar";
}
```

Tradução de erros no serviço (resumo fiel de `ArmazenamentoS3Service`):

```java
// S3Exception 404 / NoSuchKey|NotFound → 404 (envelope)
// S3Exception 403 / AccessDenied       → 403 (envelope)
// demais SdkException                  → 502
```

## 10. Configuração e Execução

Variáveis (nomes; valores apenas no ambiente): `S3_BUCKET`, `AWS_REGION`, `AWS_ENDPOINT_URL_S3` (fallback `S3_ENDPOINT`), `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`, `S3_PUBLIC_BASE_URL`, `S3_MAX_BYTES`. Sem bucket → rotas de arquivo/avatar com 503. Para reproduzir: configurar um endpoint S3-compatível, subir a API e usar a coleção Postman (campo `baseUrl`, `arquivoId` capturado por script pós-upload) ou `curl -F arquivo=@...`. O README da API registra comandos Maven e contratos com status 201/200/200/204 e erros 400/403/404/413/502/503.

## 11. Resultados e Evidências

- **Implementado/testado:** 21 testes S3 (10 de serviço com `S3Client` mockado + 11 de controller com MockMvc) cobrindo metadados do `PutObject`, traduções 403/404/502, 413, 503 sem bucket, headers e confinamento ao prefixo `arquivos/`.[^lab05-evidencia-testes]
- **Documento de evidência antiga:** `s3-test-report.txt` (22 testes verdes em 03/12/2026, rodada em cópia temporária por bloqueio de `target/`) — **anterior** às classes de cache/concorrência; a suíte atual tem 34 métodos.
- **Fluxo real registrado:** `s3-live-http-report.txt` documenta 5 passos HTTP contra o bucket do `.env` (upload 201 → download 200 → visualizar inline 200 → delete 204 → GET 404 em envelope).[^lab05-evidencia-live]
- **Postman:** coleção com os 5 requests genéricos; **não** cobre avatar, CRUDs, cache nem 409; sem screenshots (ausência declarada).[^lab05-postman]
- **Divergência:** o PDF do Bloco 05 fala em "NeonDB Store"; o código é provedor-agnóstico e os docs afirmam Neon como provedor possível. A escolha real vive no `.env` e não é verificável pelo repositório.[^relatorio-cinestream]

## 12. Problemas e Limitações

- **Upload genérico aceita qualquer tipo** (só o avatar tem allowlist, e baseada no content-type declarado pelo cliente).
- **Consistência avatar × bucket:** serviço transacional no banco com operação S3 fora da transação.
- **Sem autenticação:** upload/download abertos (não há Spring Security) — a "permissão" aqui é a do bucket/credenciais da aplicação, não do usuário final.
- **Provedor não comprovável:** sem ler o `.env` (o que esta auditoria não faz), não se afirma qual endpoint foi usado.

## 13. Aprendizados

Separar metadado (banco) de bytes (objeto) simplifica os dois lados: o PostgreSQL segue relacional e o bucket escala por desenho. Chave determinística é a ferramenta certa para "um avatar por perfil" (sobrescrita sem lixo); chave aleatória é a certa para upload genérico sem nome do usuário. Tradução de erros do provedor para códigos HTTP estáveis é parte do contrato da API.

## 14. Relação com Outros Laboratórios

- É a instância prática da "persistência poliglota" estudada no LAB-003 (relacional para linhas, objetos para bytes).
- Diferente do LAB-001, aqui **não há RLS nem auth**: a proteção é de infraestrutura (credenciais da aplicação, prefixo confinado, headers), não de usuário.
- Compartilha a API com LAB-004 (cache de listagens) e LAB-006 (fatura com `@Version`).

## 15. Referências e Fontes

Relatório (Bloco 05), classes do pacote `armazenamento/` e `perfil/PerfilAvatar*`, evidências e Postman listados no frontmatter.

# Lacunas

Provedor/endpoint real apenas determinável pelo `.env` local (não lido por política); comportamento do bucket (privacidade/permissões reais) fora do repositório; Postman cobre só rotas genéricas.

[^relatorio-cinestream]: Bloco 05 do relatório geral (26/10/2026).
[^lab05-service]: `PutObject` com cache-control, tradução de erros, URL pública por precedência de configuração.
[^lab05-controller]: Rotas genéricas /arquivos e headers de segurança.
[^lab05-config]: Endpoint override/path-style condicionais e credenciais.
[^lab05-props-config]: `isConfigurado()` e defaults de `app.s3`.
[^lab05-avatar-service]: Chave determinística, allowlist de imagem e gravação de `avatar_url`.
[^lab05-evidencia-testes]: Suíte de 22 testes (inclui teste de contexto) de 03/12/2026.
[^lab05-evidencia-live]: Fluxo HTTP real de 5 passos contra o bucket configurado.
[^lab05-postman]: 5 requests das rotas genéricas, com captura de `arquivoId` por script.
