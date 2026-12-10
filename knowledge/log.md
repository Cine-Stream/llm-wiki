# Histórico de alterações

## 2026-12-09

- Criação inicial da Wiki OKF do CineStream.
- Preservação do PDF do relatório em `raw/relatorios/relatorio-cinestream.pdf`.
- Criação das páginas para os seis blocos documentados no relatório.
- Revisão humana pendente para conferir detalhes das páginas após a primeira ingestão.

## [2026-12-10T01:18:53.039Z] ingest | Relatório de Laboratório Prático — Projeto CineStream.pdf

- Fonte preservada: `knowledge/raw/relatorios/relatorio-cinestream.pdf`
- SHA-256: `625476bb1d044baf01ac0753c50f38ac1a5e2ae1586f3b8c776077719f1792ea`
- Páginas afetadas sugeridas: Armazenamento de Objetos compatível com S3, Concorrência, Baixa Latência e Alta Disponibilidade, Modelagem Orientada a Documentos, Cache-Aside
- Status: draft pendente de revisão humana

## [2026-12-10T01:19:51.754Z] review | relatorio-cinestream.pdf

- Status: aprovação registrada
- Nenhuma alteração automática de conceito foi aplicada pelo fluxo automático.

## [2026-12-10T01:21:32.858Z] review | relatorio-cinestream.pdf

- Status: aprovação registrada
- Nenhuma alteração automática de conceito foi aplicada pelo fluxo automático.

## [2026-12-10T01:26:00.594Z] review | relatorio-cinestream.pdf

- Status: aprovação registrada
- Nenhuma alteração automática de conceito foi aplicada pelo fluxo automático.

## Complementação de evidências dos laboratórios

- Revisados os repositórios de banco de dados (`Cine-Stream/banco-de-dados`, commit `da992a5bdf5ae83b3adecc973025ef371e5f4fd6`), MongoDB (`Cine-Stream/mongo-db`, commit `4f85cb2c98f0ae3860901db7306f13b066109a47`) e API (`Cine-Stream/api`, commit `b5a3a833bebe5049617a12ada77e09dce08dac73`).
- Complementadas as páginas de RLS, modelagem MongoDB, cache, armazenamento S3 e locking otimista com referências a arquivos específicos e afirmações delimitadas pelo código/documentação consultados.
- Revisados visualmente os 15 slides da apresentação de escalabilidade, disponibilizada como imagens no PDF; os principais tópicos e trade-offs foram registrados sem alegar implantação no CineStream.
- Atualizado `knowledge/index.md` para refletir o aprofundamento das seis páginas.
- Mantidas intactas as fontes originais em `knowledge/raw/`; documentos de exemplo do MongoDB não foram reproduzidos.
- Limitação: a apresentação não contém camada textual extraível. Outra divergência documental: alguns READMEs dos repositórios usam o nome “StreamFlix”, enquanto o relatório e a API usam “CineStream”; a nomenclatura não foi normalizada silenciosamente.
- Esta entrada complementa o histórico de ingestão e aprovação já existente; não remove nem reescreve entradas anteriores.
