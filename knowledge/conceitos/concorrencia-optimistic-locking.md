---
type: Conceito
title: Concorrência, Baixa Latência e Alta Disponibilidade
description: Controle otimista confirmado em Fatura, com conflitos traduzidos para HTTP 409.
tags:
  - concorrencia
  - optimistic-locking
  - baixa-latencia
  - alta-disponibilidade
  - http-409
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório de Laboratório Prático — Projeto CineStream
  - id: api-fatura-version
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/fatura/Fatura.java"
    title: Entidade Fatura com controle de versão
  - id: api-optimistic-error
    resource: "https://github.com/Cine-Stream/api/blob/b5a3a833bebe5049617a12ada77e09dce08dac73/src/main/java/com/example/cinestream/common/ApiExceptionHandler.java"
    title: Tratamento HTTP de conflito otimista
---

# Visão geral

O sexto laboratório abordou consistência sob acesso concorrente e estratégias voltadas à baixa latência e alta disponibilidade.

# Optimistic Locking

O relatório menciona operações sensíveis como pagamentos de faturas e alterações de planos. O código versionado confirma `@Version` na entidade `Fatura`, no campo `versao`; não foi confirmada nesta revisão a aplicação da mesma anotação a outras entidades.[^relatorio-cinestream][^api-fatura-version]

# Comportamento registrado

O `ApiExceptionHandler` trata `OptimisticLockingFailureException` com HTTP `409 Conflict` e uma mensagem que orienta atualizar os dados e tentar novamente. Isso confirma a resposta de conflito na API, além da evidência visual mencionada pelo relatório.[^api-optimistic-error][^relatorio-cinestream]

# Estratégias de disponibilidade

O resumo também menciona estratégias voltadas a endpoints de maior carga, como o catálogo. O relatório não detalha componentes específicos de cache, balanceamento ou escala aplicados a esses endpoints.

# Contexto técnico complementar

Com `@Version`, o provedor JPA verifica a versão durante a escrita; falhas de atualização otimista são traduzidas pelo handler em `409`. O cliente deve recarregar o estado atual antes de tentar novamente. Esta explicação descreve o mecanismo; o detalhe observado no código é especificamente a entidade Fatura e o handler global.

# Lacunas

O código consultado confirma o campo `versao` apenas em `Fatura`; o relatório cita outros casos de negócio, mas esta revisão não confirmou locking otimista nas entidades correspondentes. A disponibilidade e o desempenho do catálogo também não são demonstrados por esse mecanismo.

# Relações

- [Escalabilidade](./escalabilidade.md)
- [Cache-Aside](./cache-aside.md)
- [Segurança RLS](./seguranca-rls.md)

[^relatorio-cinestream]: Fonte principal: relatório dos laboratórios do CineStream.
[^api-fatura-version]: Anotação JPA `@Version` e campo `versao` em `Fatura.java`.
[^api-optimistic-error]: Mapeamento de `OptimisticLockingFailureException` para HTTP 409 em `ApiExceptionHandler.java`.

# Documento principal do laboratório

- [LAB-006-CONCORRENCIA.md](./LAB-006-CONCORRENCIA.md)

