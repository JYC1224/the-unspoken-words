import { ch01 as chapter } from "./chapters/ch01.js";
import { makeRoomArt, paintRoom } from "./chapters/ch01-art.js";
import { Game, Phase, createLegacyStore } from "./game.js";
import { Discovery, objectAt, sameTile, zoneAt, zoneName } from "./room.js";
import { explorationClues } from "./situation.js";
import { button, createModal, el, option } from "./ui.js";
import { createScenarioView } from "./scenario-view.js";

const game = new Game(chapter);
const { room } = chapter;
const legacyStore = createLegacyStore(chapter, () => window.localStorage);
const get = (id) => document.getElementById(id);
const titleScreen = get("title-screen");
const playScreen = get("play-screen");
const resultScreen = get("result-screen");
const scenarioScreen = get("scenario-screen");
const hud = get("hud");
const inventoryButton = get("inventory-button");
const notification = get("notification");
const mapCanvas = get("game-map");
mapCanvas.width = room.columns * room.tileSize;
mapCanvas.height = room.rows * room.tileSize;
const gameContext = mapCanvas.getContext("2d");
const art = makeRoomArt(chapter);
const shiftOverlay = get("shift-overlay");
const revealTimes = new Map();
const hints = new Set();
const outcomes = { completed: "任務完成", partial: "部分完成", incomplete: "任務未完成" };
const directions = {
  ArrowUp: [0, -1, "up"], KeyW: [0, -1, "up"],
  ArrowDown: [0, 1, "down"], KeyS: [0, 1, "down"],
  ArrowLeft: [-1, 0, "left"], KeyA: [-1, 0, "left"],
  ArrowRight: [1, 0, "right"], KeyD: [1, 0, "right"],
};
const stepTime = 112;
const held = new Set();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let facing = "down";
let motion = null;
let blockedDirection = null;
let markers = [];
let nearby;
let noticeTimer;
let shiftTime = 0;
let audioContext;
let saved = true;

const modal = createModal(get("dialog"), () => {
  held.clear();
  blockedDirection = null;
  if (motion) {
    motion = null;
    render();
  }
});
const closeModal = () => modal.close();
const navigable = () => game.state.phase === Phase.EXPLORATION;
const coolRoom = () => game.state.memoryShiftTriggered;
const definition = (id) => chapter.objects[id] ?? room.containers[id] ?? room.doors[id];
const scenario = createScenarioView(scenarioScreen, game, modal, { drawScene: drawSituationScene, onFinish: finishScenario });

function hideNotice() {
  window.clearTimeout(noticeTimer);
  notification.hidden = true;
}

function notify(copy, duration = 4800) {
  window.clearTimeout(noticeTimer);
  get("notice-copy").textContent = copy;
  notification.hidden = false;
  noticeTimer = window.setTimeout(hideNotice, duration);
}

function firstHint(id, copy) {
  if (hints.has(id)) return;
  hints.add(id);
  notify(copy);
}

function syncNearby() {
  const state = game.state;
  const container = Object.entries(room.containers).find(([, item]) => sameTile(item.at, state.position));
  const door = Object.entries(room.doors).find(([, item]) => (
    item.at?.[state.currentZone] && sameTile(item.at[state.currentZone], state.position)
  ));
  nearby = navigable() ? container?.[0] ?? door?.[0] ?? objectAt(chapter.objects, state.position) : undefined;
  const prompt = get("nearby");
  const detail = get("proximity-cost");
  detail.textContent = "";
  prompt.dataset.nearby = nearby ?? "";
  if (!nearby) {
    prompt.textContent = navigable() ? "靠近物件時按 E 互動。" : "";
    return;
  }

  const object = definition(nearby);
  const interact = button(object.title, interactNearby, { className: "plain compact interact-link" });
  prompt.replaceChildren(el("kbd", "", "E"), interact);
  if (room.doors[nearby]) {
    detail.textContent = state.openShortcuts.has(nearby) ? "通道已開啟" : "開啟捷徑 · " + object.cost + " AP";
  } else if (room.containers[nearby]) {
    detail.textContent = state.openContainers.has(nearby) ? "查看內容" : "搜尋 · 免費";
  } else if (state.exploredObjects.has(nearby)) {
    detail.textContent = "重讀 · 免費";
  } else if (object.cost) {
    detail.textContent = "探索 · " + object.cost + " AP" + (state.ap < object.cost ? " · 點數不足" : "");
  } else detail.textContent = "免費觀察";
}

