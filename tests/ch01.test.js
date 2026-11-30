import assert from "node:assert/strict";
import { test } from "node:test";
import { ch01 } from "../src/chapters/ch01.js";
import { createLegacyStore, Game, Phase } from "../src/game.js";
import { Discovery, doorBetween, isWalkable, stepInRoom, zoneAt, zoneDistances } from "../src/room.js";

const shortcut = "SHORTCUT_HALL_LIVING";
const zones = { A: [11, 5], B: [12, 9], C: [3, 9], D: [12, 12], E: [18, 10], F: [20, 14] };
const steps = [[0, 1], [0, -1], [1, 0], [-1, 0]];

function openGame(chapter = ch01) {
  const game = new Game(chapter);
  assert.equal(game.start(), true);
  assert.equal(game.state.phase, Phase.INTRO);
  assert.equal(game.enterExploration(), true);
  return game;
}

function walk(game, route, destination = zones[route.at(-1) ?? game.state.currentZone]) {
  const { room } = game.chapter;
  const sequence = [game.state.currentZone, ...route];
  const queue = [[game.state.position, 0, []]];
  const seen = new Set([game.state.position.join() + ":0"]);
  for (const [tile, index, path] of queue) {
    if (index === sequence.length - 1 && tile.join() === destination.join()) {
      for (const step of path) assert.equal(game.move(step), null);
      assert.deepEqual(game.state.position, destination);
      return;
    }
    for (const step of steps) {
      const next = stepInRoom(room, tile, step, game.state.openShortcuts);
      if (next === tile) continue;
      const zone = zoneAt(room, next);
      const nextIndex = zone === sequence[index] ? index : index + 1;
      const key = next.join() + ":" + nextIndex;
      if (zone !== sequence[nextIndex] || seen.has(key)) continue;
      seen.add(key);
      queue.push([next, nextIndex, [...path, step]]);
    }
  }
  assert.fail("No test path through " + sequence.join(" → "));
}

function buy(game, id, route = []) {
  const object = game.chapter.objects[id];
  walk(game, route, object.at);
  if (object.container) assert.equal(game.openContainer(object.container), true);
  assert.equal(game.explore(id), true);
  assert.equal(game.state.movementRemaining, 2);
  assert.equal(game.explore(id), false);
  game.finishExploration();
}

function cross(game, choice = "LATER") {
  assert.equal(game.state.phase, Phase.CROSSROADS);
  const moves = game.state.movementRemaining;
  assert.equal(game.chooseCrossroads(choice), true);
  assert.equal(game.chooseCrossroads(choice), false);
  assert.equal(game.state.movementRemaining, moves);
  game.finishCrossroads();
}


function scenario(game, zone) {
  assert.equal(game.state.phase, Phase.MEMORY_SHIFT);
  assert.equal(game.state.currentZone, zone);
  const position = game.state.position;
  const objects = game.state.inventory;
  const discovered = [...game.state.discoveredRooms];
  const doors = [...game.state.openShortcuts];
  const containers = [...game.state.openContainers];
  assert.equal(game.enterScenario(), true);
  assert.equal(game.state.phase, Phase.SCENARIO);
  assert.equal(game.state.position, position);
  assert.equal(game.state.inventory, objects);
  assert.deepEqual([...game.state.discoveredRooms], discovered);
  assert.deepEqual([...game.state.openShortcuts], doors);
  assert.deepEqual([...game.state.openContainers], containers);
  assert.equal(game.state.movementRemaining, 0);
  assert.equal(game.situationView.remaining, 3);
  return game;
}

function eventRoute() {
  const game = openGame();
  buy(game, "OBJ_PHONE");
  buy(game, "OBJ_PHOTO", ["B"]);
  cross(game);
  buy(game, "OBJ_RECEIPT", ["D"]);
  buy(game, "OBJ_HEADPHONE", ["E"]);
  buy(game, "OBJ_BAG", ["F"]);
  return scenario(game, "F");
}

