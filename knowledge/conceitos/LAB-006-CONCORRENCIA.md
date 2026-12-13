---
id: LAB-006
title: "Laboratório 06 — Concorrência, Baixa Latência e Alta Disponibilidade"
category: Concorrência
type: practical-lab
description: Bloqueio otimista com @Version em Fatura e o contraexemplo de lost update em Obra na API CineStream.
tags:
  - optimistic-locking
  - version
  - concorrencia
  - lost-update
technologies:
  - Spring Data JPA
  - Hibernate
  - PostgreSQL
topics:
  - Optimistic Locking
  - Controle de versão
  - HTTP 409
source_repositories:
  - api
related_labs:
  - LAB-004
  - LAB-005
sources:
  - id: relatorio-cinestream
    resource: raw/relatorios/relatorio-cinestream.pdf
    title: Relatório — Bloco 06 (04/11/2026)
  - id: lab06-fatura
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/fatura/Fatura.java
    title: Entidade Fatura com @Version versao
  - id: lab06-handler
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/common/ApiExceptionHandler.java
    title: Tradução para HTTP 409 no handler global
  - id: lab06-test-fatura
    resource: raw/MATERIAIS-LABORATORIOS/api/src/test/java/com/example/cinestream/fatura/FaturaBloqueioOtimistaTest.java
    title: Teste JPA de bloqueio otimista (H2, EntityManager)
  - id: lab06-test-obra
    resource: raw/MATERIAIS-LABORATORIOS/api/src/test/java/com/example/cinestream/obra/ObraSemBloqueioOtimistaTest.java
    title: Contraexemplo — Obra sem @Version (lost update)
  - id: lab06-schema
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/resources/db/schema.sql
    title: "DDL: fatura.versao INTEGER NOT NULL DEFAULT 0"
  - id: lab06-avatar
    resource: raw/MATERIAIS-LABORATORIOS/api/src/main/java/com/example/cinestream/perfil/PerfilAvatarService.java
    title: Caso relacionado de consistência banco × objeto (LAB-005)
domain: Database
level: intermediate
source_type:
  - original-markdown
  - complementary-knowledge
language: pt-BR
status: documented
---

# Laboratório 06 — Concorrência, Baixa Latência e Alta Disponibilidade

## Metadados

- **ID:** LAB-006
- **Nome:** Concorrência, Baixa Latência e Alta Disponibilidade
- **Data:** 04/11/2026 (Bloco 06 do relatório)
- **Disciplina:** Banco de Dados II
- **Projeto relacionado:** CineStream (API Spring Boot)
- **Tecnologias:** Spring Data JPA/Hibernate, PostgreSQL, JUnit/H2
- **Repositórios:** `api`
- **Palavras-chave:** optimistic locking, `@Version`, lost update, HTTP 409
- **Tipo de conteúdo:** Prático
- **Situação da implementação:** *Implementado em `Fatura`* (única entidade com `@Version`); `Obra` é o contraexemplo testado; "baixa latência/alta disponibilidade" do título **não têm componente próprio** além do LAB-004

## 1. Objetivo

Impedir que duas atualizações simultâneas sobre o mesmo registro se sobrescrevam silenciosamente (*lost update*), detectando o conflito por versão otimista e respondendo com HTTP 409 em vez de gravar por cima.[^relatorio-cinestream]

## 2. Contextualização

Numa API CRUD compartilhada, dois clientes podem ler a mesma fatura, alterar campos diferentes e salvar em sequência: sem controle de versão, o segundo `save` apaga a alteração do primeiro sem erro. O LAB-006 coloca o controle de versão **numa entidade só** (`Fatura`, onde o conflito tem consequência financeira) e mantém outra (`Obra`) deliberadamente sem — para o teste poder *provar* os dois comportamentos lado a lado. Conceito relacionado: [Concorrência e locking otimista](./DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md).

## 3. Fundamentação Teórica

**Bloqueio otimista:** assume-se que conflitos são raros; nenhuma trava é tomada na leitura. Cada registro carrega uma versão (`@Version`); ao gravar, o UPDATE inclui a versão lida (`WHERE id = ? AND versao = ?`). Se outro processo gravou antes, a versão não bate, nenhuma linha é afetada e o JPA lança exceção de *optimistic locking* — a aplicação deve reler e tentar de novo, ou devolver conflito ao cliente. Contraste com o bloqueio pessimista (`SELECT ... FOR UPDATE`): trava durante toda a transação, seguro mas serializante.

