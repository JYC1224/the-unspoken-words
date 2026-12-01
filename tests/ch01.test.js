import assert from "node:assert/strict";
import { test } from "node:test";
import { ch01 } from "../src/chapters/ch01.js";
import { Game, Phase, View, createLegacyStore } from "../src/game.js";
import { Discovery, isWalkable, stepInRoom } from "../src/room.js";

const moves = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const { room, objects, puzzle } = ch01;
const shortcut = "SHORTCUT_HALL_LIVING";

function play() {
  const game = new Game(ch01);
  assert.equal(game.start(), true);
  assert.equal(game.enterExploration(), true);
  return game;
}

function walk(game, destination) {
  const key = destination.join();
  const seen = new Set([game.state.position.join()]);
  const queue = [[game.state.position, []]];
  for (const [tile, path] of queue) {
    if (tile.join() === key) {
      for (const step of path) assert.equal(game.move(step), null);
      assert.deepEqual(game.state.position, destination);
      return;
    }
    for (const step of moves) {
      const next = stepInRoom(room, tile, step, game.state.openShortcuts);
      if (seen.has(next.join())) continue;
      seen.add(next.join());
      queue.push([next, [...path, step]]);
    }
  }
  assert.fail("No path to " + key);
}

function inspect(game, id) {
  walk(game, objects[id].at);
  const result = game.inspectObject(id);
  assert.ok(result.ok, result.message);
  return result;
}

function scene(game, object) {
  walk(game, objects[object].at);
  assert.ok(game.openScene(objects[object].closeUp));
}

function hotspot(game, id, item) {
  const result = game.interactScene(id, item);
  assert.ok(result.ok, result.message);
  return result;
}

function cable(game) {
  scene(game, "NODE_DRAWER");
  if (!game.flag("drawerOpen")) hotspot(game, "handle");
  if (!game.flag("pencilCaseMoved")) hotspot(game, "case");
  if (!game.has("ITEM_CHARGER")) hotspot(game, "cable");
  assert.ok(game.leaveScene());
}

function phone(game, choice) {
  if (!game.has("ITEM_CHARGER")) cable(game);
  scene(game, "OBJ_PHONE");
  if (!game.flag("phoneOn")) hotspot(game, "charge", "ITEM_CHARGER");
  hotspot(game, "records");
  if (choice) assert.ok(game.chooseCrossroads(choice).ok);
  assert.ok(game.leaveScene());
}

function bag(game) {
  scene(game, "OBJ_BAG");
  if (!game.flag("bagOpen")) hotspot(game, "unzip");
  if (!game.flag("bookMoved")) hotspot(game, "book");
  if (!game.has("FRAGMENT_A")) hotspot(game, "fragmentA");
  if (!game.flag("pocketOpen")) hotspot(game, "pocket");
  if (!game.has("FRAGMENT_B")) hotspot(game, "fragmentB");
  assert.ok(game.leaveScene());
}

function table(game) {
  scene(game, "NODE_TABLE");
  if (!game.flag("shoppingMoved")) hotspot(game, "shopping");
  if (!game.has("FRAGMENT_C")) hotspot(game, "fragmentC");
  if (!game.flag("paperMoved")) hotspot(game, "paper");
  if (!game.has("FRAGMENT_D")) hotspot(game, "fragmentD");
  hotspot(game, "board");
}

function place(game, id, target) {
  const part = game.pieces[id];
  return game.placePiece(id, ...(target ?? [part.x, part.y]));
}

function solve(game, id) {
  const target = puzzle.pieces[id].center.map((coord, index) => coord + puzzle.origin[index]);
  while (game.pieces[id].angle) {
    const p = game.pieces[id];
    assert.ok(game.placePiece(id, p.x, p.y, true).ok);
  }
  assert.ok(place(game, id, target).ok);
  assert.equal(game.pieces[id].snapped, true);
}

function club(game) {
  bag(game);
  table(game);
  for (const id of Object.keys(puzzle.pieces)) solve(game, id);
  assert.ok(game.leaveScene());
}

