export function el(tag, className = "", content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

export function svg(tag, attributes = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

export function button(label, onClick, { primary = false, disabled = false, className = "" } = {}) {
  const node = el("button", "button", label);
  node.type = "button";
  node.disabled = disabled;
  if (primary) node.classList.add("primary");
  if (className.trim()) node.classList.add(...className.trim().split(/\s+/));
  node.addEventListener("click", onClick);
  return node;
}

export function option(title, detail, onClick, { disabled = false, stacked = false } = {}) {
  const node = button("", onClick, { disabled, className: stacked ? "option-row stacked" : "option-row" });
  node.append(el("span", "", title));
  if (detail) node.append(el("small", "", detail));
  return node;
}

export function createModal(node, pause) {
  let dismiss = null;

  node.addEventListener("cancel", (event) => {
    event.preventDefault();
    dismiss?.();
  });

  return {
    get open() { return node.open; },
    close() {
      dismiss = null;
      if (node.open) node.close();
    },
    show({ title, kicker, accent = "amber", story = false, layout = "", content = [], actions = [], onDismiss }) {
      pause();
      dismiss = onDismiss;
      node.className = story ? "story" : layout;
      node.dataset.accent = accent;
      const header = el("header", "dialog-header");
      const label = el("div");
      if (kicker) label.append(el("p", "dialog-kicker", kicker));
      const heading = el("h2", "", title);
      heading.id = "dialog-title";
      label.append(heading);
      header.append(label);

      if (onDismiss) {
        const close = button("×", onDismiss, { className: "plain dialog-close" });
        close.setAttribute("aria-label", "關閉視窗");
        header.append(close);
      }
      const body = el("div", "dialog-body");
      body.append(...content);
      const footer = el("footer", "dialog-footer");
      footer.append(...actions);
      node.replaceChildren(header, body, footer);
      if (!node.open) node.showModal();

      const focus = actions.find((action) => action.matches("button.primary:not(:disabled)"))
        ?? actions.find((action) => action.matches("button:not(:disabled)"))
        ?? node.querySelector("button:not(:disabled)");
      focus?.focus({ preventScroll: true });
    },
  };
}