function updateMarkers() {
  markers = [];
  if (!navigable()) return;
  const state = game.state;
  for (const [id, item] of Object.entries({ ...chapter.objects, ...room.containers })) {
    if (state.discoveredRooms.has(zoneAt(room, item.at)) && !item.container && (item.cost || room.containers[id])) {
      markers.push({ id, tile: item.tile, active: !state.exploredObjects.has(id) });
    }
  }
  for (const [id, door] of Object.entries(room.doors)) {
    if (door.cost && door.between.some((zone) => state.discoveredRooms.has(zone))) {
      markers.push({ id, tile: door.tile, active: !state.openShortcuts.has(id) });
    }
  }
}

function startStep(key, now) {
  const [dx, dy, direction] = directions[key];
  facing = direction;
  const from = game.state.position;
  const fromZone = game.state.currentZone;
  const knownRooms = game.state.discoveredRooms.size;
  const problem = game.move([dx, dy]);
  if (problem) {
    if (["movement", "shortcut"].includes(problem) && blockedDirection !== key) {
      blockedDirection = key;
      notify(problem === "shortcut" ? "側門關著。靠近滑門按 E 查看開啟條件。"
        : "跨區額度用完了。可花 1 AP 重新規劃移動，或探索區內物件。");
    }
    return;
  }
  blockedDirection = null;
  if (game.state.discoveredRooms.size > knownRooms) {
    const discovered = game.state.currentZone;
    if (!reducedMotion.matches) revealTimes.set(discovered, now);
    notify("新區域已揭露 · " + room.zones[discovered].label);
  }
  if ([Phase.MEMORY_SHIFT, Phase.CROSSROADS].includes(game.state.phase)) {
    held.clear();
    afterExploration();
    return;
  }
  motion = { from, to: game.state.position, start: now, crossed: fromZone !== game.state.currentZone };
}

function centeredRoom(context, zone, view) {
  const entry = art[zone];
  const { width, height } = context.canvas;
  const zoom = Math.min(width / (entry.canvas.width + 28), height / (entry.canvas.height + 28));
  context.fillStyle = "#141c27";
  context.fillRect(0, 0, width, height);
  context.save();
  context.imageSmoothingEnabled = false;
  context.translate((width - entry.canvas.width * zoom) / 2 - entry.x * zoom,
    (height - entry.canvas.height * zoom) / 2 - entry.y * zoom);
  context.scale(zoom, zoom);
  paintRoom(context, art, chapter, { ...view, discovered: new Set([zone]) });
  context.restore();
}

function drawSituationScene(canvas, scene, view) {
  const { openContainers, exploredObjects, openShortcuts } = game.state;
  centeredRoom(canvas.getContext("2d"), scene.zone, {
    position: scene.position, facing: scene.mother ? "right" : scene.id === "bedroom" ? "up" : "down",
    companion: scene.mother, cool: true, tint: .68, shortcuts: openShortcuts, containers: openContainers,
    explored: exploredObjects, carried: view.resources.some((item) => item.type === "task"),
    placed: view.latest?.id === "deliver" ? "NODE_TRAY" : null,
  });
}

function frame(now) {
  if (!playScreen.hidden) {
    if (motion && now - motion.start >= stepTime) {
      const { crossed } = motion;
      motion = null;
      if (crossed) refreshRoomStatus();
      else syncNearby();
    }
    if (!motion && held.size && navigable() && !modal.open) startStep([...held].at(-1), now);
    const state = game.state;
    if (state.phase === Phase.ENDING) {
      centeredRoom(gameContext, state.currentZone, { position: state.position, facing: "up", cool: true, containers: state.openContainers });
    } else {
      let position = state.position;
      let stride = 0;
      if (motion) {
        const fraction = Math.max(0, (now - motion.start) / stepTime);
        position = motion.from.map((value, index) => value + (motion.to[index] - value) * fraction);
        if (!reducedMotion.matches) stride = (motion.to[0] + motion.to[1]) % 2 ? 1 : -1;
      }
      const tint = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (now - shiftTime) / 650));
      paintRoom(gameContext, art, chapter, {
        position, facing, stride, cool: coolRoom(), tint, markers, nearby, now, reveals: revealTimes,
        discovered: state.discoveredRooms, shortcuts: state.openShortcuts, containers: state.openContainers,
        explored: state.exploredObjects,
      });
    }
  }
  window.requestAnimationFrame(frame);
}

