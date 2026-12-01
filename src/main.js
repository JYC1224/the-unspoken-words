import { ch01 as chapter } from "./chapters/ch01.js";
import { makeRoomArt, paintRoom } from "./chapters/ch01-art.js";
import { familyArt } from "./chapters/ch01-illustrations.js";
import { createCloseUp } from "./closeup-view.js";
import { createDialogueView } from "./dialogue-view.js";
import { Game, Phase, View, createLegacyStore } from "./game.js";
import { Discovery, zoneAt, zoneName } from "./room.js";
import { button, createModal, el, option, svg } from "./ui.js";

const game = new Game(chapter);
const { room, records } = chapter;
const legacy = createLegacyStore(chapter, () => window.localStorage);
const get = (id) => document.getElementById(id);
const titleScreen = get("title-screen");
const playScreen = get("play-screen");
const closeUpScreen = get("closeup-screen");
const dialogueScreen = get("dialogue-screen");
const resultScreen = get("result-screen");
const hud = get("hud");
const bagButton = get("inventory-button");
const notice = get("notification");
const canvas = get("game-map");
const art = makeRoomArt(chapter);
const context = canvas.getContext("2d");
canvas.width = room.columns * room.tileSize;
canvas.height = room.rows * room.tileSize;

const movement = {
  ArrowUp: [0, -1, "up"], KeyW: [0, -1, "up"], ArrowDown: [0, 1, "down"], KeyS: [0, 1, "down"],
  ArrowLeft: [-1, 0, "left"], KeyA: [-1, 0, "left"], ArrowRight: [1, 0, "right"], KeyD: [1, 0, "right"],
};
const stepTime = 112;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const held = new Set();
const reveals = new Map();
const hints = new Set();
let motion = null;
let facing = "down";
let lastBump = null;
let markers = [];
let noticeTimeout;
let saved = true;

const modal = createModal(get("dialog"), clearInput);
const closeModal = () => modal.close();
const closeUp = createCloseUp(closeUpScreen, game, {
  back: leaveScene, inventory: openInventory, read: openRecords, friends: openFriends, changed, returnToDialogue,
});
const dialogue = createDialogueView(dialogueScreen, game, modal, {
  portrait: familyArt, inventory: openInventory, changed, onEnding: showEnding,
});

function clearInput() {
  held.clear();
  lastBump = null;
  if (motion) {
    motion = null;
    refreshMap();
  }
}

function hideNotice() {
  window.clearTimeout(noticeTimeout);
  notice.hidden = true;
}

function notify(copy, delay = 5000) {
  get("notice-copy").textContent = copy;
  notice.hidden = false;
  window.clearTimeout(noticeTimeout);
  noticeTimeout = window.setTimeout(hideNotice, delay);
}

function firstHint(id, copy) {
  if (hints.has(id)) return;
  hints.add(id);
  notify(copy);
}

function changed(result = {}) {
  render();
  if (result.invited) notify("媽媽：「" + chapter.invitation.line + "」\n準備好後，可以去客廳找她。", 8500);
  if (result.completed) notify("已取得新的調查資訊。可以返回目前的對話。", 6500);
}

function startStep(key, now) {
  const [dx, dy, direction] = movement[key];
  facing = direction;
  const from = game.state.position;
  const before = game.state.currentZone;
  const discovered = game.state.discoveredRooms.size;
  const problem = game.move([dx, dy]);
  if (problem) {
    if (problem === "shortcut" && lastBump !== key) {
      lastBump = key;
      notify("側門關著。靠近滑門按 E，可以移開擋住的雜物。");
    }
    return;
  }
  lastBump = null;
  const crossed = before !== game.state.currentZone;
  if (discovered < game.state.discoveredRooms.size) {
    if (!reducedMotion.matches) reveals.set(game.state.currentZone, now);
    notify("新區域已揭露 · " + room.zones[game.state.currentZone].label);
  }
  motion = { from, to: game.state.position, crossed, start: now };
}

function centeredRoom(ctx, zone, view) {
  const scene = art[zone];
  const { width, height } = ctx.canvas;
  const scale = Math.min(width / (scene.canvas.width + 28), height / (scene.canvas.height + 28));
  ctx.fillStyle = "#141c27";
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate((width - scene.canvas.width * scale) / 2 - scene.x * scale,
    (height - scene.canvas.height * scale) / 2 - scene.y * scale);
  ctx.scale(scale, scale);
  paintRoom(ctx, art, chapter, { ...view, discovered: new Set([zone]) });
  ctx.restore();
}

