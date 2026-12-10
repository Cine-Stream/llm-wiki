# Wiki do CineStream

Esta Wiki reúne o conhecimento derivado dos laboratórios de Banco de Dados II do projeto CineStream. Os arquivos originais são preservados na pasta `raw/`; o conteúdo desta base é Markdown legível independentemente da interface web.

## Assuntos

- [Segurança RLS](conceitos/seguranca-rls.md) — PostgreSQL no Supabase e isolamento por usuário.
- [Modelagem MongoDB](conceitos/modelagem-mongodb.md) — conversão do modelo relacional para documentos.
- [Escalabilidade](conceitos/escalabilidade.md) — scale-up, scale-out, sharding, réplicas e CAP.
- [Cache-Aside](conceitos/cache-aside.md) — cache de leitura com Spring Boot.
- [Object Storage S3](conceitos/object-storage-s3.md) — buckets e mídias compatíveis com S3.
- [Concorrência e locking otimista](conceitos/concorrencia-optimistic-locking.md) — controle de versões e disponibilidade.

## Navegação

Use a busca da aplicação ou consulte os arquivos Markdown diretamente. Toda página conceitual deve indicar suas fontes e registrar lacunas conhecidas.

## Operações da Wiki

- Consultar em linguagem natural pela página `/consultar`.
- Importar novas fontes pela página `/ingest`.
- Revisar drafts em `/revisao`.
- Executar integridade estrutural e semântica em `/lint`.