function startTalk(game) {
  walk(game, objects.OBJ_MOTHER.at);
  assert.equal(game.offerMother(), true);
  assert.equal(game.startDialogue(), true);
  assert.equal(game.startDialogue(), false);
  assert.equal(game.enterDialogue(), true);
  assert.equal(game.conversation.id, "R1_SCHEDULE");
  return game;
}

function say(game, id) {
  const { id: round } = game.conversation;
  assert.ok(game.speak("respond", id, round), id);
  assert.ok(game.advance(round));
  return game;
}

const responseIds = (game) => game.conversation.responses.map(({ id }) => id);
const reached = (game) => game.state.dialogue.goals;
const noDeep = (game) => say(say(say(say(game, "R1_E"), "R2_C"), "R3_B"), "R4_B");
const end = (game) => {
  assert.equal(game.state.phase, Phase.ENDING);
  assert.deepEqual(game.state.position, ch01.ending.at);
  assert.ok(game.finishEnding());
  assert.equal(game.state.phase, Phase.RESULT);
  return game.memoryRecord();
};

test("01 自由穿越六室及來回走動，自然揭露迷霧，碰撞和免費捷徑保留", () => {
  const game = play();
  assert.deepEqual([...game.state.discoveredRooms], ["A"]);
  assert.equal(game.discoveryOf("B"), Discovery.FRONTIER);
  assert.equal(game.discoveryOf("E"), Discovery.UNDISCOVERED);
  assert.equal(isWalkable(room, 10, 3), false);
  assert.equal(isWalkable(room, 16, 9), false);
  walk(game, room.doors[shortcut].at.B);
  assert.equal(game.move([1, 0]), "shortcut");
  assert.equal(game.openShortcut(shortcut), true);
  assert.equal(game.openShortcut(shortcut), false);
  walk(game, objects.OBJ_BAG.at);
  walk(game, objects.OBJ_MEDKIT.at);
  walk(game, room.start);
  walk(game, objects.NODE_TABLE.at);
  walk(game, objects.OBJ_MOTHER.at);
  assert.deepEqual([...game.state.discoveredRooms].sort(), ["A", "B", "C", "D", "E", "F"]);
  assert.equal(game.state.deepRemaining, 2);
  assert.equal(game.state.phase, Phase.EXPLORATION);
});

test("02 日記、照片、醫藥櫃、收據及耳機免費並保留原資訊", () => {
  const game = play();
  for (const id of ["OBJ_DIARY", "OBJ_PHOTO", "OBJ_MEDKIT", "OBJ_RECEIPT", "OBJ_HEADPHONE"]) {
    assert.ok(inspect(game, id).added.length);
    assert.deepEqual(inspect(game, id).added, []);
  }
  assert.equal(game.state.owned.size, 6);
  assert.equal(game.state.deepRemaining, 2);
  assert.equal(game.state.phase, Phase.EXPLORATION);
});

test("03 抽屜開啟並移開筆盒後才能取得充電線，場景進度保留", () => {
  const game = play();
  scene(game, "NODE_DRAWER");
  assert.equal(game.interactScene("cable").ok, false);
  hotspot(game, "handle");
  assert.equal(game.interactScene("cable").ok, false);
  hotspot(game, "case");
  assert.ok(game.leaveScene());
  scene(game, "NODE_DRAWER");
  assert.equal(game.flag("pencilCaseMoved"), true);
  hotspot(game, "cable");
  assert.ok(game.has("ITEM_CHARGER"));
  assert.equal(game.interactScene("cable").ok, false);
  assert.equal(game.state.owned.size, 1);
});

