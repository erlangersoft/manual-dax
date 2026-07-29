(() => {
  "use strict";

  const storage = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // La experiencia principal sigue funcionando sin almacenamiento local.
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch {
        // Sin acción: el navegador puede tener almacenamiento deshabilitado.
      }
    }
  };

  const pageNames = {
    inicio: "Inicio",
    laboratorio: "Preparar laboratorio",
    "unidad-1": "Unidad 1 · Fundamentos de DAX",
    "unidad-2": "Unidad 2 · Contexto y filtrado",
    "unidad-3": "Unidad 3 · Inteligencia de tiempo",
    "unidad-4": "Unidad 4 · Optimización y casos prácticos",
    evaluacion: "Evaluación final"
  };

  const pages = [...document.querySelectorAll("[data-page-panel]")];
  const navigationButtons = [...document.querySelectorAll("[data-page]")];
  const sidebar = document.getElementById("sidebar");
  const menuButton = document.getElementById("menuButton");
  const sidebarScrim = document.getElementById("sidebarScrim");
  const breadcrumb = document.getElementById("breadcrumb");
  const toast = document.getElementById("toast");

  function validPage(page) {
    return pages.some((panel) => panel.dataset.pagePanel === page);
  }

  function closeMenu() {
    document.body.classList.remove("menu-open");
    menuButton.setAttribute("aria-expanded", "false");
  }

  function showPage(page, options = {}) {
    const nextPage = validPage(page) ? page : "inicio";

    pages.forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.pagePanel === nextPage);
    });

    navigationButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.page === nextPage);
    });

    breadcrumb.textContent = pageNames[nextPage];
    document.title = `${pageNames[nextPage]} | Laboratorio DAX`;
    storage.set("dax-last-page", nextPage);

    if (options.updateHash !== false) {
      history.replaceState(null, "", `#${nextPage}`);
    }

    closeMenu();

    if (options.target) {
      requestAnimationFrame(() => {
        document.getElementById(options.target)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (options.scroll !== false) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.getElementById("contenido")?.focus({ preventScroll: true });
    }
  }

  navigationButtons.forEach((button) => {
    button.addEventListener("click", () => showPage(button.dataset.page));
  });

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => showPage(button.dataset.go));
  });

  menuButton.addEventListener("click", () => {
    const isOpen = document.body.classList.toggle("menu-open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });

  sidebarScrim.addEventListener("click", closeMenu);

  window.addEventListener("resize", () => {
    if (window.innerWidth > 920) closeMenu();
  });

  window.addEventListener("hashchange", () => {
    const requestedPage = window.location.hash.slice(1).split("/")[0];
    if (validPage(requestedPage)) {
      showPage(requestedPage, { updateHash: false });
    }
  });

  const completedLessons = new Set(storage.get("dax-completed-lessons", []));
  const lessons = [...document.querySelectorAll("[data-lesson]")];

  function updateProgress() {
    const total = lessons.length;
    const done = completedLessons.size;
    const percent = total ? Math.round((done / total) * 100) : 0;

    document.getElementById("progressText").textContent = `${percent}%`;
    document.getElementById("progressDetail").textContent = `${done} de ${total} lecciones`;
    document.getElementById("progressBar").style.width = `${percent}%`;

    [1, 2, 3, 4].forEach((unit) => {
      const unitLessons = lessons.filter((lesson) => lesson.dataset.lesson.startsWith(`u${unit}`));
      const unitDone = unitLessons.filter((lesson) => completedLessons.has(lesson.dataset.lesson)).length;
      const counter = document.getElementById(`count-u${unit}`);
      if (counter) counter.textContent = `${unitDone}/${unitLessons.length}`;
    });

    document.querySelectorAll("[data-complete]").forEach((button) => {
      const isComplete = completedLessons.has(button.dataset.complete);
      button.classList.toggle("is-complete", isComplete);
      button.innerHTML = isComplete
        ? "<span>●</span> Completada"
        : "<span>○</span> Marcar completada";
      button.setAttribute("aria-pressed", String(isComplete));
    });
  }

  document.querySelectorAll("[data-complete]").forEach((button) => {
    button.addEventListener("click", () => {
      const lesson = button.dataset.complete;
      if (completedLessons.has(lesson)) {
        completedLessons.delete(lesson);
        showToast("Lección marcada como pendiente");
      } else {
        completedLessons.add(lesson);
        showToast("Lección completada");
      }
      storage.set("dax-completed-lessons", [...completedLessons]);
      updateProgress();
    });
  });

  document.getElementById("resetProgress").addEventListener("click", () => {
    if (!window.confirm("¿Deseas borrar el progreso de las lecciones y del laboratorio?")) return;

    completedLessons.clear();
    storage.remove("dax-completed-lessons");
    storage.remove("dax-lab-checks");
    document.querySelectorAll(".lab-check").forEach((check) => {
      check.checked = false;
    });
    updateProgress();
    updateLabReadiness();
    showToast("Progreso reiniciado");
  });

  const labChecks = [...document.querySelectorAll(".lab-check")];
  const savedLabChecks = storage.get("dax-lab-checks", []);

  labChecks.forEach((check, index) => {
    check.checked = Boolean(savedLabChecks[index]);
    check.addEventListener("change", () => {
      storage.set("dax-lab-checks", labChecks.map((item) => item.checked));
      updateLabReadiness();
    });
  });

  function updateLabReadiness() {
    const checked = labChecks.filter((check) => check.checked).length;
    const percent = labChecks.length ? Math.round((checked / labChecks.length) * 100) : 0;
    const readiness = document.getElementById("readiness");
    readiness.textContent = `Laboratorio: ${percent}% listo`;
    readiness.style.setProperty("--readiness", `${percent}%`);
  }

  const pipelineContent = {
    filtro: {
      value: "Occidente",
      note: "El filtro “Occidente” decide qué filas participan antes de ejecutar la fórmula."
    },
    calculo: {
      value: "48 filas → 12",
      note: "SUMX recorre únicamente las filas visibles y calcula cantidad × precio × descuento en cada una."
    },
    resultado: {
      value: "Resultado dinámico",
      note: "La medida devuelve una cifra diferente cuando el usuario cambia región, producto, canal o fecha."
    }
  };

  document.querySelectorAll("[data-pipeline]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-pipeline]").forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
      const content = pipelineContent[button.dataset.pipeline];
      document.getElementById("pipelineValue").textContent = content.value;
      document.getElementById("pipelineNote").textContent = content.note;
    });
  });

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const source = document.getElementById(button.dataset.copy);
      if (!source) return;

      try {
        await copyText(source.innerText);
        const original = button.textContent;
        button.textContent = "Copiado";
        showToast("Fórmula copiada");
        setTimeout(() => {
          button.textContent = original;
        }, 1500);
      } catch {
        showToast("Selecciona la fórmula y usa Ctrl+C");
      }
    });
  });

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 2100);
  }

  const root = document.documentElement;
  const themeButton = document.getElementById("themeButton");
  const preferredTheme = storage.get(
    "dax-theme",
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  );

  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeButton.setAttribute(
      "aria-label",
      theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"
    );
  }

  applyTheme(preferredTheme);

  themeButton.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    storage.set("dax-theme", theme);
  });

  const searchDialog = document.getElementById("searchDialog");
  const searchButton = document.getElementById("searchButton");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");

  const searchIndex = lessons.map((lesson) => ({
    id: lesson.id,
    code: lesson.querySelector(".lesson-number")?.textContent.trim() || "",
    title: lesson.dataset.title,
    text: lesson.innerText.replace(/\s+/g, " ").trim(),
    page: lesson.closest("[data-page-panel]").dataset.pagePanel
  }));

  function openSearch() {
    if (!searchDialog.open) searchDialog.showModal();
    searchInput.value = "";
    renderSearchResults("");
    requestAnimationFrame(() => searchInput.focus());
  }

  function renderSearchResults(term) {
    const query = term.trim().toLocaleLowerCase("es");

    if (query.length < 2) {
      searchResults.innerHTML = '<p class="search-empty">Escribe al menos dos letras para buscar en las 13 lecciones.</p>';
      return;
    }

    const results = searchIndex.filter((item) =>
      `${item.title} ${item.text}`.toLocaleLowerCase("es").includes(query)
    );

    if (!results.length) {
      searchResults.innerHTML = `<p class="search-empty">No encontramos “${escapeHtml(term)}”. Prueba con el nombre de una función o concepto.</p>`;
      return;
    }

    searchResults.innerHTML = results
      .map((item) => `
        <button type="button" class="search-result" data-search-page="${item.page}" data-search-target="${item.id}">
          <span>${item.code}</span>
          <span><strong>${escapeHtml(item.title)}</strong><small>${pageNames[item.page]}</small></span>
          <i>→</i>
        </button>
      `)
      .join("");

    searchResults.querySelectorAll("[data-search-target]").forEach((button) => {
      button.addEventListener("click", () => {
        searchDialog.close();
        showPage(button.dataset.searchPage, { target: button.dataset.searchTarget });
      });
    });
  }

  function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
  }

  searchButton.addEventListener("click", openSearch);
  searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }
  });

  const answers = {
    q1: "b",
    q2: "a",
    q3: "b",
    q4: "a",
    q5: "b",
    q6: "a",
    q7: "b",
    q8: "a",
    q9: "a",
    q10: "b",
    q11: "a",
    q12: "b"
  };

  const explanations = {
    q1: "Las medidas se evalúan con el contexto de filtro de cada visual.",
    q2: "SUMX recorre filas y evalúa una expresión antes de sumar.",
    q3: "Las variables nombran y reutilizan resultados intermedios.",
    q4: "Los segmentadores crean contexto de filtro y este viaja por las relaciones.",
    q5: "CALCULATE evalúa una expresión bajo filtros modificados.",
    q6: "ALL sobre una columna libera solamente el filtro de esa columna.",
    q7: "La continuidad y unicidad permiten desplazar periodos correctamente.",
    q8: "La función devuelve las fechas del periodo equivalente del año anterior.",
    q9: "YTD significa acumulado desde el inicio del año hasta el periodo visible.",
    q10: "Reducir las columnas y filas recorridas disminuye trabajo del motor.",
    q11: "DIVIDE permite definir una salida segura si el denominador es cero.",
    q12: "Un tablero ejecutivo comienza por el hallazgo que orienta una decisión."
  };

  const quizForm = document.getElementById("quizForm");
  const submitQuiz = document.getElementById("submitQuiz");
  const quizResult = document.getElementById("quizResult");
  const attemptCount = document.getElementById("attemptCount");
  let attempts = storage.get("dax-quiz-attempts", 0);
  attemptCount.textContent = attempts;

  function updateAnsweredCount() {
    const data = new FormData(quizForm);
    const answered = Object.keys(answers).filter((name) => data.has(name)).length;
    document.getElementById("answeredCount").textContent = answered;
    submitQuiz.disabled = answered !== Object.keys(answers).length;
    document.getElementById("quizHint").textContent =
      answered === Object.keys(answers).length
        ? "Todo listo. Corrige cuando quieras."
        : `Faltan ${Object.keys(answers).length - answered} preguntas por responder.`;
  }

  quizForm.addEventListener("change", updateAnsweredCount);

  quizForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(quizForm);
    let correct = 0;

    Object.entries(answers).forEach(([name, answer], index) => {
      const selected = data.get(name);
      const fieldset = quizForm.querySelector(`[data-question="${index + 1}"]`);
      const isCorrect = selected === answer;
      if (isCorrect) correct += 1;

      fieldset.classList.toggle("is-correct", isCorrect);
      fieldset.classList.toggle("is-incorrect", !isCorrect);
      fieldset.querySelector(".feedback").textContent = isCorrect
        ? `Correcto. ${explanations[name]}`
        : `Revisa: ${explanations[name]}`;

      fieldset.querySelectorAll("label").forEach((label) => {
        const input = label.querySelector("input");
        label.classList.toggle("correct-answer", input.value === answer);
        label.classList.toggle("wrong-answer", input.checked && input.value !== answer);
        input.disabled = true;
      });
    });

    attempts += 1;
    storage.set("dax-quiz-attempts", attempts);
    attemptCount.textContent = attempts;

    const percent = Math.round((correct / Object.keys(answers).length) * 100);
    const passed = correct >= 9;
    const previousBest = storage.get("dax-quiz-best", 0);
    storage.set("dax-quiz-best", Math.max(previousBest, percent));

    document.getElementById("scoreValue").textContent = `${percent}%`;
    document.getElementById("resultEyebrow").textContent = passed ? "Curso aprobado" : "Aún puedes mejorar";
    document.getElementById("resultTitle").textContent = passed
      ? "Ya puedes llevar DAX al negocio"
      : "Repasa y vuelve a intentarlo";
    document.getElementById("resultMessage").textContent = passed
      ? `Lograste ${correct} de 12 respuestas correctas. Dominas las decisiones esenciales para construir medidas, controlar filtros y analizar el tiempo.`
      : `Lograste ${correct} de 12 respuestas correctas. Revisa las explicaciones marcadas y vuelve a intentarlo; necesitas 9 para aprobar.`;

    quizResult.hidden = false;
    submitQuiz.disabled = true;
    quizResult.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.getElementById("retryQuiz").addEventListener("click", () => {
    quizForm.reset();
    quizForm.querySelectorAll(".question").forEach((fieldset) => {
      fieldset.classList.remove("is-correct", "is-incorrect");
      fieldset.querySelector(".feedback").textContent = "";
      fieldset.querySelectorAll("label").forEach((label) => {
        label.classList.remove("correct-answer", "wrong-answer");
        label.querySelector("input").disabled = false;
      });
    });
    quizResult.hidden = true;
    updateAnsweredCount();
    quizForm.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  updateProgress();
  updateLabReadiness();
  updateAnsweredCount();

  const hashPage = window.location.hash.slice(1).split("/")[0];
  const initialPage = validPage(hashPage)
    ? hashPage
    : storage.get("dax-last-page", "inicio");
  showPage(initialPage, { scroll: false, updateHash: false });
})();
