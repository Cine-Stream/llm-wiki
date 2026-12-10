# Wiki do CineStream

Esta Wiki reúne o conhecimento derivado dos laboratórios de Banco de Dados II do projeto CineStream. Os arquivos originais são preservados na pasta `raw/`; o conteúdo desta base é Markdown legível independentemente da interface web. As páginas foram complementadas com evidências dos repositórios dos laboratórios e da apresentação de escalabilidade; fontes externas estão vinculadas a commits ou recursos identificáveis.

## Assuntos

- [Segurança RLS](conceitos/seguranca-rls.md) — matriz de policies PostgreSQL/Supabase e tabelas protegidas.
- [Modelagem MongoDB](conceitos/modelagem-mongodb.md) — decisões de embedding/referencing e validação `$jsonSchema`.
- [Escalabilidade](conceitos/escalabilidade.md) — conteúdo do seminário e trade-offs de escala distribuída.
- [Cache-Aside](conceitos/cache-aside.md) — mecanismo, invalidação e configurações encontrados na API Spring Boot.
- [Object Storage S3](conceitos/object-storage-s3.md) — rotas, avatar, configuração compatível com S3 e limites.
- [Concorrência e locking otimista](conceitos/concorrencia-optimistic-locking.md) — `@Version` em Fatura e resposta HTTP 409.

## Navegação

Use a busca da aplicação ou consulte os arquivos Markdown diretamente. Toda página conceitual deve indicar suas fontes e registrar lacunas conhecidas.

As páginas distinguem os resultados descritos no relatório, o comportamento verificado nos repositórios e os tópicos apresentados no seminário. A revisão de fontes não significa que scripts ou serviços externos foram executados.

## Operações da Wiki

- Consultar em linguagem natural pela página `/consultar`.
- Importar novas fontes pela página `/ingest`.
- Revisar drafts em `/revisao`.
- Executar integridade estrutural e semântica em `/lint`.