test("04 手機需要選用充電線，亮屏後讀摘要才能取得基本資訊", () => {
  const game = play();
  scene(game, "OBJ_PHONE");
  assert.equal(game.interactScene("charge", "ITEM_CHARGER").ok, false);
  assert.equal(game.interactScene("records").ok, false);
  game.leaveScene();
  cable(game);
  scene(game, "OBJ_PHONE");
  assert.equal(game.interactScene("charge").ok, false);
  hotspot(game, "charge", "ITEM_CHARGER");
  assert.equal(game.has("I_PHONE_NOTICE"), false);
  hotspot(game, "records");
  assert.equal(game.has("I_PHONE_NOTICE") && game.has("I_PHONE_INJURY"), true);
  game.leaveScene();
  walk(game, objects.OBJ_PHOTO.at);
  assert.ok(game.openScene("phone", true));
  assert.ok(game.flag("phoneOn"));
  assert.deepEqual(hotspot(game, "records").added ?? [], []);
  assert.equal(game.state.deepRemaining, 2);
});

test("05 書包及餐桌各有兩片碎片，遮擋與夾層防止提前或重複取得", () => {
  const game = play();
  scene(game, "OBJ_BAG");
  assert.equal(game.interactScene("fragmentA").ok, false);
  hotspot(game, "unzip");
  assert.equal(game.interactScene("fragmentB").ok, false);
  game.leaveScene();
  bag(game);
  assert.deepEqual([...game.state.owned], ["FRAGMENT_A", "FRAGMENT_B"]);
  table(game);
  assert.equal(game.state.owned.size, 4);
  assert.equal(game.interactScene("fragmentC").ok, false);
  assert.equal(game.state.deepRemaining, 2);
});

test("06 可以拼兩片碎片，但完整通知單仍須等到四片", () => {
  const game = play();
  bag(game);
  scene(game, "NODE_TABLE");
  hotspot(game, "board");
  solve(game, "FRAGMENT_A");
  solve(game, "FRAGMENT_B");
  assert.equal(place(game, "FRAGMENT_C").ok, false);
  assert.equal(game.has("I_CLUB_SCHEDULE"), false);
});

test("07 四片方向或位置有誤不吸附完成，重設不用資源", () => {
  const game = play();
  bag(game);
  table(game);
  const [x, y] = puzzle.pieces.FRAGMENT_A.center.map((coord, i) => coord + puzzle.origin[i]);
  assert.ok(place(game, "FRAGMENT_A", [x, y]).ok);
  assert.equal(game.pieces.FRAGMENT_A.snapped, false);
  assert.ok(place(game, "FRAGMENT_D", [170, 162]).ok);
  assert.equal(game.pieces.FRAGMENT_D.snapped, false);
  assert.equal(game.has("I_CLUB_SCHEDULE"), false);
  assert.equal(game.state.deepRemaining, 2);
  assert.ok(game.resetPieces().ok);
  assert.equal(game.pieces.FRAGMENT_A.angle, 90);
  assert.equal(game.pieces.FRAGMENT_D.x, puzzle.pieces.FRAGMENT_D.start[0]);
});

test("08 四片在正確位置及方向後，出現單一可重讀通知單", () => {
  const game = play();
  club(game);
  assert.ok(game.state.owned.has("I_CLUB_SCHEDULE"));
  assert.equal(game.state.owned.size, 5);
  scene(game, "NODE_TABLE");
  assert.ok(hotspot(game, "board").ok);
  assert.equal(place(game, "FRAGMENT_A").ok, false);
  assert.equal(game.resetPieces().ok, false);
});

test("09 未完成的碎片位置、角度與吸附跨場景保留", () => {
  const game = play();
  table(game);
  solve(game, "FRAGMENT_C");
  assert.ok(game.placePiece("FRAGMENT_D", 720, 320, true).ok);
  const saved = structuredClone(game.pieces);
  game.leaveScene();
  bag(game);
  scene(game, "NODE_TABLE");
  assert.deepEqual(game.pieces, saved);
});