**Lost update:** sem essa checagem, a segunda escrita vence e a primeira some — o teste de `Obra` reproduz exatamente esse cenário.

## 4. Tecnologias Utilizadas

| Pieça | Papel |
|---|---|
| JPA/Hibernate (`@Version`) | Versionamento e checagem no UPDATE |
| Spring (`OptimisticLockingFailureException`) | Tradução para a exceção tratada pelo handler HTTP |
| PostgreSQL | Coluna `fatura.versao INTEGER NOT NULL DEFAULT 0` |
| H2 + `EntityManager` | Testes JPA com dois contextos concorrentes |

## 5. Arquitetura da Solução

```mermaid
sequenceDiagram
    participant A as Usuário A
    participant B as Usuário B
    participant API as API/Fatura
    participant DB as PostgreSQL
    A->>API: GET /faturas/1 (versao=0)
    B->>API: GET /faturas/1 (versao=0)
    A->>API: PUT /faturas/1 (versao=0)
    API->>DB: UPDATE ... WHERE id=1 AND versao=0 → versao=1
    B->>API: PUT /faturas/1 (versao=0 obsoleta)
    API->>DB: UPDATE ... WHERE id=1 AND versao=0 → 0 linhas
    DB-->>API: OptimisticLockingFailureException
    API-->>B: 409 Conflito
```

## 6. Estrutura do Projeto

```
api/src/main/java/com/example/cinestream/
├── fatura/Fatura.java                  @Version Integer versao (única entidade)
├── fatura/FaturaService.java           GenericCrudService<Fatura, Integer> (sem lógica extra)
├── fatura/FaturaController.java        CRUD genérico /faturas
├── obra/Obra.java                      SEM @Version (contraexemplo)
└── common/ApiExceptionHandler.java     OptimisticLockingFailureException → 409
api/src/test/java/.../
├── fatura/FaturaBloqueioOtimistaTest.java   2 EntityManagers, tx manual, H2 create-drop
└── obra/ObraSemBloqueioOtimistaTest.java    idem, esperando lost update
```

## 7. Implementação Técnica

`Fatura.java` declara `@Version Integer versao` (sem `@Column` explícito — o nome casa com a coluna `versao` do DDL, `INTEGER NOT NULL DEFAULT 0`).[^lab06-fatura][^lab06-schema] `FaturaService`/`FaturaController` são o padrão genérico do projeto (sem DTO: o `versao` precisa vir no JSON da entidade; o controller faz apenas `setId` no PUT).

`ApiExceptionHandler` (`@RestControllerAdvice`) trata `OptimisticLockingFailureException` (exceção do Spring) devolvendo **409** — porém como **String plana**, fora do envelope `{timestamp,status,error,message}` usado pelos demais handlers.[^lab06-handler] O tratamento cobre a exceção do Spring, não a `jakarta.persistence.OptimisticLockException` "crua"; via transação do Spring a tradução normalmente ocorre, mas **não há evidência HTTP ponta-a-ponta** nos testes.

**Testes.** `FaturaBloqueioOtimistaTest` (3 métodos, H2 `create-drop`, dois `EntityManager`s com transação manual `NOT_SUPPORTED`): confirma por reflexão que `@Version` existe; o segundo usuário, com versão obsoleta, recebe `OptimisticLockException` e a escrita do primeiro é preservada; escritas sequenciais incrementam 0→1→2.[^lab06-test-fatura] `ObraSemBloqueioOtimistaTest` (3 métodos) prova o inverso: sem `@Version`, a segunda escrita é aceita e o título do primeiro usuário se perde (**lost update**), enquanto escritas sequenciais funcionam.[^lab06-test-obra]

## 8. Fluxo de Funcionamento

1. Leitura devolve a entidade com `versao` atual (ex.: 0).
2. PUT com `versao=0`: Hibernate emite `UPDATE fatura SET ..., versao=1 WHERE id_fatura=? AND versao=0`.
3. Se outra transação já incrementou, o UPDATE afeta 0 linhas → exceção → handler → HTTP 409.
4. O cliente deve reler a entidade e repetir a alteração sobre a nova versão.

## 9. Exemplos de Código

