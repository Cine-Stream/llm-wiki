async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Erro na requisição.");
  return data;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[character]);
}

const queryForm = document.querySelector("#query-form");
if (queryForm) {
  let lastAnswer = null;
  queryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const target = document.querySelector("#answer");
    const question = new FormData(queryForm).get("q").toString();
    target.textContent = "Consultando a Wiki...";
    try {
      const data = await postJson("/api/query", { q: question });
      lastAnswer = data;
      const pages = data.pages.map((page) =>
        `<li><a href="/page/${page.id}">${escapeHtml(page.title)}</a></li>`
      ).join("");
      const sources = data.sources.map((source) =>
        `<li><a href="/sources/${escapeHtml(source.resource.replace(/^raw\//, "raw/"))}" target="_blank">${escapeHtml(source.title)}</a></li>`
      ).join("");
      const gaps = data.gaps.map((gap) => `<li>${escapeHtml(gap)}</li>`).join("");
      target.innerHTML = `
        <div class="answer-meta">Modo: ${escapeHtml(data.provider)}</div>
        <div class="answer-text">${markedFromText(data.answer)}</div>
        <h2>Páginas consultadas</h2><ul>${pages}</ul>
        <h2>Fontes utilizadas</h2><ul>${sources}</ul>
        ${gaps ? `<h2>Lacunas</h2><ul>${gaps}</ul>` : ""}
        <button id="save-answer" type="button">Salvar resposta como draft</button>
      `;
    } catch (error) {
      target.textContent = error.message;
    }
  });

  document.addEventListener("click", async (event) => {
    const button = event.target.closest("#save-answer");
    if (!button || !lastAnswer) return;
    button.disabled = true;
    try {
      const saved = await postJson("/api/answers/save", lastAnswer);
      button.textContent = "Resposta salva como draft";
      button.insertAdjacentHTML("afterend", `<p><a href="/draft/${encodeURIComponent(saved.path.split("/").pop())}">Revisar draft</a></p>`);
    } catch (error) {
      button.textContent = error.message;
      button.disabled = false;
    }
  });
}

function markedFromText(text) {
  return String(text)
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br>");
}

const ingestForm = document.querySelector("#ingest-form");
if (ingestForm) {
  ingestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const target = document.querySelector("#ingest-result");
    const source = new FormData(ingestForm).get("source").toString();
    target.textContent = "Preservando a fonte e criando o draft...";
    try {
      const draft = await postJson("/api/ingest", { source });
      target.innerHTML = `
        <h2>Draft criado</h2>
        <p>ID: ${escapeHtml(draft.id)}</p>
        <p>Fonte: ${escapeHtml(draft.source.raw)}</p>
        <p>Páginas sugeridas: ${draft.affectedPages.map((page) => escapeHtml(page.title)).join(", ") || "nenhuma"}</p>
        <p>Nenhum conceito foi alterado automaticamente.</p>
        <a href="/revisao">Ir para revisão humana</a>
      `;
    } catch (error) {
      target.textContent = error.message;
    }
  });
}

document.addEventListener("click", async (event) => {
  const button = event.target.closest(".approve-draft");
  if (!button) return;
  button.disabled = true;
  try {
    await postJson(`/api/drafts/${encodeURIComponent(button.dataset.id)}/approve`, {});
    button.textContent = "Aprovado";
  } catch (error) {
    button.textContent = error.message;
    button.disabled = false;
  }
});