test("10 兩次深入調查耗盡後停用，普通探索繼續", () => {
  const game = play();
  inspect(game, "OBJ_DIARY");
  assert.ok(game.investigateDeep("DEEP_DIARY").ok);
  inspect(game, "OBJ_RECEIPT");
  assert.ok(game.investigateDeep("DEEP_CLINIC").ok);
  phone(game);
  assert.ok(game.openScene("phone"));
  assert.match(game.investigateDeep("DEEP_PHONE").message, /用完/);
  assert.equal(game.state.deepRemaining, 0);
  game.leaveScene();
  inspect(game, "OBJ_PHOTO");
  assert.equal(game.state.phase, Phase.EXPLORATION);
});

test("11 已完成的深入資訊可重讀，無法再扣除資源", () => {
  const game = play();
  inspect(game, "OBJ_DIARY");
  assert.ok(game.investigateDeep("DEEP_DIARY").ok);
  assert.match(game.investigateDeep("DEEP_DIARY").message, /已經完成/);
  assert.ok(ch01.records.D_DIARY_NEED.lines.length);
  assert.equal(game.state.deepRemaining, 1);
});

test("12 正式回覆擇一，可延後並由可用手機再回覆", () => {
  for (const id of ["PERSPECTIVE", "SUPPORT"]) {
    const game = play();
    phone(game);
    assert.equal(game.crossroadsPending, true);
    walk(game, objects.OBJ_PHOTO.at);
    assert.ok(game.openScene("phone", true));
    const reward = ch01.crossroads.choices[id].reward;
    assert.ok(game.chooseCrossroads(id).ok);
    assert.ok(game.has(reward));
    assert.equal(game.crossroadsPending, false);
    assert.equal(game.chooseCrossroads(id === "SUPPORT" ? "PERSPECTIVE" : "SUPPORT").ok, false);
    assert.equal(game.state.deepRemaining, 2);
  }
});

test("13 重要資訊只解鎖邀請，回到媽媽身邊才開始 Memory Shift", () => {
  const game = play();
  assert.equal(inspect(game, "OBJ_DIARY").invited, true);
  assert.equal(inspect(game, "OBJ_RECEIPT").invited, false);
  assert.equal(game.state.phase, Phase.EXPLORATION);
  assert.equal(game.startDialogue(), false);
  walk(game, objects.OBJ_MOTHER.at);
  assert.ok(game.offerMother());
  assert.equal(game.state.phase, Phase.EXPLORATION);
  assert.ok(game.startDialogue());
  assert.equal(game.state.phase, Phase.MEMORY_SHIFT);
  assert.ok(game.enterDialogue());
  assert.ok(game.state.owned.has("I_DIARY_FEELING"));
  assert.equal(game.conversation.number, 1);
});

test("14 沒有取得任一資訊，也可從客廳主動開始", () => {
  const game = startTalk(play());
  assert.deepEqual(responseIds(game), ["R1_B", "R1_A"]);
  assert.equal(game.state.owned.size, 0);
  assert.equal(game.state.view, View.DIALOGUE);
});

test("15 每個主題追問一次，取得情境資訊而不提交正式回應", () => {
  const game = startTalk(play());
  assert.ok(game.speak("press", null, "R1_SCHEDULE"));
  assert.equal(game.speak("press", null, "R1_SCHEDULE"), false);
  assert.ok(game.has("C_MOTHER_SCHEDULE"));
  assert.equal(game.conversation.number, 1);
  assert.equal(game.conversation.canPress, false);
  assert.equal(game.conversation.committed, null);
  assert.equal(reached(game).size, 0);
});

test("16 R1 正確出示通知單後仍可用另一項資訊正式回應", () => {
  const game = play();
  phone(game);
  club(game);
  startTalk(game);
  assert.ok(game.speak("present", "I_CLUB_SCHEDULE", game.conversation.id));
  assert.ok(reached(game).has("G_SCHEDULE"));
  assert.equal(game.conversation.canPresent, false);
  say(game, "R1_C");
  assert.ok(reached(game).has("G_NOTICE"));
});