Núcleo da implementação (`Fatura.java`, estrutura real):

```java
@Entity
@Table(name = "fatura")
public class Fatura {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    @Version
    private Integer versao;   // coluna: versao INTEGER NOT NULL DEFAULT 0
    // ...
}
```

E o comportamento testado sem `@Version` em `Obra`: duas escritas concorrentes, nenhum erro, primeira alteração perdida — coberto por `ObraSemBloqueioOtimistaTest`.[^lab06-test-obra]

## 10. Configuração e Execução

Nenhuma configuração extra: basta o DDL da API (`db/schema.sql`, aplicado manualmente — não há init automático) popular `fatura.versao`. Testes: `./mvnw test -Dtest=FaturaBloqueioOtimistaTest,ObraSemBloqueioOtimistaTest` (H2, sem infraestrutura externa). Os relatórios Surefire locais registraram as duas classes verdes na execução intermediária; não há evidência versionada de teste HTTP do 409.

## 11. Resultados e Evidências

- **Implementado:** `@Version` em `Fatura` + DDL + handler 409; comportamento comprovado em nível JPA pelos dois testes (proteção e lost update).[^lab06-test-fatura][^lab06-test-obra]
- **Documentado (relatório):** optimistic locking no "pagamento de faturas **ou alteração de planos**" — **divergência:** `Plano` não tem `@Version`; só `Fatura` foi confirmada no código.[^relatorio-cinestream]
- **Título do bloco × conteúdo:** "baixa latência" é o LAB-004 (cache) e "alta disponibilidade" não tem componente implementado (nenhuma réplica/failover no projeto; ver LAB-003, apenas estudado).

## 12. Problemas e Limitações

- **409 fora do envelope:** resposta String plana, inconsistente com o formato dos demais erros; cobertura restrita à exceção do Spring — comportamento HTTP ponta-a-ponta não evidenciado.
- **Sem DTO em Fatura:** o cliente precisa enviar `versao` no JSON; PUT sem `versao` não foi testado.
- **Escopo de uma entidade:** as demais 15 tabelas seguem sem proteção contra lost update (decisão didática do lab, não uma política do produto).
- **API sem autenticação (contexto):** toda a API Spring está aberta (sem Spring Security) — a proteção deste lab é de consistência de escrita, não de autorização. Contraste com o LAB-001, onde quem filtra é o banco via RLS, caminho que a API não usa.

## 13. Aprendizados

O `@Version` transforma um erro silencioso (dado perdido) em um erro tratável (409 + retry com leitura nova) ao custo de uma coluna e de o cliente participar do protocolo. Ter o contraexemplo testado (`Obra`) vale tanto quanto o caso protegido: prova que o mecanismo, e não o acaso, produz a diferença.

## 14. Relação com Outros Laboratórios

- **LAB-004** resolve a *leitura* sob carga (cache); este lab resolve a *escrita* sob concorrência. São os dois lados de consistência fora do caminho feliz.
- Caso irmão de consistência entre sistemas: o avatar do LAB-005 grava no bucket e no banco fora de uma única transação — o mesmo tipo de problema, sem `@Version` que o resolva.[^lab06-avatar]
- Conceito: [Concorrência e locking otimista](./DB-012-CONCORRENCIA-CONSISTENCIA-LOCKING.md).

## 15. Referências e Fontes

Relatório (Bloco 06), `Fatura`, `ApiExceptionHandler`, `schema.sql` e os dois testes do frontmatter.

# Lacunas

Evidência HTTP do 409 (formato e gatilho exatos) não versionada; comportamento de PUT sem `versao` não testado; "alta disponibilidade" sem implementação correspondente nos arquivos.

[^relatorio-cinestream]: Bloco 06 do relatório geral (04/11/2026).
[^lab06-fatura]: Única entidade com `@Version` (`versao`).
[^lab06-handler]: `OptimisticLockingFailureException` → 409 em String plana, fora do envelope JSON.
[^lab06-test-fatura]: Proteção JPA: conflito preserva a 1ª escrita; incremento sequencial 0→1→2.
[^lab06-test-obra]: Contraexemplo sem `@Version`: lost update do título.
[^lab06-schema]: `fatura.versao INTEGER NOT NULL DEFAULT 0` no DDL manual da API.
[^lab06-avatar]: Consistência banco × objeto fora de transação única (contexto LAB-005).