function supportRoute(choice = "REPLY") {
  const game = openGame();
  buy(game, "OBJ_PHONE");
  buy(game, "OBJ_DIARY");
  cross(game, choice);
  buy(game, "OBJ_PHOTO", ["B"]);
  return scenario(game, "B");
}

function act(game, id, aid = null, expectedScene) {
  const before = game.situationView;
  const option = before.actions.find((action) => action.id === id);
  assert.ok(option && !option.reason, id + ": " + option?.reason);
  assert.ok(game.takeAction(id, aid, before.turn).ok);
  const after = game.situationView;
  assert.equal(after.remaining, before.remaining - option.cost);
  assert.equal(after.turn, before.turn + 1);
  assert.equal(after.latest.id, id);
  assert.equal(after.latest.aid, aid);
  assert.equal(after.scene.id, expectedScene ?? option.scene);
  assert.ok(after.latest.line);
  assert.ok(after.latest.change);
  return after;
}

function earned(view) {
  return view.result.achieved.map(({ id }) => id);
}

test("住宅所有通道都是實際碰撞格，五條初始相鄰及側門與格狀地圖一致", () => {
  const { room, objects } = ch01;
  for (const open of [new Set(), new Set([shortcut])]) {
    const actual = new Set();
    const reachable = [room.start];
    const seen = new Set([room.start.join()]);
    for (const tile of reachable) {
      for (const step of steps) {
        const next = stepInRoom(room, tile, step, open);
        const from = zoneAt(room, tile);
        const to = zoneAt(room, next);
        if (from !== to) {
          const [id] = doorBetween(room, from, to);
          actual.add(id);
        }
        if (!seen.has(next.join())) { seen.add(next.join()); reachable.push(next); }
      }
    }
    const expected = Object.keys(room.doors).filter((id) => id !== shortcut || open.has(id));
    assert.deepEqual(actual, new Set(expected));
    for (const item of [...Object.values(objects), ...Object.values(room.containers)]) assert.ok(seen.has(item.at.join()), item.title);
    for (const [x, y] of Object.values(room.furniture)) assert.equal(isWalkable(room, x, y, open), false);
  }
  assert.equal(isWalkable(room, 10, 7), false);
  assert.equal(isWalkable(room, 16, 9), false);
});

test("初始只有臥室可見，走廊入口逐步更新，揭露只扣一次且永久保留", () => {
  const game = openGame();
  assert.deepEqual([...game.state.discoveredRooms], ["A"]);
  assert.equal(game.discoveryOf("B"), Discovery.FRONTIER);
  assert.equal(game.discoveryOf("D"), Discovery.UNDISCOVERED);
  assert.equal(game.isRevealed("OBJ_RECEIPT"), false);
  assert.equal(game.move([1, 1]), "direction");
  walk(game, [], [11, 6]);
  assert.equal(game.state.movementRemaining, 2);
  assert.equal(game.move([0, 1]), null);
  assert.deepEqual([...game.state.discoveredRooms], ["A", "B"]);
  assert.equal(game.state.movementRemaining, 1);
  assert.equal(game.discoveryOf("C"), Discovery.FRONTIER);
  assert.equal(game.discoveryOf("E"), Discovery.UNDISCOVERED);
  assert.equal(game.move([0, 1]), null);
  assert.equal(game.state.movementRemaining, 1);
  walk(game, ["A"], [11, 6]);
  assert.equal(game.state.movementRemaining, 0);
  assert.equal(game.move([0, 1]), "movement");
  assert.equal(game.move([0, 1]), "movement");
  assert.equal(game.discoveryOf("B"), Discovery.DISCOVERED);
  assert.equal(game.state.ap, 5);
});