test("17 R2 錯誤證據用掉出示機會，收據正式回應仍可澄清", () => {
  const game = play();
  club(game);
  inspect(game, "OBJ_RECEIPT");
  startTalk(game);
  say(game, "R1_D");
  const { id } = game.conversation;
  assert.ok(game.speak("present", "I_CLUB_SCHEDULE", id));
  assert.match(game.conversation.notes[0].feedback, /傷口/);
  assert.equal(reached(game).has("G_TREATMENT"), false);
  assert.equal(game.speak("present", "I_CLINIC_TREATMENT", id), false);
  say(game, "R2_C");
  assert.ok(reached(game).has("G_TREATMENT"));
});

test("18 查閱資訊和未正式選擇不會使用 Present，未取得不可出示", () => {
  const game = startTalk(play());
  assert.ok(game.conversation.canPresent);
  assert.equal(game.speak("present", "I_CLUB_SCHEDULE", game.conversation.id), false);
  assert.ok(game.conversation.canPresent);
  assert.equal(game.conversation.notes.length, 0);
});

test("19 行程 Combo 同時需要手機及完整通知單", () => {
  for (const [hasPhone, hasClub] of [[true, false], [false, true], [true, true]]) {
    const game = play();
    if (hasPhone) phone(game);
    if (hasClub) club(game);
    startTalk(game);
    assert.equal(responseIds(game).includes("R1_E"), hasPhone && hasClub);
  }
});

test("20 真實的活動資料與打算就醫不等於完成處置，行程 Combo 也無法代替感受", () => {
  const game = play();
  phone(game);
  club(game);
  startTalk(game);
  say(game, "R1_E");
  assert.ok(game.speak("present", "I_PHONE_INJURY", game.conversation.id));
  say(game, "R2_D");
  say(game, "R3_G");
  assert.deepEqual([...reached(game)].sort(), ["G_NOTICE", "G_SCHEDULE"]);
});

test("21 無日記也能表達感受或提出暫停", () => {
  for (const response of ["R3_B", "R3_C"]) {
    const game = startTalk(play());
    say(say(say(game, "R1_A"), "R2_A"), response);
    assert.ok(reached(game).has("G_FEELING"));
    assert.equal(reached(game).has("G_NEXT_STEP"), false);
    assert.equal(game.conversation.opening.includes("歇一歇"), response === "R3_C");
  }
});

test("22 R2 補查收據，每個正式目標只扣一次並解鎖新回應", () => {
  const game = startTalk(play());
  say(game, "R1_A");
  assert.equal(responseIds(game).includes("R2_C"), false);
  assert.ok(game.startInvestigation("clinic"));
  assert.ok(inspect(game, "OBJ_RECEIPT").completed);
  assert.equal(game.state.investigationRemaining, 1);
  assert.equal(inspect(game, "OBJ_RECEIPT").added.length, 0);
  assert.ok(game.leaveInvestigation());
  assert.equal(game.conversation.id, "R2_TREATMENT");
  assert.ok(responseIds(game).includes("R2_C"));
});

test("23 補查手機涵蓋充電線和亮屏，讀完才正式入包且朋友另選目標", () => {
  const game = startTalk(play());
  assert.ok(game.startInvestigation("phone"));
  cable(game);
  scene(game, "OBJ_PHONE");
  hotspot(game, "charge", "ITEM_CHARGER");
  assert.equal(game.state.owned.size, 0);
  assert.equal(game.state.investigationRemaining, 2);
  hotspot(game, "records");
  assert.ok(game.state.owned.has("I_PHONE_INJURY"));
  assert.ok(game.crossroadsPending);
  assert.equal(game.state.crossroadsChoice, null);
  assert.equal(game.chooseCrossroads("SUPPORT").ok, false);
  assert.equal(game.state.investigationRemaining, 1);
  game.leaveScene();
  game.leaveInvestigation();
  assert.ok(game.startInvestigation("friend"));
  assert.ok(game.openScene("phone", true));
  assert.ok(game.chooseCrossroads("SUPPORT").ok);
  assert.equal(game.state.investigationRemaining, 0);
  assert.equal(game.state.deepRemaining, 2);
});