function frame(now) {
  if (!playScreen.hidden) {
    if (motion && now - motion.start >= stepTime) {
      const crossed = motion.crossed;
      motion = null;
      if (crossed) refreshMap();
      else syncNearby();
    }
    if (!motion && held.size && game.canMove && !modal.open) startStep([...held].at(-1), now);
    const state = game.state;
    if (state.phase === Phase.ENDING) {
      centeredRoom(context, state.currentZone, { position: state.position, facing: "up", cool: true, ...game.sceneContext });
    } else {
      const fraction = motion ? Math.min(1, (now - motion.start) / stepTime) : 1;
      const position = motion ? motion.from.map((value, index) => value + (motion.to[index] - value) * fraction) : state.position;
      paintRoom(context, art, chapter, {
        position, facing, stride: motion && !reducedMotion.matches ? (motion.to[0] + motion.to[1]) % 2 ? 1 : -1 : 0,
        cool: state.phase !== Phase.EXPLORATION, discovered: state.discoveredRooms, shortcuts: state.openShortcuts,
        markers, nearby: game.nearby, now, reveals,
        companion: state.discoveredRooms.has("E") ? chapter.objects.OBJ_MOTHER.tile : null,
        ...game.sceneContext,
      });
    }
  }
  window.requestAnimationFrame(frame);
}

function syncNearby() {
  const nearby = game.nearby;
  const prompt = get("nearby");
  prompt.dataset.nearby = nearby ?? "";
  if (!nearby) {
    prompt.textContent = game.canMove ? "靠近物件時按 E 查看。" : "";
    return;
  }
  const object = chapter.objects[nearby] ?? room.doors[nearby];
  let verb = object.verb ?? "查看" + object.title;
  if (room.doors[nearby]) verb = game.state.openShortcuts.has(nearby) ? "側門已開啟" : "移開側門旁的雜物";
  if (nearby === chapter.invitation.at && game.state.investigation) verb = "返回目前對話";
  const control = button(verb, interact, { className: "plain compact interact-link" });
  prompt.replaceChildren(el("kbd", "", "E"), control);
}

function mapDiagram() {
  const map = el("div", "home-route");
  map.setAttribute("aria-label", "已知房間與入口");
  const routes = svg("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" });
  map.append(routes);
  const explored = new Map(Object.keys(room.zones).map((id) => [id, game.discoveryOf(id)]));
  const shown = (id) => explored.get(id) !== Discovery.UNDISCOVERED;
  for (const [id, door] of Object.entries(room.doors)) {
    const [from, to] = door.between;
    const locked = door.shortcut && !game.state.openShortcuts.has(id);
    if (locked ? !door.between.some((zone) => game.state.discoveredRooms.has(zone)) : !shown(from) || !shown(to)) continue;
    const [start, end] = shown(from) ? [from, to] : [to, from];
    const [x1, y1] = room.zones[start].map;
    let [x2, y2] = room.zones[end].map;
    if (!shown(end)) {
      x2 = x1 + (x2 - x1) * .37;
      y2 = y1 + (y2 - y1) * .37;
    }
    const edge = svg("line", { x1, y1, x2, y2, "data-door": id,
      class: locked ? "route-closed" : door.shortcut ? "route-shortcut" : "route-open" });
    routes.append(edge);
  }
  for (const [id, zone] of Object.entries(room.zones)) {
    if (!shown(id)) continue;
    const known = explored.get(id) === Discovery.DISCOVERED;
    const status = id === game.state.currentZone ? "current" : "reachable";
    const cell = el("div", "zone-cell " + status + (known ? "" : " fogged"));
    cell.style.left = zone.map[0] + "%";
    cell.style.top = zone.map[1] + "%";
    cell.dataset.zone = id;
    cell.dataset.status = status;
    cell.dataset.discovery = explored.get(id);
    const label = el("span", "zone-name");
    label.append(el("b", "", known ? id : "?"), el("span", "", known ? zone.label : "未知入口"));
    cell.append(label);
    map.append(cell);
  }
  return map;
}