test("合併日記與草稿只付一次 AP，免費開抽屜與重讀不恢復跨區額度", () => {
  const game = openGame();
  const id = "OBJ_DIARY";
  assert.equal(game.isRevealed(id), false);
  walk(game, ["B", "A"], ch01.objects[id].at);
  assert.equal(game.state.movementRemaining, 0);
  assert.equal(game.openContainer("NODE_DRAWER"), true);
  assert.equal(game.openContainer("NODE_DRAWER"), true);
  assert.equal(game.isRevealed(id), true);
  assert.equal(game.state.ap, 5);
  assert.equal(game.state.movementRemaining, 0);
  const paid = Object.values(ch01.objects).filter((object) => object.cost);
  assert.equal(paid.length, 7);
  assert.equal(paid.reduce((total, object) => total + object.cost, 0), 8);
  buy(game, id);
  assert.deepEqual([...game.state.inventory], ["M_DIARY", "R_EYE_MASK"]);
  assert.equal(game.state.memoryCount, 1);
  assert.equal(game.state.ap, 3);
  assert.equal(game.explore(id), false);
  assert.equal(game.state.memoryCount, 1);
});

test("點數不足時可免費查看，但不能支付 2 AP 或讓 AP 變負數", () => {
  const game = openGame({ ...ch01, initialAP: 1 });
  walk(game, [], ch01.objects.OBJ_DIARY.at);
  assert.equal(game.openContainer("NODE_DRAWER"), true);
  assert.equal(game.explorationProblem("OBJ_DIARY"), "ap");
  assert.equal(game.explore("OBJ_DIARY"), false);
  assert.equal(game.state.ap, 1);
  assert.equal(game.state.memoryCount, 0);
});

test("側門初始阻擋，1 AP 開啟並重設額度，但不計入付費物件", () => {
  const game = openGame();
  walk(game, ["B"], ch01.room.doors[shortcut].at.B);
  assert.equal(game.move([1, 0]), "shortcut");
  assert.equal(game.openShortcut(shortcut), true);
  assert.equal(game.openShortcut(shortcut), false);
  assert.equal(game.state.ap, 4);
  assert.equal(game.state.paidExploreCount, 0);
  assert.equal(game.state.movementRemaining, 2);
  assert.equal(zoneDistances(ch01.room, "A", game.state.openShortcuts).get("E"), 2);
  walk(game, ["E"]);
  assert.equal(game.state.movementLog.at(-1).shortcut, shortcut);
  assert.equal(game.state.movementRemaining, 1);
});

test("沒有可付費探索路線時會先觸發備用十字路口", () => {
  const game = openGame({ ...ch01, initialAP: 2, objects: { OBJ_BAG: { ...ch01.objects.OBJ_BAG, cost: 2 } } });
  assert.equal(game.state.paidExploreCount, 0);
  assert.equal(game.canChooseCrossroads("REPLY"), true);
  cross(game);
  assert.equal(game.state.shiftReason, "unaffordable");
  assert.equal(game.state.spentAP, 0);
  scenario(game, "A");
});

test("額外移動花 1 AP；若已無 AP，十字路口只可選免費選項", () => {
  const explorer = openGame({ ...ch01, initialAP: 3, objects: { OBJ_BAG: { ...ch01.objects.OBJ_BAG, cost: 2 }, OBJ_PHONE: ch01.objects.OBJ_PHONE } });
  walk(explorer, ["B", "D"]);
  assert.equal(explorer.canReplanMovement(), true);
  assert.equal(explorer.replanMovement(), true);
  assert.equal(explorer.state.movementAP, 1);
  assert.equal(explorer.state.paidExploreCount, 0);
  buy(explorer, "OBJ_BAG", ["E", "F"]);
  assert.equal(explorer.canChooseCrossroads("REPLY"), false);
  cross(explorer);
  assert.equal(explorer.state.shiftReason, "ap");
  scenario(explorer, "F");
});