test("24 多碎片補查涵蓋書包和餐桌，拼接完成才扣除一次", () => {
  const game = startTalk(play());
  assert.ok(game.startInvestigation("club"));
  table(game);
  solve(game, "FRAGMENT_C");
  game.leaveScene();
  assert.equal(game.state.investigationRemaining, 2);
  assert.equal(game.state.owned.size, 0);
  club(game);
  assert.equal(game.state.investigationRemaining, 1);
  assert.ok(game.state.owned.has("I_CLUB_SCHEDULE"));
  assert.ok(game.leaveInvestigation());
  assert.ok(responseIds(game).includes("R1_D"));
});

test("25 無關的新資訊不得入包，已取得的物件可重讀", () => {
  const game = play();
  inspect(game, "OBJ_PHOTO");
  startTalk(game);
  assert.ok(game.startInvestigation("clinic"));
  walk(game, objects.OBJ_DIARY.at);
  assert.match(game.inspectObject("OBJ_DIARY").message, /不是目前的調查目標/);
  assert.equal(game.has("I_DIARY_FEELING"), false);
  assert.equal(inspect(game, "OBJ_PHOTO").added.length, 0);
  assert.equal(game.state.investigationRemaining, 2);
});

test("26 取消保留同目標暫存，不會借給其他調查或對話", () => {
  const game = startTalk(play());
  assert.ok(game.startInvestigation("phone"));
  cable(game);
  assert.ok(game.has("ITEM_CHARGER"));
  assert.equal(game.state.owned.has("ITEM_CHARGER"), false);
  assert.ok(game.leaveInvestigation());
  assert.equal(game.has("ITEM_CHARGER"), false);
  assert.equal(game.state.investigationRemaining, 2);
  assert.ok(game.startInvestigation("club"));
  bag(game);
  assert.ok(game.leaveInvestigation());
  assert.equal(game.has("FRAGMENT_A"), false);
  assert.ok(game.startInvestigation("phone"));
  assert.ok(game.has("ITEM_CHARGER"));
  assert.equal(game.has("FRAGMENT_A"), false);
  phone(game);
  assert.ok(game.leaveInvestigation());
  assert.ok(game.startInvestigation("club"));
  assert.ok(game.has("FRAGMENT_A") && game.has("FRAGMENT_B"));
  assert.equal(game.state.investigationRemaining, 1);
});

test("27 補查深入來源需有原始資訊，成功同時使用兩種各一次", () => {
  const game = play();
  inspect(game, "OBJ_RECEIPT");
  startTalk(game);
  assert.equal(game.startInvestigation("DEEP_DIARY"), false);
  assert.ok(game.startInvestigation("DEEP_CLINIC"));
  assert.equal(game.investigateDeep("DEEP_CLINIC").ok, false);
  walk(game, objects.OBJ_RECEIPT.at);
  assert.ok(game.investigateDeep("DEEP_CLINIC").completed);
  assert.equal(game.state.deepRemaining, 1);
  assert.equal(game.state.investigationRemaining, 1);
  assert.ok(game.leaveInvestigation());
  assert.ok(game.has("D_CLINIC_CARE"));
});

test("28 返回原輪次保留 Press、Present 和成果，讀取新資料後更新選項", () => {
  const game = play();
  phone(game);
  startTalk(game);
  assert.ok(game.speak("press", null, game.conversation.id));
  assert.ok(game.speak("present", "I_PHONE_NOTICE", game.conversation.id));
  const origin = game.state.position;
  assert.ok(game.startInvestigation("club"));
  club(game);
  assert.ok(game.leaveInvestigation());
  assert.equal(game.state.position, origin);
  assert.equal(game.conversation.id, "R1_SCHEDULE");
  assert.equal(game.conversation.canPress, false);
  assert.equal(game.conversation.canPresent, false);
  assert.equal(game.conversation.notes.length, 2);
  assert.ok(reached(game).has("G_NOTICE"));
  assert.ok(responseIds(game).includes("R1_E"));
  assert.equal(game.conversation.committed, null);
});

