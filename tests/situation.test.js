import assert from "node:assert/strict";
import { test } from "node:test";
import { situation } from "../src/chapters/ch01-situation.js";
import { inspectSituation, performAction, startSituation } from "../src/situation.js";

const sources = [
  ["E_PHONE"], ["E_RECEIPT"], ["M_DIARY", "R_EYE_MASK"], ["M_PHOTO"],
  ["R_MEDKIT"], ["R_MUSIC"], ["E_NOTICE", "E_SCHEDULE"], ["I_FRIEND_TIME"],
];

function enumerate(initialInventory) {
  const count = { routes: 0, complete: 0, combo: 0 };
  const completedActions = new Set();
  const outcomes = new Set();

  function visit(state, inventory) {
    const view = inspectSituation(situation, state, inventory);
    if (view.remaining === 0) {
      assert.equal(state.history.length, 3);
      assert.equal(view.actions.length, 0);
      count.routes += 1;
      const { achieved, combo, objectiveResult } = view.result;
      outcomes.add(JSON.stringify([objectiveResult, achieved]));
      if (objectiveResult === "completed") {
        count.complete += 1;
        completedActions.add(state.history.map(({ id }) => id).join(","));
      }
      if (combo) {
        count.combo += 1;
        assert.deepEqual(state.history.map(({ id }) => id), ["reserve", "clarify", "express"]);
        assert.ok(["receipt", "phone"].includes(state.history[1].aid));
        assert.ok(["diary", "photo"].includes(state.history[2].aid));
        assert.deepEqual(achieved.map(({ id }) => id), ["clarified", "exchange", "request"]);
      }
      return;
    }
    const enabled = view.actions.filter(({ reason }) => !reason);
    assert.ok(enabled.length > 0, JSON.stringify(state));
    for (const id of Object.keys(situation.actions)) {
      assert.equal(performAction(situation, state, inventory, id, null, view.turn).ok,
        enabled.some((action) => action.id === id), id + " " + view.turn);
    }
    for (const action of enabled) {
      assert.equal(action.cost, 1);
      for (const aid of [null, ...action.aids.map(({ id }) => id)]) {
        const next = performAction(situation, state, inventory, action.id, aid, view.turn);
        assert.equal(next.ok, true);
        assert.equal(next.situation.history.length, state.history.length + 1);
        assert.equal(new Set(next.situation.history.map(({ id }) => id)).size, next.situation.history.length);
        visit(next.situation, next.inventory);
      }
    }
  }

  visit(startSituation(situation), new Set(initialInventory));
  assert.ok(completedActions.has("write,deliver,follow"));
  assert.ok(completedActions.size > 1);
  assert.ok(outcomes.size > 1);
  return count;
}

test("逐一枚舉三回合行動與輔助選擇，256 種資源狀態皆有通關解法且無流程死角", (t) => {
  const profiles = Array.from({ length: 2 ** sources.length }, (_, mask) =>
    sources.flatMap((items, i) => mask & (1 << i) ? items : []));
  const totals = profiles.map(enumerate);
  const empty = totals[0];
  // The 5 AP route has phone, photo, receipt, headphones and schoolbag.
  const fiveAP = totals[1 + 2 + 8 + 32 + 64];
  assert.equal(empty.combo, 0);
  assert.ok(fiveAP.routes > empty.routes);
  assert.ok(fiveAP.complete > empty.complete);
  assert.ok(fiveAP.combo > 0);
  const all = totals.reduce((sum, row) => ({
    routes: sum.routes + row.routes, complete: sum.complete + row.complete, combo: sum.combo + row.combo,
  }), { routes: 0, complete: 0, combo: 0 });
  t.diagnostic(JSON.stringify({ profiles: totals.length, empty, fiveAP, all }));
});