function openMap() {
  if (!game.canMove) return;
  modal.show({ title: "住宅地圖", kicker: zoneName(room, game.state.currentZone),
    content: [mapDiagram(), el("p", "muted", "未知入口會在走近後揭露。虛線是尚未開啟的側門。")],
    onDismiss: closeModal, actions: [button("返回", closeModal)] });
}

function refreshMap() {
  const state = game.state;
  const position = get("room-position");
  position.dataset.room = state.currentZone;
  position.textContent = zoneName(room, state.currentZone) + " · " + chapter.time;
  markers = game.canMove ? Object.entries(chapter.objects).filter(([, object]) =>
    state.discoveredRooms.has(zoneAt(room, object.at)) && (object.awards || object.closeUp || object === chapter.objects[chapter.invitation.at]))
    .map(([id, object]) => ({ id, tile: object.tile, active: !object.awards || object.awards.some((key) => !game.has(key)) })) : [];
  for (const [id, door] of Object.entries(room.doors)) {
    if (game.canMove && door.shortcut && door.between.some((zone) => state.discoveredRooms.has(zone))) {
      markers.push({ id, tile: door.tile, active: !state.openShortcuts.has(id) });
    }
  }
  syncNearby();
}

function drawHUD() {
  const state = game.state;
  const active = state.investigation;
  hud.hidden = !game.canMove;
  get("exploration-prompt").hidden = !game.canMove;
  if (hud.hidden) return;

  const task = el("section", "hud-section");
  task.append(el("h2", "hud-title", active ? "補充調查" : "目前目標"));
  if (active) {
    const target = el("p", "objective-label", active.target.title);
    target.dataset.activeTarget = active.id;
    task.append(target, el("p", "muted", active.done ? "已取得資料，可以返回對話。" : active.target.hint));
  } else {
    task.append(el("p", "objective-label", state.invitation ? "準備好後，可以到客廳和媽媽談談。" : chapter.explorationGoal));
    if (state.invitation) task.append(el("p", "muted hud-invitation", "「" + chapter.invitation.line + "」"));
  }

  const resources = el("section", "hud-section");
  const count = el("p", "hud-title split");
  const quota = el("span", "count", state.deepRemaining + " / " + chapter.deepLimit);
  quota.dataset.deepLeft = state.deepRemaining;
  count.append(el("strong", "", "深入調查"), quota);
  resources.append(count);
  if (active) resources.append(el("p", "muted", "補充調查剩餘 " + state.investigationRemaining + " 次"));
  const tools = el("div", "hud-tool-row");
  tools.append(button("背包", openInventory, { className: "plain compact" }), button("小地圖", openMap, { className: "plain compact" }));
  if (active) {
    const back = button(active.done ? "返回目前對話" : "暫停調查，返回對話", returnToDialogue,
      { primary: active.done, className: "compact" });
    back.dataset.resumeDialogue = "true";
    tools.append(back);
  }
  resources.append(tools);
  if (game.crossroadsPending && state.phase === Phase.EXPLORATION) {
    const reminder = el("p", "muted hud-invitation", "手機還有一則朋友的訊息。");
    resources.append(reminder);
  }
  hud.replaceChildren(task, resources);
}

function render() {
  const { phase, view, investigation } = game.state;
  titleScreen.hidden = phase !== Phase.TITLE;
  resultScreen.hidden = phase !== Phase.RESULT;
  closeUpScreen.hidden = view !== View.CLOSE_UP;
  dialogueScreen.hidden = view !== View.DIALOGUE;
  playScreen.hidden = !titleScreen.hidden || !resultScreen.hidden || !closeUpScreen.hidden || !dialogueScreen.hidden;
  playScreen.dataset.phase = phase;
  playScreen.dataset.view = view;
  playScreen.dataset.tone = phase === Phase.EXPLORATION ? "warm" : "cool";
  bagButton.hidden = !game.exploringHouse && !game.isTalking;
  if (!titleScreen.hidden) {
    const record = legacy.load();
    const label = get("last-record");
    label.hidden = !record;
    label.replaceChildren(el("strong", "", "上一次的記憶"), el("p", "", record?.summary));
  } else if (!resultScreen.hidden) showResult();
  else if (!closeUpScreen.hidden) closeUp.render();
  else if (!dialogueScreen.hidden) dialogue.render();
  else {
    get("phase-tag").textContent = investigation ? "補充調查" : "住宅探索";
    refreshMap();
    drawHUD();
  }
}