function meter(title, value, total, style = "") {
  const outer = el("div", "meter");
  const heading = el("div", "hud-title split");
  const counter = el("span", "count", value + " / " + total);
  counter.dataset.meter = style;
  heading.append(el("strong", "", title), counter);
  const pips = el("div", "pips " + style);
  pips.setAttribute("aria-hidden", "true");
  for (let i = 0; i < total; i += 1) pips.append(el("span", "pip" + (i < value ? " filled" : "")));
  outer.append(heading, pips);
  return outer;
}

function hudSection(...content) {
  const area = el("section", "hud-section");
  area.append(...content);
  return area;
}

function zoneMap() {
  const state = game.state;
  const map = el("div", "home-route");
  map.setAttribute("aria-label", "已知房間與入口");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  map.append(svg);
  const discovered = new Map(Object.keys(room.zones).map((id) => [id, game.discoveryOf(id)]));
  const visible = (id) => discovered.get(id) !== Discovery.UNDISCOVERED;

  for (const [id, door] of Object.entries(room.doors)) {
    const [from, to] = door.between;
    const locked = door.cost && !state.openShortcuts.has(id);
    if (!visible(from) && !visible(to)) continue;
    if (!locked && (!visible(from) || !visible(to))) continue;
    if (locked && !state.discoveredRooms.has(from) && !state.discoveredRooms.has(to)) continue;
    const [start, end] = visible(from) ? [from, to] : [to, from];
    const [x1, y1] = room.zones[start].map;
    let [x2, y2] = room.zones[end].map;
    if (!visible(end)) {
      x2 = x1 + (x2 - x1) * .37;
      y2 = y1 + (y2 - y1) * .37;
    }
    const path = document.createElementNS("http://www.w3.org/2000/svg", "line");
    for (const [key, value] of Object.entries({ x1, y1, x2, y2 })) path.setAttribute(key, value);
    path.setAttribute("class", locked ? "route-closed" : door.cost ? "route-shortcut" : "route-open");
    path.dataset.door = id;
    svg.append(path);
  }

  const reachable = game.reachableZones();
  for (const [id, zone] of Object.entries(room.zones)) {
    if (!visible(id)) continue;
    const known = discovered.get(id) === Discovery.DISCOVERED;
    const status = id === state.currentZone ? "current" : reachable.includes(id) ? "reachable" : "limited";
    const cell = el("div", "zone-cell " + status + (known ? "" : " fogged"));
    cell.style.left = zone.map[0] + "%";
    cell.style.top = zone.map[1] + "%";
    cell.dataset.zone = id;
    cell.dataset.status = status;
    cell.dataset.discovery = discovered.get(id);
    const roles = [];
    if (!known) roles.push("可前往");
    const label = known ? zone.label : "未知入口";
    cell.setAttribute("aria-label", label
      + (known ? "，已揭露" : "，內部未揭露")
      + (status === "current" ? "，目前位置" : status === "reachable" ? "，可達" : "，超出範圍")
      + (roles.length ? "，" + roles.join("、") : ""));
    const name = el("span", "zone-name");
    name.append(el("b", "", known ? id : "?"), el("span", "", label));
    cell.append(name);
    if (roles.length) cell.append(el("small", "", roles.join(" · ")));
    map.append(cell);
  }
  return map;
}

function openMap() {
  if (!navigable()) return;
  const legend = el("div", "route-legend");
  legend.append(el("span", "current", "目前位置"), el("span", "reachable", "本次可達"),
    el("span", "limited", "超出跨區額度"));
  const content = [zoneMap(), legend];
  content.push(el("p", "muted", "未探索的房間以入口顯示。虛線是尚未開啟的側門。"));
  modal.show({
    title: "住宅小地圖", kicker: "目前在 " + zoneName(room, game.state.currentZone), accent: "amber",
    content, onDismiss: closeModal,
    actions: [button("返回", closeModal)],
  });
}