test("29 兩次目標完成後不再開啟補充調查，正式回應正常", () => {
  const game = startTalk(play());
  for (const [target, object] of [["clinic", "OBJ_RECEIPT"], ["diary", "OBJ_DIARY"]]) {
    assert.ok(game.startInvestigation(target));
    assert.ok(inspect(game, object).completed);
    game.leaveInvestigation();
  }
  assert.equal(game.state.investigationRemaining, 0);
  assert.deepEqual(game.investigationTargets(), []);
  assert.equal(game.startInvestigation("club"), false);
  assert.ok(say(game, "R1_A"));
});

test("30 第四輪僅能補一項指定的遺漏，正式提交後不能再補另一項", () => {
  const game = play();
  inspect(game, "OBJ_DIARY");
  assert.ok(game.investigateDeep("DEEP_DIARY").ok);
  inspect(game, "OBJ_RECEIPT");
  assert.ok(game.investigateDeep("DEEP_CLINIC").ok);
  startTalk(game);
  say(say(say(game, "R1_A"), "R2_A"), "R3_A");
  assert.ok(responseIds(game).includes("R4_REPAIR_TREATMENT"));
  assert.ok(game.speak("respond", "R4_REPAIR_FEELING", game.conversation.id));
  assert.equal(game.speak("respond", "R4_REPAIR_TREATMENT", game.conversation.id), false);
  assert.deepEqual([...reached(game)].sort(), ["G_FEELING", "G_NEXT_STEP"]);
});

test("31 不用深入調查與補查也能取得五項成果及章末記憶", () => {
  const game = play();
  phone(game);
  club(game);
  inspect(game, "OBJ_RECEIPT");
  startTalk(game);
  const record = end(noDeep(game));
  assert.equal(record.objectiveResult, "completed");
  assert.equal(record.goals.filter((goal) => goal.reached).length, 5);
  assert.equal(record.deepUsed, 0);
  assert.equal(record.investigationUsed, 0);
  assert.equal(record.memoryId, "MEMORY_CH01");
});

test("32 手機加深入日記，靠兩次補查與 R4 補救可達成五項成果", () => {
  const game = play();
  phone(game);
  inspect(game, "OBJ_DIARY");
  assert.ok(game.investigateDeep("DEEP_DIARY").ok);
  startTalk(game);
  assert.ok(game.startInvestigation("club"));
  club(game);
  game.leaveInvestigation();
  say(game, "R1_E");
  assert.ok(game.startInvestigation("clinic"));
  inspect(game, "OBJ_RECEIPT");
  game.leaveInvestigation();
  say(say(say(game, "R2_C"), "R3_G"), "R4_REPAIR_FEELING");
  const record = end(game);
  assert.equal(record.objectiveResult, "completed");
  assert.equal(record.deepUsed, 1);
  assert.equal(record.investigationUsed, 2);
});

test("33 無準備玩家能以基本感受和安排走到部分完成", () => {
  const game = startTalk(play());
  const record = end(say(say(say(say(game, "R1_A"), "R2_A"), "R3_B"), "R4_B"));
  assert.equal(record.objectiveResult, "partial");
  assert.deepEqual(record.goals.filter((goal) => goal.reached).map((goal) => goal.id), ["G_FEELING", "G_NEXT_STEP"]);
});

test("34 未成立任何成果仍進共同結局並保存傾聽記憶", () => {
  const game = startTalk(play());
  const record = end(say(say(say(say(game, "R1_A"), "R2_A"), "R3_A"), "R4_A"));
  assert.equal(record.objectiveResult, "incomplete");
  assert.equal(record.memoryId, "MEMORY_CH01");
});

test("35 提前結束保留已成立的成果，不自動補發或觸發第二次", () => {
  const game = play();
  phone(game);
  startTalk(game);
  assert.ok(game.speak("present", "I_PHONE_NOTICE", game.conversation.id));
  assert.ok(game.finishDialogue());
  assert.equal(game.finishDialogue(), false);
  const record = end(game);
  assert.deepEqual(record.goals.filter((goal) => goal.reached).map((goal) => goal.id), ["G_NOTICE"]);
});

