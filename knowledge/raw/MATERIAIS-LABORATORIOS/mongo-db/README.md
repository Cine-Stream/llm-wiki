# 🎬 StreamFlix — Modelagem Orientada a Documentos (MongoDB)

## 📖 Visão Geral

Este projeto apresenta a modelagem do banco de dados **StreamFlix**, um sistema de streaming de vídeo, utilizando o paradigma **orientado a documentos** do **MongoDB**.

O objetivo é demonstrar, na prática, como transformar um modelo relacional tradicional em uma modelagem de documentos, decidindo de forma justificada quando:

- **embutir** dados diretamente dentro de um documento (dados pequenos, dependentes e sempre lidos em conjunto); ou
- **referenciar** dados em outra coleção (dados reaproveitados por vários registros ou que crescem sem limite).

O repositório contém os **validadores de schema** de cada coleção e **documentos de exemplo** já compatíveis entre si, prontos para serem carregados no **MongoDB Compass**.

> **💡 O que é o MongoDB?**
> O MongoDB é um banco de dados **NoSQL orientado a documentos**. Em vez de tabelas e linhas (como em bancos relacionais), ele organiza os dados em **coleções** (parecidas com tabelas) formadas por **documentos** no formato JSON/BSON (parecidos com registros, mas flexíveis e sem esquema fixo obrigatório).

> **💡 O que é o MongoDB Compass?**
> É a **interface gráfica oficial** do MongoDB. Com ele é possível criar bancos, coleções, definir regras de validação, inserir e consultar documentos sem precisar escrever comandos no terminal.

---

## 📁 Estrutura de Pastas

```
├── validators/
│   ├── generos.validator.json
│   ├── profissionais.validator.json
│   ├── planos.validator.json
│   ├── assinantes.validator.json
│   ├── obras.validator.json
│   ├── faturas.validator.json
│   └── visualizacoes.validator.json
│
└── dados_exemplo/
    ├── generos.json
    ├── profissionais.json
    ├── planos.json
    ├── assinantes.json
    ├── obras.json
    ├── faturas.json
    └── visualizacoes.json
```

| Pasta | Conteúdo |
|---|---|
| `validators/` | Regra `$jsonSchema` de cada coleção, para colar na aba **Validation** do Compass. |
| `dados_exemplo/` | **1 documento de exemplo por coleção**, todos compatíveis entre si através das mesmas referências (`_id`), escritos em **Extended JSON** (`$oid`, `$date`, `$numberDecimal`). |

> **💡 O que é `$jsonSchema`?**
> É um recurso do MongoDB que permite definir **regras de validação** para os documentos de uma coleção — por exemplo, quais campos são obrigatórios, quais tipos de dado são aceitos e quais valores um campo pode assumir. Funciona como um "contrato" que garante a consistência dos dados, mesmo o MongoDB sendo, por padrão, livre de esquema.

> **💡 O que é Extended JSON?**
> É um formato de JSON estendido usado pelo MongoDB para representar tipos de dados que o JSON comum não possui nativamente, como `ObjectId` (`$oid`), datas (`$date`) e números decimais de alta precisão (`$numberDecimal`). O **Compass reconhece esses tipos automaticamente** ao colar ou importar os arquivos.

---

## 🧩 Ordem de Criação das Coleções

As coleções devem ser criadas **nesta ordem**, pois algumas dependem de `_id`s gerados em coleções anteriores para montar suas referências:

1. `generos`
2. `profissionais`
3. `planos`
4. `assinantes`
5. `obras`
6. `faturas`
7. `visualizacoes`

> **Importante:** não pule etapas nem altere os `_id` fornecidos nos arquivos de exemplo — todas as referências entre coleções dependem desses valores exatos.

---

## ⚙️ Passo a Passo no MongoDB Compass

Repita os passos abaixo **para cada coleção**, seguindo a ordem definida acima.

1. **Crie o banco/coleção:**
   - Na primeira coleção (`generos`), use **Create Database**, informando o banco `streamflix` e a coleção `generos`.
   - Nas coleções seguintes, use **Create Collection**, sempre dentro do banco `streamflix`, usando o mesmo nome do arquivo correspondente.

2. **Configure a validação:**
   - Entre na coleção recém-criada e vá até a aba **Validation**.
   - Abra o arquivo `validators/<nome>.validator.json`, copie todo o conteúdo e cole no editor da aba Validation.
   - Defina:
     - **Validation Action:** `Error`
     - **Validation Level:** `Moderate` (ou `Strict`)
   - Clique em **Update** para salvar a regra.

3. **Insira o documento de exemplo:**
   - Vá até a aba **Documents** → **Add Data**.
   - Escolha uma das opções:
     - **Insert Document** → cole diretamente o conteúdo de `dados_exemplo/<nome>.json`; ou
     - **Import File** → selecione o arquivo `.json` correspondente.
       > **Importante:** ao usar **Import File**, envolva o conteúdo do arquivo em colchetes `[ ]` antes de importar, pois essa opção espera um **array de documentos**, mesmo que seja apenas um.

4. **Repita** os passos 1 a 3 para a próxima coleção da lista, na ordem indicada.

---

## 🔗 Como as Referências Entre Coleções Funcionam

Como o MongoDB não possui *joins* nativos como um banco relacional, as ligações entre coleções são feitas manualmente através do **`_id`** dos documentos.