function replan() {
  modal.show({
    title: "重新規劃移動",
    content: [el("p", "", "花 1 AP 恢復兩次跨區移動。")], onDismiss: closeModal,
    actions: [button("重新規劃 · 1 AP", () => {
      if (!game.replanMovement()) return;
      closeModal();
      afterExploration("已恢復兩次跨區移動。");
    }, { primary: true })],
  });
}

function renderHUD() {
  const state = game.state;
  hud.hidden = coolRoom();
  get("exploration-prompt").hidden = coolRoom();
  if (hud.hidden) return;

  const moves = meter("可跨區移動", state.movementRemaining, chapter.movesPerTurn, "moves");
  const resources = hudSection(meter("探索 AP", state.ap, chapter.initialAP, "ap"),
    meter("關鍵記憶", state.memoryCount, chapter.memoryTarget, "memory"), moves);
  const overview = hudSection(el("h2", "hud-title", "目前目標"), el("p", "objective-label", chapter.explorationGoal));
  const tools = el("div", "hud-tool-row");
  tools.append(button("小地圖", openMap, { className: "plain compact" }));
  if (game.canReplanMovement()) tools.append(button("重新規劃移動 · 1 AP", replan, { className: "compact" }));
  overview.append(tools);
  hud.replaceChildren(resources, overview);
}

function refreshRoomStatus() {
  const state = game.state;
  const label = get("room-position");
  label.textContent = zoneName(room, state.currentZone) + " · " + (coolRoom() ? "入夜" : "傍晚");
  label.dataset.room = state.currentZone;
  updateMarkers();
  renderHUD();
  syncNearby();
}

function render() {
  const state = game.state;
  titleScreen.hidden = state.phase !== Phase.TITLE;
  resultScreen.hidden = state.phase !== Phase.RESULT;
  scenarioScreen.hidden = state.phase !== Phase.SCENARIO;
  playScreen.hidden = !titleScreen.hidden || !resultScreen.hidden || !scenarioScreen.hidden;
  playScreen.dataset.phase = state.phase;
  inventoryButton.hidden = state.phase !== Phase.EXPLORATION;
  if (state.phase === Phase.TITLE) {
    const record = legacyStore.load();
    const node = get("last-record");
    node.hidden = !record;
    node.replaceChildren(el("strong", "", chapter.memory.title), el("p", "", record?.summary));
    return;
  }
  if (state.phase === Phase.RESULT) {
    showResult();
    return;
  }
  if (state.phase === Phase.SCENARIO) {
    scenario.render();
    return;
  }
  const phase = get("phase-tag");
  phase.replaceChildren(el("span", "", coolRoom() ? "PHASE II" : "PHASE I"),
    document.createTextNode(coolRoom() ? "情境行動" : "有限探索"));
  playScreen.dataset.tone = coolRoom() ? "cool" : "warm";
  refreshRoomStatus();
}

function linesCopy(lines, className = "record-copy") {
  const copy = el("div", className);
  for (const line of lines) copy.append(el("p", "", line));
  return copy;
}

function readSource(clue, back) {
  modal.show({
    title: clue.label, kicker: coolRoom() ? "查看物件 · 不耗回合" : "線索原文", accent: coolRoom() ? "blue" : "amber",
    content: [linesCopy(clue.lines ?? chapter.objects[clue.object].lines)], onDismiss: back,
    actions: [button("返回", back, { primary: true })],
  });
}

function readObject(id, back = closeModal) {
  modal.show({
    title: definition(id).title, kicker: "已取得的線索",
    content: [linesCopy(definition(id).lines)], onDismiss: back, actions: [button("返回", back)],
  });
}

function collectObject(id) {
  if (!game.explore(id)) return;
  game.finishExploration();
  closeModal();
  const sourceCards = Object.values(chapter.situation.clues).filter((clue) => clue.object === id);
  const copy = sourceCards.map((clue) => clue.summary).join(" · ");
  const obtained = definition(id).title + "｜" + copy;
  const paid = hints.has("paid") ? "" : "\n付費探索會扣 AP，並恢復跨區額度。";
  hints.add("paid");
  afterExploration(obtained + paid);
}

