export function newDialogue() {
  return { index: 0, usedPress: false, usedPresent: false, committed: null, paused: false, goals: new Set(), notes: [], history: [] };
}

const read = (value, state) => typeof value === "function" ? value(state) : value;

function unlocked(response, state, owned) {
  return (!response.all || response.all.every((id) => owned.has(id)))
    && (!response.any || response.any.some((id) => owned.has(id)))
    && (!response.missing || !state.goals.has(response.missing));
}

export function dialogueView(definition, state, owned) {
  const round = definition.rounds[state.index];
  return {
    id: round.id, title: round.title, number: state.index + 1, total: definition.rounds.length,
    speaker: definition.speaker, opening: read(round.opening, state), notes: state.notes,
    responses: round.responses.filter((response) => unlocked(response, state, owned)),
    canPress: Boolean(round.press && !state.usedPress && !state.committed), usedPress: state.usedPress,
    supportsPresent: Boolean(round.present), canPresent: Boolean(round.present && !state.usedPresent && !state.committed),
    usedPresent: state.usedPresent, committed: state.committed, last: state.index + 1 === definition.rounds.length,
  };
}

export function converse(definition, state, owned, kind, id, expectedRound) {
  const round = definition.rounds[state.index];
  if (state.committed || expectedRound !== round.id) return null;
  if (kind === "press") {
    if (state.usedPress || !round.press) return null;
    const { reward, line, feedback } = round.press;
    return { reward, state: { ...state, usedPress: true, notes: [...state.notes, { kind, line, feedback }] } };
  }
  if (kind === "present") {
    if (!round.present || state.usedPresent || !owned.has(id)) return null;
    const match = Object.hasOwn(round.present, id) ? round.present[id] : null;
    const goals = new Set([...state.goals, ...(match?.goals ?? [])]);
    return { state: { ...state, usedPresent: true, goals,
      notes: [...state.notes, { kind, evidence: id, feedback: match?.feedback ?? round.unrelated }],
    } };
  }
  if (kind !== "respond") return null;
  const response = round.responses.find((option) => option.id === id && unlocked(option, state, owned));
  if (!response) return null;
  const goals = new Set([...state.goals, ...response.goals]);
  const next = { ...state, goals, paused: state.paused || Boolean(response.pause) };
  const entry = { round: round.id, id, line: response.line, feedback: read(response.feedback, next),
    wrap: read(round.after, next), notes: state.notes };
  return { state: { ...next, committed: entry, history: [...state.history, entry] } };
}

export function nextDialogue(definition, state, expectedRound) {
  if (!state.committed || definition.rounds[state.index].id !== expectedRound) return null;
  if (state.index + 1 === definition.rounds.length) return { finished: true };
  return { state: { ...state, index: state.index + 1, usedPress: false, usedPresent: false, committed: null, notes: [] } };
}

export function dialogueResult(definition, state) {
  const goals = Object.entries(definition.goals).map(([id, title]) => ({ id, title, reached: state.goals.has(id) }));
  const reached = goals.filter((goal) => goal.reached).length;
  return {
    objectiveResult: reached === goals.length ? "completed" : reached > 0 ? "partial" : "incomplete",
    goals, history: state.history,
  };
}