test("36 重玩清除現局，Legacy 載入既有摘要並於新結局更新", () => {
  const game = play();
  phone(game, "PERSPECTIVE");
  startTalk(game);
  game.finishDialogue();
  const memory = end(game);
  const key = "the-unspoken-words.CH01.legacy";
  const old = { chapterId: "CH01", memoryId: "MEMORY_CH01", summary: "舊版記憶", roundsUsed: 3 };
  const map = new Map([[key, JSON.stringify(old)]]);
  const makeStore = () => createLegacyStore(ch01, () => ({ getItem: (id) => map.get(id), setItem: (id, value) => map.set(id, value) }));
  assert.deepEqual(makeStore().load(), old);
  assert.ok(makeStore().save(memory));
  assert.deepEqual(makeStore().load(), JSON.parse(JSON.stringify(memory)));
  assert.ok(game.start());
  assert.equal(game.state.owned.size, 0);
  assert.equal(game.state.crossroadsChoice, null);
  assert.deepEqual(game.state.sceneFlags, {});
  assert.equal(game.state.deepRemaining, 2);
  assert.equal(game.state.investigationRemaining, 2);
  assert.equal(game.state.dialogue, null);
  assert.equal(game.state.pieces.FRAGMENT_A.angle, 90);
});

test("37 地圖輸入在特寫及對話暫停，退出特寫回到原位置", () => {
  const game = play();
  scene(game, "NODE_DRAWER");
  const origin = game.state.position;
  assert.equal(game.move([0, 1]), "unavailable");
  assert.ok(game.leaveScene());
  assert.equal(game.state.position, origin);
  assert.equal(game.move([0, 1]), null);
  startTalk(game);
  assert.equal(game.move([1, 0]), "unavailable");
});

test("38 舊的 AP、移動額度及紙條狀態不在新版正常流程", () => {
  const game = play();
  phone(game);
  inspect(game, "OBJ_PHOTO");
  club(game);
  assert.equal(game.state.phase, Phase.EXPLORATION);
  for (const key of ["ap", "memoryCount", "movementRemaining", "situation"]) assert.equal(key in game.state, false);
  assert.equal(game.state.owned.has("TASK_NOTE_CH01"), false);
  startTalk(game);
  assert.equal(game.conversation.total, 4);
});

test("39 四個深入方向任選兩個的六種組合都可進入共同結局", () => {
  const ids = Object.keys(ch01.deep);
  for (let i = 0; i < ids.length; i++) for (const second of ids.slice(i + 1)) {
    const game = play();
    phone(game, "SUPPORT");
    club(game);
    inspect(game, "OBJ_RECEIPT");
    inspect(game, "OBJ_DIARY");
    for (const id of [ids[i], second]) {
      const source = ch01.deep[id];
      if (source.closeUp) assert.ok(game.openScene("phone", true));
      else walk(game, objects[source.object].at);
      assert.ok(game.investigateDeep(id).ok);
      if (source.closeUp) game.leaveScene();
    }
    assert.equal(end(noDeep(startTalk(game))).objectiveResult, "completed");
  }
});

test("40 快速重複確認不能重複扣除、跳輪次或重複結算", () => {
  const game = play();
  inspect(game, "OBJ_DIARY");
  assert.ok(game.investigateDeep("DEEP_DIARY").ok);
  assert.equal(game.investigateDeep("DEEP_DIARY").ok, false);
  assert.equal(game.state.deepRemaining, 1);
  startTalk(game);
  const first = game.conversation.id;
  assert.ok(game.speak("respond", "R1_A", first));
  assert.equal(game.speak("respond", "R1_A", first), false);
  assert.ok(game.advance(first));
  assert.equal(game.advance(first), false);
  assert.equal(game.conversation.number, 2);
  assert.ok(game.finishDialogue());
  assert.equal(game.finishDialogue(), false);
  end(game);
  assert.equal(game.finishEnding(), false);
});
