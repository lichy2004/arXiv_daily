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

  function isSaved(paperId) {
    try {
      return localStorage.getItem(`paper-reading.favorite.${paperId}`) === "1";
    } catch {
      return false;
    }
  }

  let saved = isSaved(id);
  updateFavorite(saved);
  favorite.addEventListener("click", () => {
    saved = !saved;
    try {
      if (saved) localStorage.setItem(storageKey, "1");
      else localStorage.removeItem(storageKey);
    } catch {}
    updateFavorite(saved);
  });

  const exportButton = document.createElement("button");
  exportButton.type = "button";
  exportButton.textContent = "导出收藏";
  exportButton.className = "paper-export";
  document.querySelector("footer").append(exportButton);
  exportButton.addEventListener("click", () => {
    const links = catalog.flatMap(paper => {
      const arxiv = /^arxiv:(\d{4}\.\d{4,5})$/.exec(paper.id);
      return arxiv && isSaved(paper.id)
        ? [`https://arxiv.org/abs/${arxiv[1]}`] : [];
    });
    const dialog = document.createElement("dialog");
    dialog.className = "paper-export-dialog";
    const heading = document.createElement("h2");
    heading.textContent = links.length ? `收藏的论文（${links.length} 篇）` : "当前浏览器暂无收藏";
    dialog.append(heading);
    if (links.length) {
      const list = document.createElement("textarea");
      list.readOnly = true;
      list.rows = Math.min(links.length + 1, 8);
      list.value = links.join("\n");
      list.setAttribute("aria-label", "收藏论文的 arXiv 链接");
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = "复制全部";
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(list.value);
          copy.textContent = "已复制";
        } catch {
          list.focus();
          list.select();
        }
      };
      dialog.append(list, copy);
    }
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "关闭";
    close.onclick = () => dialog.close();
    dialog.append(close);
    dialog.addEventListener("close", () => dialog.remove(), {once: true});
    document.body.append(dialog);
    dialog.showModal();
  });

  row.append(move("‹ 上一篇", catalog[index - 1], "prev"), favorite,
             move("下一篇 ›", catalog[index + 1], "next"));
  controls.append(row);
  document.body.append(controls);
})();