function openScene(id, portable = false) {
  clearInput();
  if (!game.openScene(id, portable)) return;
  closeModal();
  closeUp.begin();
  hideNotice();
  render();
  window.scrollTo(0, 0);
}

function leaveScene() {
  clearInput();
  if (!game.leaveScene()) return;
  hideNotice();
  render();
}

function returnToDialogue() {
  clearInput();
  if (game.state.view === View.CLOSE_UP) game.leaveScene();
  if (!game.leaveInvestigation()) return;
  closeModal();
  hideNotice();
  render();
  window.scrollTo(0, 0);
}

function linesCopy(lines, classes = "record-copy") {
  const box = el("div", classes);
  box.append(...lines.map((line) => el("p", "", line)));
  return box;
}

function openDeep(id, back) {
  const source = chapter.deep[id];
  const issue = game.deepProblem(id);
  if (game.has(source.reward)) return openRecords([source.reward], { back });
  const investigation = Boolean(game.state.investigation);
  const cost = investigation ? "成功後各使用一次深入調查和補充調查。" : "確認後使用 1 次深入調查機會。";
  modal.show({ title: source.title, kicker: "深入調查 · 剩餘 " + game.state.deepRemaining + " 次", onDismiss: back,
    content: [el("p", "", source.prompt), el("p", "muted", issue ?? cost)],
    actions: [button("返回", back), button("確認深入調查", () => {
      const result = game.investigateDeep(id);
      if (!result.ok) return notify(result.message);
      changed(result);
      openRecords([source.reward], { back });
    }, { primary: true, disabled: Boolean(issue) })],
  });
}

function openRecords(ids, options = {}) {
  const { title = records[ids[0]].title, deep, firstPhone, offerDeep = true } = options;
  const back = firstPhone ? () => { closeModal(); openFriends(); } : options.back ?? closeModal;
  const body = linesCopy(ids.flatMap((id) => records[id].lines ?? [records[id].summary]));
  const actions = [];
  if (deep && offerDeep) {
    const source = chapter.deep[deep];
    const checked = game.has(source.reward);
    const issue = checked ? null : game.deepProblem(deep);
    if (!issue || issue === "深入調查的機會已用完。") {
      if (issue) body.append(el("p", "muted", issue));
      const control = button(checked ? "重讀深入資料" : source.title, () => openDeep(deep, () => openRecords(ids, options)),
        { disabled: Boolean(issue), className: "compact" });
      control.dataset.deepAction = deep;
      actions.push(control);
    }
  }
  if (ids.includes("ITEM_PHONE") && game.canMove) actions.push(button("使用手機", () => openScene("phone", true), { primary: true }));
  actions.push(button("返回", back));
  modal.show({ title, onDismiss: back, content: [body], actions });
}

function openInventory() {
  if (!game.exploringHouse && !game.isTalking) return;
  const sections = { item: "功能道具", fragment: "謎題材料", information: "取得的資訊", deep: "深入調查", conversation: "談話中聽到的話" };
  const content = [];
  for (const [type, label] of Object.entries(sections)) {
    const group = el("section", "inventory-section");
    for (const id of game.effectiveOwned) {
      const record = records[id];
      if (record.category !== type) continue;
      const subtitle = !game.state.owned.has(id) ? "調查暫存 · " + record.summary : record.summary;
      const row = option(record.title, subtitle, () => openRecords([id], { back: openInventory }), { stacked: true });
      row.dataset.record = id;
      group.append(row);
    }
    if (!group.childElementCount) continue;
    group.prepend(el("h3", "", label));
    content.push(group);
  }
  modal.show({ title: "背包與資訊", onDismiss: closeModal,
    content: content.length ? content : [el("p", "muted", "還沒有取得道具或資訊。")],
    actions: [button("返回", closeModal)] });
}