function openContainer(id) {
  const container = definition(id);
  if (!game.openContainer(id)) return;
  const rows = el("div", "dialog-group");
  for (const object of container.contents) {
    const item = definition(object);
    const examined = game.state.exploredObjects.has(object);
    const cannot = game.explorationProblem(object);
    rows.append(option(item.title, examined ? "重讀 · 免費" : item.cost + " AP" + (cannot === "ap" ? " · 點數不足" : ""),
      () => examined ? readObject(object, () => openContainer(id)) : collectObject(object),
      { disabled: !examined && Boolean(cannot) }));
  }
  modal.show({
    title: container.title, kicker: "已搜尋 · 免費", content: [el("p", "", container.hint), rows], onDismiss: closeModal,
    actions: [button("返回", closeModal)],
  });
}

function openShortcut(id) {
  const door = definition(id);
  const problem = game.shortcutProblem(id);
  if (problem === "opened") return notify("側門已開啟，走廊與客廳相通。");
  if (problem === "phase") return notify("側門仍關閉，可以經由餐廳繞行。");
  const cost = door.cost + " AP";
  modal.show({
    title: door.title, content: [el("p", "", door.hint), el("p", "muted", problem === "ap" ? "目前 AP 不足。" : "開啟會恢復兩次跨區額度。")],
    onDismiss: closeModal, actions: [button("開啟捷徑 · " + cost, () => {
      if (!game.openShortcut(id)) return;
      closeModal();
      afterExploration("捷徑已開啟 · 走廊 ↔ 客廳");
    }, { primary: true, disabled: Boolean(problem) })],
  });
}

function openExplorationObject(id) {
  if (room.doors[id]) return openShortcut(id);
  if (room.containers[id]) return openContainer(id);
  const item = definition(id);
  if (!item.cost) return notify(item.hint);
  if (game.state.exploredObjects.has(id)) return readObject(id);
  const problem = game.explorationProblem(id);
  const content = [el("p", "", item.hint)];
  if (problem === "ap") content.push(el("p", "muted", "目前 AP 不足。"));
  modal.show({
    title: item.title, kicker: "探索成本 · " + item.cost + " AP", content, onDismiss: closeModal,
    actions: [button("確認探索 · " + item.cost + " AP", () => collectObject(id), { primary: true, disabled: Boolean(problem) })],
  });
}

function playShiftKnock() {
  if (!window.AudioContext) return;
  try {
    audioContext ??= new AudioContext();
    audioContext.resume().then(() => {
      if (game.state.phase !== Phase.MEMORY_SHIFT) return;
      for (const offset of [0, .18]) {
        const start = audioContext.currentTime + offset;
        const voice = audioContext.createOscillator();
        const volume = audioContext.createGain();
        voice.type = "triangle";
        voice.frequency.setValueAtTime(112, start);
        voice.frequency.exponentialRampToValueAtTime(56, start + .09);
        volume.gain.setValueAtTime(.05, start);
        volume.gain.exponentialRampToValueAtTime(.001, start + .12);
        voice.connect(volume).connect(audioContext.destination);
        voice.start(start);
        voice.stop(start + .13);
      }
    }).catch(() => {});
  } catch {
    // The visual transition still plays when browser audio is unavailable.
  }
}