test("兩份記憶與第二次探索同時發生時，先顯示十字路口再轉折", () => {
  const game = openGame();
  buy(game, "OBJ_DIARY");
  buy(game, "OBJ_PHOTO", ["B"]);
  assert.equal(game.state.phase, Phase.CROSSROADS);
  assert.equal(game.state.memoryCount, 2);
  assert.equal(game.state.memoryShiftTriggered, false);
  assert.equal(game.state.ap, 2);
  const origin = game.state.position;
  cross(game, "REPLY");
  assert.equal(game.state.shiftReason, "memory");
  assert.equal(game.state.ap, 0);
  assert.equal(game.state.spentAP, 4);
  scenario(game, "B");
  assert.equal(game.state.position, origin);
  assert.ok(game.state.openContainers.has("NODE_DRAWER"));
  assert.ok(game.state.inventory.has("I_FRIEND_TIME"));
  assert.equal(game.chooseCrossroads("LATER"), false);
  assert.equal(game.enterScenario(), false);
});

test("兩個十字路口選項分別確認 20:00 或保留 AP，且不恢復移動", () => {
  const paid = supportRoute();
  const later = supportRoute("LATER");
  assert.equal(paid.state.spentAP, 5);
  assert.equal(later.state.spentAP, 4);
  assert.ok(paid.state.inventory.has("I_FRIEND_TIME"));
  assert.equal(later.state.inventory.has("I_FRIEND_TIME"), false);
  assert.equal(later.state.shiftReason, "memory");
});

test("從兩份記憶提前轉折，探索背包原樣帶入，移動、捷徑與付費搜查在第二階段停止", () => {
  const game = openGame();
  buy(game, "OBJ_DIARY");
  buy(game, "OBJ_PHOTO", ["B"]);
  cross(game);
  scenario(game, "B");
  assert.deepEqual([...game.state.inventory], ["M_DIARY", "R_EYE_MASK", "M_PHOTO"]);
  assert.deepEqual(game.situationView.resources.map(({ id }) => id), ["diary", "photo", "mask"]);
  const position = game.state.position;
  assert.equal(game.move([0, 1]), "unavailable");
  assert.equal(game.explore("OBJ_PHONE"), false);
  assert.equal(game.openShortcut(shortcut), false);
  assert.equal(game.state.position, position);
  assert.match(game.situationView.actions.find(({ id }) => id === "reserve").reason, /訊息/);

  act(game, "write", null, "bedroom");
  assert.ok(game.state.inventory.has("TASK_NOTE_CH01"));
  assert.equal(game.situationView.resources.find(({ id }) => id === "note").type, "task");
  assert.equal(game.situationView.result.objectiveResult, "partial");
  act(game, "deliver", null, "entry");
  assert.equal(game.state.inventory.has("TASK_NOTE_CH01"), false);
  assert.equal(game.situationView.result.objectiveResult, "completed");
  assert.ok(game.situationView.actions.some(({ id, reason }) => id === "follow" && !reason));
  const complete = act(game, "follow", null, "living");
  assert.deepEqual(earned(complete), ["exchange"]);
  assert.equal(game.takeAction("reflect", null, 4).ok, false);
  assert.equal(game.finishStrategy(), true);
  assert.equal(game.state.phase, Phase.ENDING);
  assert.deepEqual(game.state.position, ch01.ending.at);
  assert.equal(game.finishStrategy(), false);
  assert.equal(game.memoryRecord().memoryId, "MEMORY_CH01");
  assert.equal(game.memoryRecord().roundsUsed, 3);
  game.finishEnding();
  assert.equal(game.state.phase, Phase.RESULT);
});

test("確認過的朋友時段開出不用寫紙條的路線，錯過第一回合便不能補做", () => {
  const game = supportRoute();
  const first = act(game, "friend", null, "phone");
  assert.equal(first.latest.speaker, "朋友");
  assert.equal(game.state.situation.facts.rehearsal, "question");
  assert.equal(first.actions.some(({ id }) => id === "friend"), false);
  const before = game.state.situation;
  assert.equal(game.takeAction("reserve", null, 2).ok, false);
  assert.equal(game.state.situation, before);
  const after = act(game, "express", null, "living");
  assert.equal(after.result.objectiveResult, "completed");
  assert.ok(after.actions.some(({ id }) => id === "follow"));
  assert.deepEqual(earned(act(game, "follow")), ["exchange", "request"]);
  assert.equal(game.situationView.result.combo, null);
  assert.equal(game.state.inventory.has("I_FRIEND_TIME"), true);

  const late = supportRoute();
  act(late, "reflect");
  assert.match(late.takeAction("friend", null, 2).reason, /20:00/);
  const unconfirmed = supportRoute("LATER");
  assert.match(unconfirmed.takeAction("friend", null, 1).reason, /還沒有.*確認/);
  assert.equal(unconfirmed.situationView.remaining, 3);
});

