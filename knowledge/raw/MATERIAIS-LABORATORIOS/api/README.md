# CineStream API

API REST de um serviço de streaming (assinantes, perfis, obras, episódios, faturas e assinaturas) em Java 17 + Spring Boot 4.1.1, com PostgreSQL (Neon) persistindo os dados relacionais.

Este repositório foi desenvolvido como **atividade dos laboratórios** de banco de dados, com duas frentes aplicadas sobre a API. A documentação completa de cada laboratório (configuração, contratos HTTP, evidências e testes) está consolidada em [`docs/laboratorios/README.md`](docs/laboratorios/README.md).

## Atividade dos laboratórios

### 1. Aplicar S3 em parte do banco

Os binários deixaram o PostgreSQL e passaram a ficar em um **bucket compatível com Amazon S3** (AWS SDK v2, com suporte a endpoint customizado — Neon Object Storage, MinIO ou LocalStack):

- **Avatar de perfil:** a imagem vai para o bucket e o banco guarda apenas a URL em `perfil.avatar_url`; a chave do objeto é determinística por perfil, então trocar o avatar sobrescreve o arquivo sem deixar lixo no bucket.
- **Arquivos genéricos:** endpoints `POST/GET/DELETE /arquivos` para upload, download, visualização segura e exclusão, com chave UUID sob o prefixo `arquivos/`, limite de 5 MiB, cabeçalhos de segurança e erros padronizados (403/404/413/502/503).
- Sem `S3_BUCKET` configurado, as rotas de arquivo respondem `503` e o restante da API continua funcionando.

### 2. Bloqueio otimista

Concorrência de escrita tratada com **bloqueio otimista do JPA (`@Version`)** na entidade `Fatura`:

- Cada `UPDATE` inclui a versão lida (`where id_fatura = ? and versao = ?`); se outro usuário gravou antes, a escrita é rejeitada com `OptimisticLockException` e a API responde **409 Conflict** — sem *lost update*.
- A entidade `Obra`, propositalmente **sem** `@Version`, serve de contraste nos testes: a segunda escrita sobrescreve a primeira em silêncio.
- As classes `FaturaBloqueioOtimistaTest` (com bloqueio) e `ObraSemBloqueioOtimistaTest` (sem bloqueio) reproduzem dois usuários concorrentes com dois `EntityManager` sobre H2 em memória.

### Complemento: cache com Redis

Na mesma linha de evidências, `ObraService` e `AssinanteService` usam cache-aside (`@Cacheable`/`@CacheEvict`) com invalidação nas escritas. Com `CACHE_TYPE=redis`, o cache vai para um Redis real (TTL de 10 minutos); o padrão é o cache simples em memória. Testes unitários e de integração estão em `RedisCacheConfigTest` e `RedisCacheIntegracaoTest`.

## Como rodar

Pré-requisitos: Java 17 e um PostgreSQL acessível (as credenciais ficam no `.env`, nunca versionado — use `.env.example` como modelo).

```powershell
# Windows
.\mvnw.cmd spring-boot:run

# Linux/macOS
./mvnw spring-boot:run
```

Com a API no ar: Swagger UI em `/swagger-ui.html` e OpenAPI em `/v3/api-docs`.

## Testes

```powershell
# Laboratórios: S3, bloqueio otimista e Redis
.\mvnw.cmd "-Dtest=ArmazenamentoS3ServiceTest,ArquivoS3ControllerTest,FaturaBloqueioOtimistaTest,ObraSemBloqueioOtimistaTest,RedisCacheConfigTest,RedisCacheIntegracaoTest" test

# Suíte completa
.\mvnw.cmd verify
```

A integração com Redis exige um servidor em `localhost:6379` (`docker run -d --name cinestream-redis-test -p 6379:6379 redis:7-alpine`); sem ele, apenas essa classe é abortada.

## Documentação

- **Laboratórios (S3, bloqueio otimista e Redis):** [`docs/laboratorios/README.md`](docs/laboratorios/README.md)
- **Coleção Postman do S3:** [`postman/cinestream-s3.postman_collection.json`](postman/cinestream-s3.postman_collection.json)
- **Evidências de execução do S3:** [`docs/evidencias/`](docs/evidencias/)
- **Convenções de commit deste repositório:** [`AGENTS.md`](AGENTS.md)
