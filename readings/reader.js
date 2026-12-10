(() => {
  "use strict";

  const id = document.body.dataset.paperId;
  const catalog = window.paperReadingCatalog || [];
  const index = catalog.findIndex(paper => paper.id === id);
  if (index === -1) return;

  const base = new URL(".", document.currentScript.src);
  const storageKey = `paper-reading.favorite.${id}`;
  const controls = document.createElement("nav");
  controls.className = "paper-controls";
  controls.setAttribute("aria-label", "论文翻阅");
  const row = document.createElement("div");
  row.className = "paper-controls-inner";
  const favorite = document.createElement("button");
  favorite.type = "button";

  function move(label, paper, relation) {
    const item = document.createElement(paper ? "a" : "span");
    item.textContent = label;
    if (paper) {
      item.href = new URL(paper.path, base).href;
      item.rel = relation;
    } else {
      item.setAttribute("aria-disabled", "true");
    }
    return item;
  }

  function updateFavorite(saved) {
    favorite.setAttribute("aria-pressed", String(saved));
    favorite.textContent = saved ? "✓ 已收藏" : "☆ 收藏";
  }

  let saved = false;
  try {
    saved = localStorage.getItem(storageKey) === "1";
  } catch {}
  updateFavorite(saved);
  favorite.addEventListener("click", () => {
    saved = !saved;
    try {
      if (saved) localStorage.setItem(storageKey, "1");
      else localStorage.removeItem(storageKey);
    } catch {}
    updateFavorite(saved);
  });

  row.append(move("‹ 上一篇", catalog[index - 1], "prev"), favorite,
             move("下一篇 ›", catalog[index + 1], "next"));
  controls.append(row);
  document.body.append(controls);
})();