test("出門前預約、回家時以證據釐清、休息前具體表達，解出特殊行動連鎖", () => {
  for (const [evidence, fact] of [["receipt", "care"], ["phone", "notice"]]) {
    const game = eventRoute();
    const route = game.state.position;
    assert.match(game.chapter.objects.OBJ_PHONE.lines.join(), /九點我可以留十分鐘/);
    assert.equal(game.situationView.result.combo, null);
    assert.match(game.takeAction("express", "photo", 1).reason, /20:30/);
    act(game, "reserve", null, "entry");
    const afterEvidence = act(game, "clarify", evidence, "living");
    assert.equal(game.state.situation.facts.fact, fact);
    assert.deepEqual(earned(afterEvidence), ["clarified"]);
    assert.equal(afterEvidence.result.combo, null);
    assert.match(afterEvidence.situation, /留了約好的十分鐘/);
    assert.equal(afterEvidence.actions.find(({ id }) => id === "express").reason, null);
    const final = act(game, "express", "photo");
    assert.equal(final.result.objectiveResult, "completed");
    assert.deepEqual(earned(final), ["clarified", "exchange", "request"]);
    assert.equal(final.result.combo.id, "COMBO_MAKE_TIME");
    assert.match(final.result.combo.explanation, evidence === "receipt" ? /收據/ : /手機紀錄/);
    assert.equal(game.state.position, route);
    assert.ok(game.state.inventory.has("E_RECEIPT"));
    assert.ok(game.state.inventory.has("M_PHOTO"));
  }
});

test("先說感受後澄清，或太晚才交付紙條，可達成主目標但失去雙向交流與特殊成果", () => {
  const reverse = eventRoute();
  act(reverse, "reserve");
  act(reverse, "express", "photo");
  const reversed = act(reverse, "clarify", "receipt");
  assert.equal(reversed.result.objectiveResult, "completed");
  assert.deepEqual(earned(reversed), ["clarified", "request"]);
  assert.equal(reversed.result.combo, null);

  const late = eventRoute();
  act(late, "write");
  const afterClarify = act(late, "clarify", "receipt");
  assert.match(afterClarify.actions.find(({ id }) => id === "express").reason, /沒有約到/);
  assert.equal(afterClarify.actions.some(({ id }) => id === "follow"), false);
  const last = act(late, "deliver");
  assert.equal(last.result.objectiveResult, "completed");
  assert.deepEqual(earned(last), ["clarified"]);
  assert.match(last.result.unresolved.join(), /錯過讀完之後再聊一回合/);
  assert.equal(last.result.combo, null);
  assert.equal(late.takeAction("follow", null, 4).ok, false);
});

test("眼罩或耳機可改變續談的可執行性，未出示證據也不能把書包行程當作就醫證明", () => {
  for (const aid of [null, "music"]) {
    const game = eventRoute();
    act(game, "reflect", aid, "rest");
    const reply = act(game, "express");
    assert.equal(reply.actions.some(({ id }) => id === "follow"), Boolean(aid));
    assert.deepEqual(earned(reply), ["request"]);
  }
  const game = eventRoute();
  act(game, "reserve");
  const bag = act(game, "clarify", "bag");
  assert.equal(game.state.situation.facts.fact, "timeline");
  assert.deepEqual(earned(bag), []);
  const last = act(game, "express", "photo");
  assert.equal(last.result.objectiveResult, "completed");
  assert.deepEqual(earned(last), ["request"]);
  assert.equal(last.result.combo, null);
});