function openFriends() {
  const { crossroadsChoice, phase, investigation } = game.state;
  const event = chapter.crossroads;
  if (!game.has(event.trigger)) return notify("先點開手機上的訊息摘要。");
  if (crossroadsChoice) {
    openRecords([event.choices[crossroadsChoice].reward], { title: "朋友的訊息", deep: "DEEP_FRIEND" });
    return;
  }
  if (phase !== Phase.EXPLORATION && (investigation?.id !== event.target || investigation.done)) {
    notify("朋友的訊息還沒回覆，可以在補充調查中選擇聯絡朋友。");
    return;
  }
  const actions = [];
  for (const [id, choice] of Object.entries(event.choices)) {
    const control = button(choice.label, () => {
      const result = game.chooseCrossroads(id);
      if (!result.ok) return notify(result.message);
      changed(result);
      modal.show({ title: "朋友的訊息", kicker: choice.label, onDismiss: closeModal,
        content: [linesCopy(["你：「" + choice.line + "」", ...records[choice.reward].lines])],
        actions: [button("返回手機", closeModal, { primary: true })] });
    });
    control.dataset.crossroads = id;
    actions.push(control);
  }
  actions.push(button("稍後再回覆", closeModal));
  modal.show({ title: event.title, content: [el("p", "story-copy", "「" + event.line + "」")], onDismiss: closeModal, actions });
}

function offerDialogue() {
  if (!game.offerMother()) return;
  render();
  const start = button("開始對話", () => {
    if (!game.startDialogue()) return;
    closeModal();
    hideNotice();
    render();
    const overlay = get("shift-overlay");
    overlay.hidden = false;
    window.setTimeout(() => {
      overlay.hidden = true;
      if (game.enterDialogue()) {
        render();
        window.scrollTo(0, 0);
      }
    }, reducedMotion.matches ? 0 : 520);
  }, { primary: true });
  start.dataset.startDialogue = "true";
  modal.show({ title: "媽媽", accent: "blue", story: true,
    content: [el("p", "story-copy", "「現在方便談一下嗎？」"), el("p", "muted", "開始後，仍可選擇兩項補充調查。")],
    onDismiss: closeModal, actions: [button("我想再準備一下", closeModal), start] });
}

function interact() {
  if (motion || modal.open || !game.canMove) return;
  const id = game.nearby;
  if (!id) return;
  if (room.doors[id]) {
    notify(game.openShortcut(id) ? "雜物移開了。走廊與客廳現在相通。" : "側門已開啟。");
    render();
    return;
  }
  if (id === chapter.invitation.at) {
    if (game.state.investigation) return returnToDialogue();
    return offerDialogue();
  }
  const object = chapter.objects[id];
  if (object.closeUp) return openScene(object.closeUp);
  if (!object.awards) return notify(object.hint);
  const result = game.inspectObject(id);
  if (!result.ok) return notify(result.message);
  changed(result);
  openRecords(object.awards, { title: object.title, deep: object.deep });
}

const outcomeNames = { completed: "完成", partial: "部分完成", incomplete: "未完成" };

function showEnding() {
  closeModal();
  hideNotice();
  const record = game.memoryRecord();
  saved = legacy.save(record);
  render();
  window.scrollTo(0, 0);
  modal.show({ title: chapter.ending.title, kicker: "主角臥室", accent: "blue", story: true,
    content: [linesCopy([...chapter.ending.lines, chapter.ending.outcome[record.objectiveResult]], "record-copy story-copy")],
    actions: [button("查看本章紀錄", () => {
      if (!game.finishEnding()) return;
      closeModal();
      render();
      window.scrollTo(0, 0);
    }, { primary: true })],
  });
}

function showResult() {
  const record = game.memoryRecord();
  const header = el("header", "result-heading");
  const name = el("div");
  name.append(el("p", "chapter-label", "CHAPTER 01 · 15 歲"));
  const title = el("h1", "", chapter.title);
  title.id = "result-title";
  name.append(title);
  header.append(name);
  const goals = el("article", "result-card");
  goals.dataset.outcome = record.objectiveResult;
  const number = record.goals.filter((goal) => goal.reached).length;
  goals.append(el("h2", "", "情境任務 · " + outcomeNames[record.objectiveResult]), el("p", "muted", "已達成 " + number + " / " + record.goals.length + " 項情境目標"));
  const list = el("ul", "result-goals");
  for (const goal of record.goals) {
    const line = el("li", goal.reached ? "reached" : "");
    line.dataset.goal = goal.id;
    line.dataset.reached = goal.reached;
    line.append(el("span", "", goal.title), el("small", "", goal.reached ? "已完成" : "尚未完成"));
    list.append(line);
  }
  goals.append(list);
  const memory = el("article", "result-card legacy-card");
  memory.dataset.memoryId = record.memoryId;
  const icon = el("span", "memory-icon", "◇");
  icon.setAttribute("aria-hidden", "true");
  memory.append(icon, el("h2", "", chapter.memory.title), el("p", "", record.summary));
  memory.append(el("p", "muted", "深入調查使用 " + record.deepUsed + " 次　補充調查使用 " + record.investigationUsed + " 次"));
  if (!saved) memory.append(el("p", "muted", "瀏覽器儲存功能未開放。本次紀錄可在此頁查看。"));
  const grid = el("div", "result-grid");
  grid.append(goals, memory);
  const tools = el("div", "result-actions");
  tools.append(button("返回主選單", () => { game.reset(); render(); }), button("重新遊玩第一關", start, { primary: true }));
  resultScreen.replaceChildren(header, grid, tools);
}