function afterExploration(message) {
  render();
  const state = game.state;
  if (state.phase === Phase.CROSSROADS) {
    hideNotice();
    const actions = [];
    for (const [id, choice] of Object.entries(chapter.crossroads.choices)) {
      const control = button(choice.label + " · " + choice.cost + " AP", () => {
        if (!game.chooseCrossroads(id)) return;
        game.finishCrossroads();
        closeModal();
        afterExploration(choice.effect);
      }, { primary: id === "REPLY", disabled: !game.canChooseCrossroads(id) });
      control.dataset.crossroads = id;
      actions.push(control);
    }
    modal.show({
      title: chapter.crossroads.title, kicker: "十字路口 · 剩餘 " + state.ap + " AP",
      content: [el("p", "story-copy", "「" + chapter.crossroads.line + "」")], actions, story: true,
    });
    return;
  }
  if (state.phase === Phase.MEMORY_SHIFT) {
    hideNotice();
    shiftTime = performance.now();
    shiftOverlay.hidden = false;
    playShiftKnock();
    modal.show({
      title: "門外傳來敲門聲", kicker: "記憶轉折 · " + chapter.shift.reasons[state.shiftReason],
      accent: "blue", story: true,
      content: [
        linesCopy(["母親｜" + chapter.shift.lines[0], "你｜" + chapter.shift.lines[1]], "record-copy story-copy"),
        el("h3", "shift-goal", chapter.situation.objective.title),
        el("p", "shift-guide", "今晚有三次行動機會。可以看看手上的線索，也可以先觀察媽媽現在有沒有空。確認一個行動，時間就會往前。"),
      ],
      actions: [button("進入今晚的情境", () => {
        if (!game.enterScenario()) return;
        shiftOverlay.hidden = true;
        closeModal();
        render();
        window.scrollTo(0, 0);
      }, { primary: true })],
    });
    return;
  }
  if (message) notify(message);
}

function interactNearby() {
  if (!motion && !modal.open && nearby && navigable()) openExplorationObject(nearby);
}

function finishScenario() {
  if (!game.finishStrategy()) return;
  closeModal();
  showEnding();
}

function showEnding() {
  hideNotice();
  saved = legacyStore.save(game.memoryRecord());
  render();
  window.scrollTo(0, 0);
  const { objectiveResult: outcome, reflection } = game.state.resolution;
  modal.show({
    title: chapter.ending.title, kicker: "今晚 · 主角臥室", accent: "blue", story: true,
    content: [linesCopy([chapter.ending.outcome[outcome], reflection, ...chapter.ending.lines].filter(Boolean), "record-copy story-copy")],
    actions: [button("查看本章紀錄", () => {
      game.finishEnding();
      closeModal();
      render();
      window.scrollTo(0, 0);
    }, { primary: true })],
  });
}

function openInventory() {
  if (modal.open) return;
  if (game.state.phase === Phase.SCENARIO) return scenario.openResources();
  if (!navigable()) return;
  const index = el("div", "clue-index");
  const back = () => { closeModal(); openInventory(); };
  for (const clue of explorationClues(chapter.situation, game.state.inventory)) {
    index.append(option(clue.icon + "  " + clue.label, clue.summary, () => readSource(clue, back), { stacked: true }));
  }
  modal.show({
    title: "已取得的線索", onDismiss: closeModal,
    content: index.childElementCount ? [index] : [el("p", "muted", "靠近可探索的物件並按 E，即可查看成本。")],
    actions: [button("返回", closeModal)],
  });
}

function showHelp() {
  const copy = el("div", "help-controls");
  const rows = game.state.phase === Phase.SCENARIO ? [
    ["時間軸", "查看現在與下一個時點。確認行動會用掉一回合。"],
    ["I", "免費查看手上的資料。行動確認前可以使用一件相符的輔助物品。"],
    ["Esc", "退出預覽，回到情境。"],
  ] : [
    ["WASD／方向鍵", "移動。跨房間會用掉一次移動額度。"],
    ["E", "與腳邊提示的物件互動，先看成本再決定。"],
    ["I", "打開已取得的線索。Esc 關閉可返回的視窗。"],
    ["小地圖", "查房間連接、捷徑與可到達位置。"],
  ];
  for (const [key, detail] of rows) {
    const row = el("p");
    row.append(el("kbd", "", key), el("span", "", detail));
    copy.append(row);
  }
  modal.show({ title: "操作說明", content: [copy], onDismiss: closeModal, actions: [button("返回", closeModal)] });
}

function resultCard(title, ...content) {
  const card = el("article", "result-card");
  card.append(el("h2", "", title), ...content);
  return card;
}