test("取消或過期的確認、已做過的行動及不相容物品都不會扣除回合或複製紙條", () => {
  const game = eventRoute();
  const initial = game.state.situation;
  assert.equal(game.takeAction("write", "diary", 1).ok, false);
  assert.equal(game.takeAction("write", "receipt", 1).ok, false);
  assert.equal(game.takeAction("write", ["photo", "receipt"], 1).ok, false);
  assert.equal(game.takeAction("__proto__", null, 1).ok, false);
  assert.equal(game.takeAction("deliver", null, 1).ok, false);
  assert.equal(game.state.situation, initial);
  assert.equal(game.situationView.remaining, 3);
  const after = act(game, "write", "photo");
  const note = after.resources.find(({ id }) => id === "note");
  assert.match(note.lines.join(), /像以前那樣/);
  const saved = game.state.situation;
  assert.match(game.takeAction("write", "photo", 1).reason, /時間已經前進/);
  assert.match(game.takeAction("reflect", null, 1).reason, /時間已經前進/);
  assert.match(game.takeAction("write", "photo", 2).reason, /已經做過/);
  assert.equal(game.state.situation, saved);
  assert.equal(game.situationView.remaining, 2);
  assert.equal(after.resources.filter(({ id }) => id === "note").length, 1);
});

test("保留未交付紙條為部分完成，零行動為未完成，都進入共同結局並能重玩", () => {
  const game = eventRoute();
  act(game, "reflect");
  act(game, "clarify", "receipt");
  const result = act(game, "write");
  assert.equal(result.result.objectiveResult, "partial");
  assert.deepEqual(earned(result), ["clarified"]);
  assert.match(result.result.unresolved.join(), /休息前才把紙條寫好/);
  assert.equal(game.finishStrategy(), true);
  assert.equal(game.memoryRecord().objectiveResult, "partial");
  assert.equal(game.takeAction("deliver", null, 4).ok, false);
  game.finishEnding();
  const empty = eventRoute();
  assert.equal(empty.finishStrategy(), true);
  assert.equal(empty.memoryRecord().objectiveResult, "incomplete");
  empty.finishEnding();
  assert.equal(empty.start(), true);
  assert.equal(empty.state.situation, null);
  assert.equal(empty.state.ap, 5);
  assert.equal(empty.state.inventory.size, 0);
});

test("同一傳承欄位可讀舊紀錄，本次保存單一記憶，儲存失敗時保留本頁紀錄", () => {
  const game = supportRoute();
  assert.equal(game.finishStrategy(), true);
  const record = game.memoryRecord();
  const key = "the-unspoken-words.CH01.legacy";
  const values = new Map([[key, JSON.stringify({ chapterId: "CH01", responseSummary: "上次的選擇" })]]);
  const mock = () => ({ getItem: (id) => values.get(id), setItem: (id, value) => values.set(id, value) });
  assert.deepEqual(createLegacyStore(ch01, mock).load(), { summary: "上次的選擇" });
  const v24 = {
    chapterId: "CH01", version: "2.4.0", memoryId: "MEMORY_CH01", objectiveResult: "partial",
    note: { id: null, status: "partial", direction: "event" }, usedCombo: null, roundsUsed: 1, summary: "上次保存了部分內容。",
  };
  values.set(key, JSON.stringify(v24));
  const store = createLegacyStore(ch01, mock);
  assert.deepEqual(store.load(), v24);
  const v25 = { ...v24, version: "2.5.0", summary: "上次在玄關留下紙條。" };
  values.set(key, JSON.stringify(v25));
  assert.deepEqual(createLegacyStore(ch01, mock).load(), v25);
  assert.equal(store.save(record), true);
  assert.equal(values.size, 1);
  assert.deepEqual(createLegacyStore(ch01, mock).load(), record);
  const blocked = createLegacyStore(ch01, () => { throw new Error("storage unavailable"); });
  assert.equal(blocked.load(), null);
  assert.equal(blocked.save(record), false);
  assert.deepEqual(blocked.load(), record);
});