> **💡 Referência vs. Documento Embutido**
> - **Referenciar** significa guardar, em um documento, apenas o `_id` (ou uma cópia mínima de dados) de um documento que existe em **outra coleção**.
> - **Embutir** significa colocar o documento inteiro **dentro** de outro, como um subdocumento ou item de uma lista (array).
>
> A escolha entre um e outro depende de como os dados crescem e de como costumam ser consultados — isso é detalhado na seção [Resumo da Modelagem](#-resumo-da-modelagem).

Como os documentos de exemplo já foram criados de forma consistente, basta seguir a ordem de criação e **não alterar os `_id`** para que todas as referências funcionem automaticamente:

| Coleção de origem | `_id` do documento | Onde é referenciado |
|---|---|---|
| `generos` | `507f1f77bcf86cd799439011` (Ficção Científica) | `obras.generos[].id_genero` |
| `profissionais` | `507f1f77bcf86cd799439021` (Marina Costa) | `obras.elenco_equipe[].id_profissional` |
| `planos` | `507f1f77bcf86cd799439031` (Plano Premium) | `assinantes.historico_assinatura[].id_plano` |
| `assinantes` | `507f1f77bcf86cd799439041` (João Pereira da Silva) | `faturas.id_assinante`, `visualizacoes.id_assinante` |
| `assinantes.dispositivos[]._id` | `507f1f77bcf86cd799439042` | `visualizacoes.id_dispositivo` |
| `obras` | `507f1f77bcf86cd799439051` (Fronteira Digital) | `visualizacoes.id_obra` |
| `faturas` | `507f1f77bcf86cd799439061` | — |
| `visualizacoes` | `507f1f77bcf86cd799439071` | — |

> **Importante:** se a ordem de criação da tabela for seguida e os `_id` não forem modificados, todas as referências entre os documentos de exemplo já vêm **prontas e consistentes**.

---

## 🏗️ Resumo da Modelagem

A tabela abaixo explica, para cada entidade que existiria em um modelo relacional, **o que ela virou no MongoDB e por quê**:

| Entidade relacional | Virou no MongoDB | Justificativa |
|---|---|---|
| `assinante` | Coleção `assinantes` (raiz) | É a entidade central do domínio de assinaturas. |
| `perfil` | **Embutido** em `assinantes.perfis[]` | Relação 1:N pequena, dependente do assinante e sempre lida em conjunto com ele. |
| `dispositivo` | **Embutido** em `assinantes.dispositivos[]` | Poucos dispositivos por conta; recebe `_id` próprio para poder ser referenciado por `visualizacoes`. |
| `historico_assinatura` | **Embutido** em `assinantes.historico_assinatura[]` | Crescimento pequeno e previsível ao longo do tempo. |
| `plano` | Coleção `planos` | É reaproveitado por muitos assinantes diferentes. |
| `qualidade_resolucao` | Campo enum em `planos` | Domínio fixo e pequeno (SD/FULL-HD/4K); não justifica uma coleção própria. |
| `fatura` | Coleção `faturas` | Cresce sem limite e é consultada de forma independente do assinante. |
| `status_cobranca` | Campo enum em `faturas` | Domínio fixo e pequeno. |
| `classificacao_maturidade` | Campo enum em `perfis[]` | Domínio fixo e pequeno. |
| `obra` | Coleção `obras` (raiz) | É a entidade central do catálogo. |
| `genero` + `obra_genero` | Coleção `generos` **+** cópia mínima em `obras.generos[]` | O catálogo de gêneros é consultado separadamente, mas a obra guarda `id` + nome para evitar *joins* desnecessários. |
| `profissional` + `obra_profissional` | Coleção `profissionais` **+** cópia mínima em `obras.elenco_equipe[]` | Um profissional participa de várias obras; a obra guarda apenas uma cópia mínima dos dados + a função exercida. |
| `episodio` | **Embutido** em `obras.episodios[]` | Sempre lido em conjunto com a obra à qual pertence. |
| `visualizacao` | Coleção `visualizacoes` | Log de altíssimo volume — nunca deve ser embutido em outro documento. |

---

## 📂 Arquivos do Projeto

| Arquivo | Conteúdo |
|---|---|
| `validators/generos.validator.json` | Regra de validação da coleção `generos`. |
| `validators/profissionais.validator.json` | Regra de validação da coleção `profissionais`. |
| `validators/planos.validator.json` | Regra de validação da coleção `planos`. |
| `validators/assinantes.validator.json` | Regra de validação da coleção `assinantes`. |
| `validators/obras.validator.json` | Regra de validação da coleção `obras`. |
| `validators/faturas.validator.json` | Regra de validação da coleção `faturas`. |
| `validators/visualizacoes.validator.json` | Regra de validação da coleção `visualizacoes`. |
| `dados_exemplo/*.json` | Um documento de exemplo por coleção, todos referenciados entre si. |

---

## ⚠️ Observações Importantes

> **Importante:** fique atento aos pontos abaixo para evitar erros ao montar o banco no Compass.

- **Não altere os `_id`** dos documentos de exemplo — todas as referências entre coleções dependem exatamente desses valores.
- **Siga a ordem de criação** (`generos` → `profissionais` → `planos` → `assinantes` → `obras` → `faturas` → `visualizacoes`) para que as referências já existam quando forem necessárias.
- Os arquivos de exemplo usam **Extended JSON** (`$oid`, `$date`, `$numberDecimal`); isso é reconhecido automaticamente pelo Compass ao colar ou importar os dados.
- Ao usar **Import File** no Compass, lembre-se de **envolver o conteúdo em `[ ]`**, pois essa opção sempre espera um array de documentos, mesmo quando há apenas um.
- Configure a validação **antes** de inserir os documentos, escolhendo **Validation Action = Error** e **Validation Level = Moderate** (ou `Strict`).

---

## 👥 Integrantes

| Integrante | GitHub |
|---|---|
| Erick | [@Erickx00](https://github.com/Erickx00) |
| Pedro | [@PH-dev30](https://github.com/PH-dev30) |
| Arley | [@Arley0122](https://github.com/Arley0122) |
| Wesley | [@DevKardozo](https://github.com/DevKardozo) |