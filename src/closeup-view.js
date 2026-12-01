import { Phase } from "./game.js";
import { button, el, svg } from "./ui.js";

const transform = (part, center) =>
  "translate(" + part.x + " " + part.y + ") rotate(" + part.angle + ") translate(" + -center[0] + " " + -center[1] + ")";

export function createCloseUp(root, game, { back, inventory, read, friends, changed, returnToDialogue }) {
  const { closeUps, puzzle, records } = game.chapter;
  const hints = new Map();
  let board = false;
  let selectedItem = null;
  let selectedPiece = null;
  let feedback = "";

  function begin() {
    board = false;
    selectedItem = null;
    selectedPiece = null;
    feedback = "";
  }

  function showHint(scene) {
    const tag = game.state.closeUp + (board ? "-board" : "");
    const next = Math.min(hints.get(tag) ?? 0, scene.hints.length - 1);
    hints.set(tag, next + 1);
    feedback = scene.hints[next];
    render();
  }

  function operate(id) {
    const result = game.interactScene(id, selectedItem);
    feedback = result.message ?? result.action?.feedback ?? "";
    if (!result.ok) return render();
    if (result.action.requiresItem) selectedItem = null;
    if (result.action.intent === "board") board = true;
    changed(result);
    if (result.action.intent === "friends") friends();
    else if (result.action.read) read(result.action.read, {
      title: "整理過的手機訊息", deep: result.action.deep,
      firstPhone: game.state.phase === Phase.EXPLORATION && result.added?.includes(game.chapter.crossroads.trigger),
    });
  }

  function place(id, x, y, rotate = false) {
    const result = game.placePiece(id, x, y, rotate);
    feedback = result.message ?? (game.has(puzzle.reward) ? "成功還原社團活動通知單！"
      : game.pieces[id].snapped ? "紙張的邊緣接上了。" : "留意紙張的方向和撕裂的邊。");
    if (result.ok) changed(result);
    else render();
  }

  function rotateSelected() {
    if (!board || !selectedPiece || game.has(puzzle.reward)) return;
    const part = game.pieces[selectedPiece];
    place(selectedPiece, part.x, part.y, true);
  }

  function dragPiece(stage, node, id, frame) {
    const piece = puzzle.pieces[id];
    let drag = null;
    const local = (event) => {
      const rect = stage.getBoundingClientRect();
      return [(event.clientX - rect.left) * puzzle.width / rect.width, (event.clientY - rect.top) * puzzle.height / rect.height];
    };
    function highlight() {
      selectedPiece = id;
      for (const part of stage.querySelectorAll(".puzzle-piece")) part.dataset.selected = String(part === node);
      frame.querySelector("[data-rotate]").disabled = false;
    }
    node.addEventListener("focus", highlight);
    node.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || drag) return;
      event.preventDefault();
      highlight();
      const part = game.pieces[id];
      const [x, y] = local(event);
      drag = { id: event.pointerId, from: part, dx: x - part.x, dy: y - part.y };
      node.dataset.dragging = "true";
      node.parentElement.append(node);
      node.setPointerCapture(event.pointerId);
    });
    node.addEventListener("pointermove", (event) => {
      if (drag?.id !== event.pointerId) return;
      const [x, y] = local(event);
      node.setAttribute("transform", transform({ ...drag.from, x: x - drag.dx, y: y - drag.dy }, piece.center));
    });
    node.addEventListener("pointerup", (event) => {
      if (drag?.id !== event.pointerId) return;
      const [x, y] = local(event);
      const { dx, dy } = drag;
      drag = null;
      place(id, x - dx, y - dy);
    });
    const cancelDrag = () => {
      drag = null;
      node.removeAttribute("data-dragging");
      node.setAttribute("transform", transform(game.pieces[id], piece.center));
    };
    node.addEventListener("pointercancel", cancelDrag);
    node.addEventListener("lostpointercapture", () => { if (drag) cancelDrag(); });
    node.addEventListener("keydown", (event) => {
      const moves = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
      const direction = moves[event.key];
      if (!direction && event.code !== "KeyR") return;
      event.preventDefault();
      const part = game.pieces[id];
      place(id, part.x + (direction?.[0] ?? 0), part.y + (direction?.[1] ?? 0), event.code === "KeyR");
      root.querySelector('[data-piece="' + id + '"]')?.focus({ preventScroll: true });
    });
  }

  function drawPuzzle(stage, frame) {
    const canvas = svg("svg", { viewBox: "0 0 " + puzzle.width + " " + puzzle.height, class: "puzzle-layer" });
    if (game.has(puzzle.reward)) {
      canvas.innerHTML = '<g transform="translate(' + puzzle.origin.join(" ") + ')">' + puzzle.art() + '</g>';
      stage.dataset.noticeComplete = "true";
      stage.append(canvas);
      return;
    }
    const definitions = svg("defs");
    canvas.append(definitions);
    for (const [id, piece] of Object.entries(puzzle.pieces)) {
      if (!game.has(id)) continue;
      const part = game.pieces[id];
      const mask = svg("clipPath", { id: "notice-clip-" + id });
      mask.append(svg("path", { d: piece.shape }));
      definitions.append(mask);
      const layer = svg("g", {
        transform: transform(part, piece.center), class: "puzzle-piece", tabindex: "0", role: "button",
        "aria-label": "碎片 " + piece.name + "，" + part.angle + " 度" + (part.snapped ? "，已吸附" : ""),
        "data-piece": id, "data-angle": part.angle, "data-snapped": part.snapped, "data-selected": selectedPiece === id,
      });
      const ink = svg("g", { "clip-path": "url(#notice-clip-" + id + ")", class: "puzzle-ink" });
      ink.innerHTML = puzzle.art();
      const face = svg("path", { d: piece.shape, class: "puzzle-face" });
      layer.append(face, ink);
      dragPiece(stage, layer, id, frame);
      canvas.append(layer);
    }
    stage.append(canvas);
  }

  function render() {
    const sceneId = game.state.closeUp;
    const scene = closeUps[sceneId];
    if (!scene) return;
    root.dataset.scene = sceneId;
    root.dataset.board = String(board);
    const complete = game.has(puzzle.reward);
    const count = Object.keys(puzzle.pieces).filter((id) => game.has(id)).length;
    const frame = el("div", "closeup-frame");
    const head = el("header", "closeup-head");
    const title = el("div");
    title.append(el("p", "chapter-label", scene.place), el("h1", "", board ? records[puzzle.reward].title : scene.title));
    title.lastElementChild.id = "closeup-title";
    const tools = el("div", "closeup-controls");
    const backLabel = board ? "返回桌面" : "返回地圖";
    const backControl = button(backLabel, () => {
      if (!board) return back();
      board = false;
      selectedPiece = null;
      feedback = "";
      render();
    }, { className: "plain compact" });
    backControl.dataset.closeupBack = "true";
    tools.append(backControl, button("提示", () => showHint(scene), { className: "plain compact" }));
    head.append(title, tools);
    frame.append(head);

    const stage = el("div", "closeup-stage");
    stage.setAttribute("aria-label", board ? "放置通知單碎片的桌墊" : scene.title + "互動場景");
    stage.innerHTML = scene.art({ ...game.sceneContext, board });
    if (board) {
      drawPuzzle(stage, frame);
    } else {
      for (const [key, action] of Object.entries(scene.actions)) {
        if (action.when && !action.when(game.sceneContext)) continue;
        const node = button("", () => operate(key), { className: "hotspot" });
        node.dataset.hotspot = key;
        node.setAttribute("aria-label", action.label);
        node.title = action.label;
        const [x, y, w, h] = action.at;
        Object.assign(node.style, { left: (x / 10) + "%", top: (y / 5.35) + "%",
          width: (w / 10) + "%", height: (h / 5.35) + "%" });
        stage.append(node);
      }
    }
    frame.append(stage);

    const footer = el("div", "closeup-foot");
    const message = el("p", "closeup-status", feedback || (board
      ? complete ? "通知單已還原，可以查看完整內容。" : "把碎片拖到桌墊上。轉對方向、接近位置時，紙片會吸附。"
      : typeof scene.guide === "function" ? scene.guide(game.sceneContext) : scene.guide));
    message.setAttribute("role", "status");
    footer.append(message);
    const actions = el("div", "closeup-controls");
    if (board) {
      actions.append(el("span", "closeup-count", "碎片 " + count + " / " + Object.keys(puzzle.pieces).length));
      if (complete) actions.append(button("閱讀通知單", () => read([puzzle.reward]), { primary: true, className: "compact" }));
      else {
        const rotate = button("旋轉 90°", rotateSelected, { disabled: !selectedPiece, className: "compact" });
        rotate.dataset.rotate = "true";
        actions.append(rotate, button("重設拼組", () => {
          const result = game.resetPieces();
          feedback = result.message ?? "碎片回到桌面兩側。";
          selectedPiece = null;
          render();
        }, { disabled: count === 0, className: "plain compact" }));
      }
    } else {
      const usable = [...new Set(Object.values(scene.actions)
        .filter((action) => action.requiresItem && (!action.when || action.when(game.sceneContext)))
        .map((action) => action.requiresItem))];
      for (const id of usable.filter((item) => game.has(item))) {
        const select = button(records[id].title, () => {
          selectedItem = selectedItem === id ? null : id;
          feedback = selectedItem ? "已選擇" + records[id].title + "。點擊要使用的物件。" : "";
          render();
        }, { className: "compact " + (selectedItem === id ? "is-selected" : "") });
        select.dataset.useItem = id;
        select.setAttribute("aria-pressed", String(selectedItem === id));
        actions.append(select);
      }
    }
    actions.append(button("背包", inventory, { className: "compact plain" }));
    const active = game.state.investigation;
    if (active) {
      const resume = button(active.done ? "返回目前對話" : "暫停調查，返回對話", returnToDialogue,
        { primary: active.done, className: "compact" });
      resume.dataset.resumeDialogue = "true";
      actions.append(resume);
    }
    footer.append(actions);
    frame.append(footer);
    root.replaceChildren(frame);
  }

  return { begin, render, rotateSelected, clearHints: () => hints.clear(), back: () => root.querySelector("[data-closeup-back]")?.click() };
}
