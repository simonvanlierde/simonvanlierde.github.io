interface Entry {
  url: string;
  excerpt: string;
  meta: { title: string; type?: string };
}

interface Hit {
  data(): Promise<Entry>;
}

interface Pagefind {
  search(query: string, options: { filters: Record<string, string> }): Promise<{ results: Hit[] }>;
}

const dialog = document.querySelector<HTMLDialogElement>("#site-search");
if (dialog?.showModal) {
  const field = <T extends HTMLElement>(selector: string) => {
    const element = dialog.querySelector<T>(selector);
    if (!element) throw new Error(`Search control missing: ${selector}`);
    return element;
  };
  const input = field<HTMLInputElement>("#site-search-query");
  const type = field<HTMLSelectElement>("#site-search-type");
  const stage = field<HTMLSelectElement>("#site-search-stage");
  const status = field<HTMLParagraphElement>(".site-search__status");
  const list = field<HTMLOListElement>("ol");
  const clear = field<HTMLButtonElement>(".site-search__clear");
  const more = field<HTMLButtonElement>(".site-search__more");
  const shortcut = field<HTMLInputElement>(".site-search__shortcut input");
  const triggers = document.querySelectorAll<HTMLElement>("[data-site-search-open]");
  const shortcutKey = "site-search-slash-off";
  try {
    shortcut.checked = localStorage.getItem(shortcutKey) !== "1";
  } catch {
    // The preference still works on this page if storage is blocked.
  }
  let pagefind: Promise<Pagefind> | undefined;
  let opener: HTMLElement | null = null;
  let version = 0;
  let timer: ReturnType<typeof setTimeout>;
  let hits: Hit[] = [];
  let shown = 0;

  const getIndex = () => {
    const path = "/pagefind/pagefind.js";
    pagefind ??= import(/* @vite-ignore */ path).catch((error) => {
      pagefind = undefined;
      throw error;
    });
    return pagefind;
  };

  function result(entry: Entry) {
    const row = document.createElement("li");
    const link = document.createElement("a");
    const kind = document.createElement("span");
    const snippet = document.createElement("p");
    link.href = entry.url;
    link.textContent = entry.meta.title;
    kind.textContent = entry.meta.type ?? "";
    // Pagefind HTML-escapes source text before adding its own <mark> tags.
    snippet.innerHTML = entry.excerpt;
    row.append(link, kind, snippet);
    return row;
  }

  function showError() {
    status.textContent = "Search is unavailable. Use the work index or browse all notes below.";
    list.replaceChildren();
    more.hidden = true;
  }

  async function showBatch(request: number, moveFocus = false) {
    more.disabled = true;
    try {
      const entries = await Promise.all(hits.slice(shown, shown + 8).map((hit) => hit.data()));
      if (request !== version) return;
      const rows = entries.map(result);
      list.append(...rows);
      shown += rows.length;
      more.hidden = shown >= hits.length;
      if (moveFocus) rows[0]?.querySelector("a")?.focus();
    } finally {
      if (request === version) more.disabled = false;
    }
  }

  async function search(query: string, request: number) {
    const filters: Record<string, string> = {};
    if (type.value) filters.Type = type.value;
    if (type.value === "Project" && stage.value) filters.Stage = stage.value;
    try {
      const index = await getIndex();
      const { results } = await index.search(query, { filters });
      if (request !== version) return;
      hits = results;
      shown = 0;
      if (!hits.length) {
        status.textContent = `No results for “${query}”. Try a shorter term or change the filters.`;
        return;
      }
      await showBatch(request);
      if (request === version) status.textContent = hits.length === 1 ? "1 result" : `${hits.length} results`;
    } catch {
      if (request === version) showError();
    }
  }

  function update() {
    clearTimeout(timer);
    const request = ++version;
    const query = input.value.trim();
    const stageLabel = stage.closest("label");
    if (stageLabel) stageLabel.hidden = type.value !== "Project";
    if (type.value !== "Project") stage.value = "";
    clear.hidden = input.value.length === 0;
    more.hidden = true;
    list.replaceChildren();
    status.textContent = query ? "Searching…" : "Search project pages, notes, the CV and the rest of the site.";
    if (query) timer = setTimeout(() => void search(query, request), 160);
  }

  let restore = history.state?.siteSearch;
  list.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || !event.target.closest("a")) return;
    history.replaceState(
      { ...history.state, siteSearch: { query: input.value, type: type.value, stage: stage.value } },
      "",
    );
  });

  function open(source: HTMLElement | null) {
    if (dialog?.open) return;
    opener = source;
    dialog?.showModal();
    if (restore) {
      input.value = restore.query;
      type.value = restore.type;
      stage.value = restore.stage;
      restore = null;
      update();
    }
    input.focus();
    input.select();
  }

  for (const trigger of triggers) {
    if (trigger instanceof HTMLAnchorElement) {
      trigger.setAttribute("role", "button");
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.addEventListener("keydown", (event) => {
        if (event.key === " ") {
          event.preventDefault();
          open(trigger);
        }
      });
    }
    trigger.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
      event.preventDefault();
      open(trigger);
    });
  }

  function syncShortcut() {
    for (const trigger of triggers) {
      if (shortcut.checked) trigger.setAttribute("aria-keyshortcuts", "/");
      else trigger.removeAttribute("aria-keyshortcuts");
    }
  }
  syncShortcut();
  shortcut.addEventListener("change", () => {
    syncShortcut();
    try {
      if (shortcut.checked) localStorage.removeItem(shortcutKey);
      else localStorage.setItem(shortcutKey, "1");
    } catch {
      // The preference still works on this page if storage is blocked.
    }
  });

  document.addEventListener("keydown", (event) => {
    if (
      !shortcut.checked ||
      event.key !== "/" ||
      event.repeat ||
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      dialog.open ||
      document.querySelector("dialog[open]") ||
      (event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.closest("input, textarea, select, [role='textbox']")))
    )
      return;
    event.preventDefault();
    open(
      document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : document.querySelector<HTMLElement>(".site-header__search"),
    );
  });

  dialog.addEventListener("keydown", (event) => {
    // Firefox clears a search input before closing the dialog on Escape.
    if (event.key === "Escape" && event.target === input && !event.isComposing) {
      event.preventDefault();
      dialog.close();
    }
  });
  dialog.querySelector(".site-search__close")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
        dialog.close();
    }
  });
  dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
  input.addEventListener("input", update);
  type.addEventListener("change", update);
  stage.addEventListener("change", update);
  clear.addEventListener("click", () => {
    input.value = "";
    input.focus();
    update();
  });
  more.addEventListener("click", () => {
    const request = version;
    void showBatch(request, true).catch(() => {
      if (request === version) showError();
    });
  });
}
