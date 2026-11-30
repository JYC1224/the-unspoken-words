export function explorationClues(definition, inventory) {
  return Object.values(definition.clues).filter((clue) => inventory.has(clue.inventory));
}

export function startSituation(definition) {
  return { facts: { ...definition.initial }, scene: definition.startScene, history: [] };
}

function contextOf(definition, state, inventory) {
  const turn = state.history.length + 1;
  return {
    turn, period: definition.timeline[turn - 1], remaining: Math.max(0, definition.timeline.length - state.history.length),
    facts: state.facts, history: state.history, inventory,
  };
}

function owns(resource, inventory) {
  return resource.requires.every((id) => inventory.has(id));
}

function actionView(definition, ctx, id) {
  if (!Object.hasOwn(definition.actions, id)) return null;
  const action = definition.actions[id];
  const inWindow = action.times.includes(ctx.turn);
  let reason = null;
  if (!ctx.remaining) reason = "今晚的行動次數已用完。";
  else if (ctx.history.some((entry) => entry.id === id)) reason = "今晚已經做過這件事。";
  else if (!inWindow) reason = action.window;
  else reason = action.lock?.(ctx) ?? null;
  const aids = (action.aids ?? []).filter((id) => owns(definition.resources[id], ctx.inventory)).map((id) => ({
    id, title: definition.resources[id].title, detail: definition.resources[id].use,
  }));
  return {
    id, title: action.title, purpose: action.purpose, scene: action.scene, window: action.window,
    round: ctx.turn, cost: 1, reason, aids,
  };
}

export function inspectSituation(definition, state, inventory) {
  const ctx = contextOf(definition, state, inventory);
  const used = new Set(state.history.map(({ id }) => id));
  const actions = ctx.remaining ? Object.entries(definition.actions)
    .filter(([id, action]) => !used.has(id) && (action.show?.(ctx) ?? action.times.includes(ctx.turn)))
    .map(([id]) => actionView(definition, ctx, id)) : [];
  const offered = new Set(actions.filter(({ reason }) => !reason).flatMap(({ aids }) => aids.map(({ id }) => id)));
  const resources = Object.entries(definition.resources)
    .filter(([, item]) => owns(item, inventory))
    .map(([id, item]) => ({
      id, ...item, type: item.task ? "task" : offered.has(id) ? "aid" : "context",
      lines: typeof item.lines === "function" ? item.lines(ctx) : item.lines,
    }));
  const result = grade(definition, ctx);
  return {
    turn: ctx.turn, period: ctx.period, remaining: ctx.remaining, actions, resources,
    scene: definition.scenes[state.scene], latest: state.history.at(-1),
    situation: definition.describe(ctx),
    objectives: definition.status(ctx), result,
  };
}

export function performAction(definition, state, inventory, id, aid, expectedRound) {
  const ctx = contextOf(definition, state, inventory);
  if (ctx.turn !== expectedRound) return { ok: false, reason: "時間已經前進，請查看目前可以做的行動。" };
  const view = actionView(definition, ctx, id);
  if (!view || view.reason) return { ok: false, reason: view?.reason ?? "這個行動不存在。" };
  if (aid !== null && !view.aids.some((choice) => choice.id === aid)) {
    return { ok: false, reason: "目前無法用這件物品輔助這項行動。" };
  }

  const effect = definition.actions[id].effect(ctx, aid);
  const nextInventory = new Set(inventory);
  for (const item of effect.remove ?? []) nextInventory.delete(item);
  for (const item of effect.add ?? []) nextInventory.add(item);
  const entry = {
    id, aid, title: view.title, turn: ctx.turn, time: ctx.period.time + " · " + ctx.period.label, scene: view.scene,
    speaker: effect.speaker ?? "你", line: effect.line, change: effect.change, missed: effect.missed ?? null,
  };
  return {
    ok: true,
    inventory: nextInventory,
    situation: { facts: { ...state.facts, ...effect.changes }, scene: view.scene, history: [...state.history, entry] },
  };
}

function grade(definition, ctx) {
  const objectiveResult = definition.objective.met(ctx) ? "completed"
    : definition.objective.progress(ctx) ? "partial" : "incomplete";
  const achieved = definition.extras.filter((extra) => extra.met(ctx)).map(({ id, title }) => ({ id, title }));
  const special = definition.combos.find((combo) => combo.met(ctx));
  return {
    objectiveResult,
    achieved,
    combo: special ? { id: special.id, title: special.title, explanation: special.explain(ctx) } : null,
    unresolved: [
      ...(objectiveResult === "completed" ? [] : [definition.objective.open]),
      ...definition.extras.filter((extra) => !extra.met(ctx)).map((extra) => extra.open),
      ...ctx.history.flatMap((action) => action.missed ? [action.missed] : []),
    ],
    reflection: definition.reflect(ctx, special),
  };
}