function start() {
  if (!game.start()) return;
  closeModal();
  clearInput();
  facing = "down";
  reveals.clear();
  hints.clear();
  closeUp.clearHints();
  hideNotice();
  render();
  window.scrollTo(0, 0);
  modal.show({ title: "回到房間", kicker: chapter.age + " 歲 · " + chapter.time, story: true,
    content: [linesCopy(chapter.intro, "record-copy story-copy")],
    actions: [button("開始探索", () => {
      if (!game.enterExploration()) return;
      closeModal();
      render();
      firstHint("move", "WASD 或方向鍵移動，靠近物件按 E。");
    }, { primary: true })],
  });
}

function help() {
  if (modal.open) return;
  const rows = game.isTalking ? [
    ["追問", "每個主題可以追問一次。"],
    ["出示證據", "前兩個主題可正式出示一次，選擇期間可以取消。"],
    ["補充調查", "選擇一個目標回到家中。完成才會使用機會。"],
  ] : game.state.view === View.CLOSE_UP ? [
    ["滑鼠", "點擊圖片中的物件。拼組時，按住碎片拖動。"],
    ["R", "選取碎片後旋轉 90°。可用方向鍵微調位置。"],
    ["Esc", "回到上一個畫面。"],
  ] : [
    ["WASD／方向鍵", "移動和探索住宅。"],
    ["E", "與身旁的物件互動。"],
    ["I", "查看背包與資訊。"],
  ];
  const copy = el("div", "help-controls");
  for (const [key, detail] of rows) {
    const row = el("p");
    row.append(el("kbd", "", key), el("span", "", detail));
    copy.append(row);
  }
  modal.show({ title: "操作說明", content: [copy], onDismiss: closeModal, actions: [button("返回", closeModal)] });
}

window.addEventListener("keydown", (event) => {
  if (modal.open) {
    if (event.repeat && ["Enter", "Space"].includes(event.code)) event.preventDefault();
    return;
  }
  if (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
  if (!event.repeat && event.code === "KeyI" && (game.exploringHouse || game.isTalking)) {
    event.preventDefault();
    return openInventory();
  }
  if (!event.repeat && event.code === "Escape" && game.state.view === View.CLOSE_UP) {
    event.preventDefault();
    return closeUp.back();
  }
  if (!event.repeat && event.code === "KeyR" && game.state.view === View.CLOSE_UP) return closeUp.rotateSelected();
  if (!game.canMove) return;
  if (Object.hasOwn(movement, event.code)) {
    event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    if (!motion) startStep(event.code, performance.now());
  } else if (!event.repeat && event.code === "KeyE") {
    event.preventDefault();
    interact();
  }
});
window.addEventListener("keyup", (event) => {
  held.delete(event.code);
  if (lastBump === event.code) lastBump = null;
});
window.addEventListener("blur", clearInput);
get("notice-dismiss").addEventListener("click", hideNotice);
get("help-button").addEventListener("click", help);
bagButton.addEventListener("click", openInventory);
const startButton = get("start-button");
startButton.addEventListener("click", start);
get("title-screen").querySelector(".room-time").textContent = chapter.date + " · " + chapter.time;
const titleContext = get("title-map").getContext("2d");
centeredRoom(titleContext, zoneAt(room, room.start), { position: room.start, facing, cool: true, tint: .4 });
render();
startButton.disabled = false;
window.requestAnimationFrame(frame);