function showResult() {
  const record = game.memoryRecord();
  const heading = el("header", "result-heading");
  const copy = el("div");
  const title = el("h1", "", chapter.title);
  title.id = "result-title";
  copy.append(el("p", "chapter-label", "CHAPTER 01 · 結算"), title);
  heading.append(copy);
  const outcome = resultCard("今晚的話", el("h3", "", outcomes[record.objectiveResult]),
    el("p", "", chapter.ending.outcome[record.objectiveResult]),
    el("p", "muted", "用了 " + record.roundsUsed + " 次行動"));
  outcome.dataset.outcome = record.objectiveResult;
  for (const item of record.achieved) outcome.append(el("p", "result-earned", item.title));
  if (record.combo) {
    const moment = el("div", "result-combo");
    moment.dataset.combo = record.combo.id;
    moment.append(el("strong", "", record.combo.title), el("p", "", record.combo.explanation));
    outcome.append(moment);
  }

  const history = el("ol", "result-history");
  for (const action of record.history) {
    const item = el("li");
    item.append(el("strong", "", action.time + " · " + action.title),
      el("p", "", action.change));
    history.append(item);
  }
  const recap = resultCard("當時做了什麼", record.history.length ? history : el("p", "muted", "今夜先停在這裡。"));

  const future = el("ul", "result-future");
  for (const detail of record.unresolved) future.append(el("li", "", detail));
  const memory = resultCard("本章記憶", el("h3", "", chapter.memory.title), el("p", "", record.summary));
  memory.classList.add("legacy-card");
  memory.dataset.memoryId = record.memoryId;
  if (!saved) memory.append(el("p", "muted", "瀏覽器未允許儲存。本次紀錄可在這個頁面查看。"));
  const grid = el("div", "result-grid");
  grid.append(outcome, recap, memory, ...(record.unresolved.length ? [resultCard("留到下次", future)] : []));
  const actions = el("div", "result-actions");
  actions.append(button("返回開始畫面", () => { game.reset(); render(); window.scrollTo(0, 0); }),
    button("重新遊玩", start, { primary: true }));
  resultScreen.replaceChildren(heading, grid, actions);
}

function start() {
  if (!game.start()) return;
  closeModal();
  held.clear();
  motion = null;
  blockedDirection = null;
  facing = "down";
  shiftTime = 0;
  shiftOverlay.hidden = true;
  revealTimes.clear();
  hints.clear();
  hideNotice();
  render();
  window.scrollTo(0, 0);
  modal.show({
    title: "回到房間", kicker: chapter.age + " 歲 · " + chapter.date, story: true,
    content: [linesCopy(chapter.intro, "record-copy story-copy")],
    actions: [button("開始探索", () => {
      if (!game.enterExploration()) return;
      closeModal();
      render();
      firstHint("move", "WASD 或方向鍵移動，靠近物件按 E。");
    }, { primary: true })],
  });
}

window.addEventListener("keydown", (event) => {
  if (modal.open) {
    if (event.repeat && ["Enter", "Space"].includes(event.code)) event.preventDefault();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (game.state.phase === Phase.SCENARIO) {
    if (!event.repeat && event.code === "KeyI") {
      event.preventDefault();
      openInventory();
    }
    return;
  }
  if (!navigable()) return;
  if (Object.hasOwn(directions, event.code)) {
    event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    if (!motion) startStep(event.code, performance.now());
  } else if (!event.repeat && event.code === "KeyI") {
    event.preventDefault();
    openInventory();
  } else if (!event.repeat && event.code === "KeyE") {
    event.preventDefault();
    interactNearby();
  }
});
window.addEventListener("keyup", (event) => {
  held.delete(event.code);
  if (blockedDirection === event.code) blockedDirection = null;
});
window.addEventListener("blur", () => held.clear());
get("notice-dismiss").addEventListener("click", hideNotice);
get("help-button").addEventListener("click", showHelp);
inventoryButton.addEventListener("click", openInventory);
const startButton = get("start-button");
startButton.addEventListener("click", start);
get("game-map").setAttribute("aria-label", "住宅地圖。WASD 或方向鍵移動，E 互動。");

for (const label of document.querySelectorAll(".room-place")) label.textContent = chapter.place;
get("title-screen").querySelector(".room-time").textContent = chapter.date + " · " + chapter.time;
const titleContext = get("title-map").getContext("2d");
centeredRoom(titleContext, zoneAt(room, room.start), { position: room.start, facing });
render();
startButton.disabled = false;
window.requestAnimationFrame(frame);
