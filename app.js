"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const refreshButton = $("refresh-button");
  const statusUrl = new URL("status.json", document.baseURI);
  let hasData = false;
  let fetching = false;

  function setText(id, value) {
    const node = $(id);
    if (node) node.textContent = value == null ? "—" : String(value);
  }

  function dateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Data não disponível";
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date);
  }

  function addCard(parent, className, title, state, detail, stateClass) {
    const article = document.createElement("article");
    article.className = className;
    const heading = document.createElement("div");
    heading.className = "module-heading";
    const name = document.createElement("h3");
    name.className = className.includes("platform") ? "platform-name" : "module-name";
    name.textContent = title;
    const badge = document.createElement("span");
    badge.className = className.includes("platform") ? "platform-badge" : "module-status";
    if (stateClass && !className.includes("platform")) badge.classList.add(stateClass);
    badge.textContent = state;
    heading.append(name, badge);
    const description = document.createElement("p");
    description.className = className.includes("platform") ? "platform-detail" : "module-detail";
    description.textContent = detail;
    article.append(heading, description);
    parent.append(article);
  }

  function renderEvents(events) {
    const list = $("event-list");
    list.replaceChildren();
    if (!Array.isArray(events) || events.length === 0) {
      const empty = document.createElement("li");
      empty.className = "event-message";
      empty.textContent = "Nenhum evento confirmado neste snapshot.";
      list.append(empty);
      return;
    }
    for (const event of events.slice(0, 8)) {
      const row = document.createElement("li");
      row.className = "event-line";
      const when = document.createElement("time");
      when.className = "event-time";
      when.dateTime = typeof event.at === "string" ? event.at : "";
      when.textContent = dateTime(event.at);
      const message = document.createElement("span");
      message.className = "event-message";
      const marker = document.createElement("span");
      marker.className = "event-mark";
      marker.textContent = "[OK] ";
      const text = document.createElement("span");
      text.textContent = typeof event.message === "string" ? event.message : "Evento sem descrição.";
      message.append(marker, text);
      row.append(when, message);
      list.append(row);
    }
  }

  function renderModules(modules) {
    const list = $("module-list");
    list.replaceChildren();
    for (const module of Array.isArray(modules) ? modules : []) {
      addCard(list, "module-card", module.name, module.state, module.detail,
        module.codeRecorded ? "good" : "");
    }
    if (!list.childElementCount) {
      const empty = document.createElement("article");
      empty.className = "module-card";
      empty.textContent = "Nenhum módulo foi informado no snapshot.";
      list.append(empty);
    }
  }

  function renderPlatforms(platforms) {
    const list = $("platform-list");
    list.replaceChildren();
    for (const platform of Array.isArray(platforms) ? platforms : []) {
      addCard(list, "platform-card", platform.name, platform.state,
        platform.detail, "");
    }
    if (!list.childElementCount) {
      const empty = document.createElement("article");
      empty.className = "platform-card";
      empty.textContent = "Nenhuma plataforma foi informada no snapshot.";
      list.append(empty);
    }
  }

  function renderProducts(products) {
    const list = $("product-list");
    list.replaceChildren();
    for (const product of Array.isArray(products) ? products : []) {
      const card = document.createElement("article");
      card.className = "product-card " + (product.kind === "vip" ? "vip" : "free");
      const heading = document.createElement("h3");
      heading.textContent = typeof product.name === "string" ? product.name : "Produto";
      const description = document.createElement("p");
      description.textContent = typeof product.detail === "string" ? product.detail : "";
      const state = document.createElement("span");
      state.className = "product-state";
      state.textContent = typeof product.state === "string" ? product.state : "STATUS NÃO INFORMADO";
      card.append(heading, description, state);
      list.append(card);
    }
  }

  function render(data) {
    const gates = data.release || {};
    const total = Number.isInteger(gates.total) && gates.total > 0 ? gates.total : 0;
    const passed = Number.isInteger(gates.passed) && gates.passed >= 0
      ? Math.min(gates.passed, total) : 0;
    const percent = total ? Math.round((passed / total) * 100) : 0;

    setText("progress-percent", percent);
    setText("progress-caption", total ? `${passed} de ${total} critérios de release comprovados` : "Critérios de release não informados");
    const progress = $("release-progress");
    progress.value = percent;
    progress.setAttribute("aria-valuenow", String(percent));

    setText("stage-title", data.stage?.title || "Etapa não informada");
    setText("stage-description", data.stage?.detail || "Sem descrição de etapa.");
    setText("commit-count", data.commitSnapshot?.count ?? "—");
    setText("commit-count-note", data.commitSnapshot?.note || "Snapshot histórico; não é contagem ao vivo.");
    setText("file-count", data.fileSnapshot?.count ?? "—");
    setText("file-count-note", data.fileSnapshot?.note || "Contagem de arquivos não informada.");
    setText("last-activity", data.lastActivityAt ? dateTime(data.lastActivityAt) : "Não confirmada");

    const developer = data.developer || {};
    const indicator = $("developer-indicator");
    const validation = data.validation || {};
    const errorCount = Number(validation.errorCount) || 0;
    const hasErrors = errorCount > 0 ||
      validation.status === "error" ||
      developer.status === "error" ||
      (Array.isArray(validation.errors) && validation.errors.length > 0);
    const isBuilding = Number(validation.buildsInProgress) > 0 ||
      validation.status === "building";
    const state = hasErrors ? "error" : isBuilding ? "building" :
      developer.returnReportedByOwner === true ? "reported" :
      developer.activityConfirmed === true ? "active" :
      (developer.waitingForAuthorization === true || developer.status === "waiting")
        ? "waiting" : "idle";
    const states = {
      reported: { className: "is-reported", label: "ONLINE · RETORNO INFORMADO", fallback: "O titular informou a retomada; este painel não confirma atividade em tempo real." },
      active: { className: "is-active", label: "DESENVOLVIMENTO CONFIRMADO", fallback: "Atividade de desenvolvimento confirmada." },
      building: { className: "is-building", label: "COMPILAÇÃO EM ANDAMENTO", fallback: "Uma compilação está registrada como em andamento." },
      waiting: { className: "is-waiting", label: "AGUARDANDO RECURSOS / AUTORIZAÇÃO", fallback: "Aguardando recurso ou autorização confirmada." },
      error: { className: "is-error", label: "ERRO / BLOQUEIO TÉCNICO", fallback: "Um erro ou bloqueio técnico foi registrado." },
      idle: { className: "is-idle", label: "SEM ATIVIDADE AO VIVO CONFIRMADA", fallback: "Não há atividade recente confirmada." }
    };
    const developerState = states[state];
    indicator.classList.remove("is-loading", "is-active", "is-reported", "is-building", "is-waiting", "is-error", "is-idle");
    indicator.classList.add(developerState.className);
    setText("developer-label", developerState.label);
    setText("developer-message", developer.message || developerState.fallback);

    setText("last-updated", dateTime(data.updatedAt));
    setText("snapshot-note", data.snapshotNote || "Snapshot de dados sanitizados.");
    setText("terminal-state", data.terminalState || "Sem novas atividades confirmadas.");
    renderEvents(data.events);
    renderModules(data.modules);
    renderPlatforms(data.platforms);
    renderProducts(data.products);

    const infra = data.infrastructure || {};
    setText("publication-status", infra.publicationStatus || "Status de publicação não informado");
    setText("infra-message", infra.message || "Informações de infraestrutura não disponíveis.");
    setText("paid-services", infra.paidServicesStarted === 0 ? "0" : "Não confirmado");
    setText("billing-verified", infra.billingVerified === true ? "Sim" : "Não");
    setText("footer-updated", `Snapshot de ${dateTime(data.updatedAt)} · os dados são atualizados quando há uma nova versão sanitizada.`);
    $("connection-label").textContent = "SNAPSHOT CARREGADO";
    hasData = true;
  }

  async function refresh() {
    if (fetching) return;
    fetching = true;
    refreshButton.disabled = true;
    refreshButton.setAttribute("aria-busy", "true");
    const priorLabel = refreshButton.textContent;
    refreshButton.querySelector("span").textContent = "⟳";
    try {
      const url = new URL(statusUrl);
      url.searchParams.set("check", String(Date.now()));
      const response = await fetch(url, { cache: "no-store", credentials: "omit" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      render(data);
      setText("last-refresh", dateTime(new Date().toISOString()));
      $("snapshot-note").textContent = `${data.snapshotNote || "Snapshot carregado."} Consulta automática a cada 60 segundos.`;
    } catch (error) {
      $("connection-label").textContent = hasData ? "EXIBINDO ÚLTIMO SNAPSHOT" : "DADOS INDISPONÍVEIS";
      setText("terminal-state", "Consulta falhou; não há novo evento confirmado.");
      setText("last-refresh", dateTime(new Date().toISOString()));
      if (!hasData) {
        setText("developer-label", "ÚLTIMO STATUS NÃO DISPONÍVEL");
        setText("developer-message", "Não foi possível obter o snapshot público.");
        renderEvents([]);
        renderModules([]);
        renderPlatforms([]);
        renderProducts([]);
      }
      if (window.console && typeof window.console.warn === "function") {
        window.console.warn("Public status snapshot unavailable:", error);
      }
    } finally {
      fetching = false;
      refreshButton.disabled = false;
      refreshButton.removeAttribute("aria-busy");
      refreshButton.querySelector("span").textContent = "↻";
      refreshButton.setAttribute("aria-label", priorLabel.trim());
    }
  }

  refreshButton.addEventListener("click", refresh);
  refresh();
  window.setInterval(refresh, 60_000);
})();
