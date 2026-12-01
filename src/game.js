import { discoveryOf, objectAt, sameTile, stepInRoom, zoneAt } from "./room.js";
import { converse, dialogueResult, dialogueView, newDialogue, nextDialogue } from "./dialogue.js";
import { assembled, fitPiece, initialPieces } from "./puzzle.js";

export const Phase = Object.freeze({
  TITLE: "TITLE", INTRO: "INTRO", EXPLORATION: "EXPLORATION", MEMORY_SHIFT: "MEMORY_SHIFT",
  DIALOGUE: "DIALOGUE", ENDING: "ENDING", RESULT: "RESULT",
});

export const View = Object.freeze({ RPG: "RPG", CLOSE_UP: "CLOSE_UP", DIALOGUE: "DIALOGUE" });

const failure = (message) => ({ ok: false, message });

export class Game {
  constructor(chapter) {
    this.chapter = chapter;
    this.reset();
  }

  reset() {
    const position = [...this.chapter.room.start];
    const currentZone = zoneAt(this.chapter.room, position);
    this.state = {
      phase: Phase.TITLE, view: View.RPG, position, currentZone, closeUp: null,
      discoveredRooms: new Set([currentZone]), openShortcuts: new Set(),
      owned: new Set(), sceneFlags: {}, pieces: initialPieces(this.chapter.puzzle),
      deepRemaining: this.chapter.deepLimit, investigationRemaining: this.chapter.investigationLimit,
      invitation: false, crossroadsChoice: null, dialogue: null, investigation: null, drafts: new Map(), resolution: null,
    };
  }

  start() {
    if (![Phase.TITLE, Phase.RESULT].includes(this.state.phase)) return false;
    this.reset();
    this.state.phase = Phase.INTRO;
    return true;
  }

  enterExploration() {
    if (this.state.phase !== Phase.INTRO) return false;
    this.state.phase = Phase.EXPLORATION;
    return true;
  }

  get exploringHouse() {
    return this.state.phase === Phase.EXPLORATION || Boolean(this.state.investigation);
  }

  get canMove() {
    return this.exploringHouse && this.state.view === View.RPG;
  }

  get isTalking() {
    return this.state.phase === Phase.DIALOGUE && this.state.view === View.DIALOGUE;
  }

  get effectiveOwned() {
    const draft = this.state.investigation?.draft;
    return draft?.owned.size ? new Set([...this.state.owned, ...draft.owned]) : this.state.owned;
  }

  has(id) {
    return this.state.owned.has(id) || Boolean(this.state.investigation?.draft.owned.has(id));
  }

  flag(id) {
    return this.state.investigation?.draft.flags[id] ?? this.state.sceneFlags[id] ?? false;
  }

  get pieces() {
    return this.state.investigation?.draft.pieces ?? this.state.pieces;
  }

  get sceneContext() {
    return { flag: (id) => this.flag(id), has: (id) => this.has(id) };
  }

  discoveryOf(id) {
    return discoveryOf(this.chapter.room, this.state, id);
  }

  atObject(id) {
    const object = this.chapter.objects[id];
    return Boolean(object && sameTile(object.at, this.state.position));
  }

  get nearby() {
    if (!this.canMove) return null;
    const { position, currentZone } = this.state;
    return Object.entries(this.chapter.room.doors).find(([, door]) =>
      door.at?.[currentZone] && sameTile(door.at[currentZone], position))?.[0]
      ?? objectAt(this.chapter.objects, position);
  }

  move([dx, dy]) {
    const state = this.state;
    if (!this.canMove) return "unavailable";
    if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) return "direction";
    const room = this.chapter.room;
    const next = stepInRoom(room, state.position, [dx, dy], state.openShortcuts);
    if (next === state.position) {
      const attempted = [next[0] + dx, next[1] + dy];
      const locked = Object.entries(room.doors).some(([id, door]) =>
        door.shortcut && !state.openShortcuts.has(id) && sameTile(door.tile, attempted));
      return locked ? "shortcut" : "wall";
    }
    state.currentZone = zoneAt(room, next);
    state.discoveredRooms.add(state.currentZone);
    state.position = next;
    return null;
  }

  openShortcut(id) {
    const { currentZone, position, openShortcuts } = this.state;
    const at = this.chapter.room.doors[id]?.at?.[currentZone];
    if (!this.canMove || !at || !sameTile(at, position) || openShortcuts.has(id)) return false;
    openShortcuts.add(id);
    return true;
  }

  openScene(id, portable = false) {
    if (!this.canMove || !Object.hasOwn(this.chapter.closeUps, id)) return false;
    const near = this.chapter.objects[this.nearby]?.closeUp === id;
    const portableItem = this.chapter.closeUps[id].portableItem;
    if (!near && !(portable && portableItem && this.has(portableItem))) return false;
    this.state.view = View.CLOSE_UP;
    this.state.closeUp = id;
    return true;
  }

  leaveScene() {
    if (this.state.view !== View.CLOSE_UP) return false;
    this.state.view = View.RPG;
    this.state.closeUp = null;
    return true;
  }

  #scopeProblem(group) {
    if (this.state.phase === Phase.EXPLORATION) return null;
    const investigation = this.state.investigation;
    if (investigation?.done) return "調查已完成，可以返回目前的對話。";
    if (investigation?.id === group) return null;
    return "這不是目前的調查目標。";
  }

  #update(group, { awards = [], marks = {}, pieces }) {
    const problem = this.#scopeProblem(group);
    if (problem) return failure(problem);
    const added = awards.filter((id) => !this.has(id));
    const state = this.state;
    const investigation = state.investigation;
    if (investigation) {
      const { draft, target } = investigation;
      for (const id of added) draft.owned.add(id);
      Object.assign(draft.flags, marks);
      if (pieces) draft.pieces = pieces;
      if (target.rewards?.every((id) => this.has(id)) || target.either?.some((id) => this.has(id))) {
        for (const id of draft.owned) state.owned.add(id);
        Object.assign(state.sceneFlags, draft.flags);
        if (draft.pieces) state.pieces = draft.pieces;
        state.investigationRemaining -= 1;
        investigation.done = true;
        state.drafts.delete(group);
      }
      return { ok: true, added, completed: investigation.done };
    }

    for (const id of added) state.owned.add(id);
    Object.assign(state.sceneFlags, marks);
    if (pieces) state.pieces = pieces;
    const invited = !state.invitation && this.chapter.invitation.sources.some((id) => state.owned.has(id));
    if (invited) state.invitation = true;
    return { ok: true, added, invited };
  }

  inspectObject(id) {
    const object = this.chapter.objects[id];
    if (!this.canMove || !this.atObject(id) || !object.awards) return failure("請靠近要查看的物件。");
    if (object.awards.every((key) => this.has(key))) return { ok: true, added: [] };
    return this.#update(object.group, { awards: object.awards });
  }

  interactScene(id, item = null) {
    const actions = this.chapter.closeUps[this.state.closeUp]?.actions;
    const action = actions && Object.hasOwn(actions, id) ? actions[id] : null;
    if (this.state.view !== View.CLOSE_UP || !action || (action.when && !action.when(this.sceneContext))) {
      return failure("現在還不能操作這個物件。");
    }
    if (action.requiresItem && (item !== action.requiresItem || !this.has(item))) return failure(action.noItem);
    if (action.intent === "friends" || action.read?.every((key) => this.has(key))) return { ok: true, action };
    if (action.intent === "board") {
      const problem = !this.has(this.chapter.puzzle.reward) && this.#scopeProblem(action.group);
      return problem ? failure(problem) : { ok: true, action };
    }
    const marks = action.toggle ? { [action.toggle]: !this.flag(action.toggle) } : action.marks;
    const result = this.#update(action.group, { awards: action.awards, marks });
    return { ...result, action };
  }

  #puzzleProblem() {
    const puzzle = this.chapter.puzzle;
    if (this.state.view !== View.CLOSE_UP || this.state.closeUp !== puzzle.scene) return "請先到拼組桌面。";
    if (this.has(puzzle.reward)) return "通知單已經拼好了。";
    return this.#scopeProblem(puzzle.group);
  }

  placePiece(id, x, y, rotate = false) {
    const puzzle = this.chapter.puzzle;
    const problem = this.#puzzleProblem();
    if (problem) return failure(problem);
    if (!Object.hasOwn(puzzle.pieces, id) || !this.has(id) || !Number.isFinite(x) || !Number.isFinite(y)) {
      return failure("請先找到這張碎片。");
    }
    const angle = (this.pieces[id].angle + (rotate ? 90 : 0)) % 360;
    const pieces = { ...this.pieces, [id]: fitPiece(puzzle, id, x, y, angle) };
    const complete = assembled(puzzle, pieces, this.effectiveOwned);
    return this.#update(puzzle.group, { pieces, awards: complete ? [puzzle.reward] : [] });
  }

  resetPieces() {
    const problem = this.#puzzleProblem();
    if (problem) return failure(problem);
    return this.#update(this.chapter.puzzle.group, { pieces: initialPieces(this.chapter.puzzle) });
  }

  get crossroadsPending() {
    return this.has(this.chapter.crossroads.trigger) && !this.state.crossroadsChoice;
  }

  chooseCrossroads(id) {
    const { choices, scene, target } = this.chapter.crossroads;
    if (this.state.closeUp !== scene || !this.crossroadsPending || !Object.hasOwn(choices, id)) {
      return failure("這則訊息已經處理過，或還未查看手機紀錄。");
    }
    const choice = choices[id];
    const result = this.#update(target, { awards: [choice.reward] });
    if (result.ok) this.state.crossroadsChoice = id;
    return result;
  }

  #hasRequirements(definition) {
    const owned = this.state.owned;
    return (!definition.requires || definition.requires.every((id) => owned.has(id)))
      && (!definition.either || definition.either.some((id) => owned.has(id)));
  }

  deepProblem(id) {
    const definition = this.chapter.deep[id];
    if (!definition || !this.#hasRequirements(definition)) return "先取得這個來源的基本資訊。";
    if (this.state.owned.has(definition.reward)) return "這項深入調查已經完成。";
    if (!this.state.deepRemaining) return "深入調查的機會已用完。";
    return this.#scopeProblem(id);
  }

  investigateDeep(id) {
    const problem = this.deepProblem(id);
    if (problem) return failure(problem);
    const definition = this.chapter.deep[id];
    const atSource = definition.closeUp ? this.state.closeUp === definition.closeUp : this.canMove && this.atObject(definition.object);
    if (!atSource) return failure("請先回到這項資料的來源。");
    const result = this.#update(id, { awards: [definition.reward] });
    if (result.ok) this.state.deepRemaining -= 1;
    return result;
  }

  offerMother() {
    if (this.state.phase !== Phase.EXPLORATION || !this.canMove || !this.atObject(this.chapter.invitation.at)) return false;
    this.state.invitation = true;
    return true;
  }

  startDialogue() {
    if (!this.state.invitation || !this.offerMother()) return false;
    this.state.phase = Phase.MEMORY_SHIFT;
    return true;
  }

  enterDialogue() {
    if (this.state.phase !== Phase.MEMORY_SHIFT) return false;
    this.state.phase = Phase.DIALOGUE;
    this.state.view = View.DIALOGUE;
    this.state.dialogue = newDialogue();
    return true;
  }

  get conversation() {
    if (!this.state.dialogue) return null;
    return dialogueView(this.chapter.dialogue, this.state.dialogue, this.state.owned);
  }

  speak(kind, id, expectedRound) {
    if (!this.isTalking) return false;
    if (kind === "present") {
      const record = this.chapter.records[id];
      if (!record || record.privateRecord || !["information", "deep"].includes(record.category)) return false;
    }
    const update = converse(this.chapter.dialogue, this.state.dialogue, this.state.owned, kind, id, expectedRound);
    if (!update) return false;
    if (update.reward) this.state.owned.add(update.reward);
    this.state.dialogue = update.state;
    return true;
  }

  advance(expectedRound) {
    if (!this.isTalking) return false;
    const update = nextDialogue(this.chapter.dialogue, this.state.dialogue, expectedRound);
    if (!update) return false;
    if (update.finished) return this.finishDialogue();
    this.state.dialogue = update.state;
    return true;
  }

  investigationTargets() {
    if (!this.isTalking || this.state.dialogue.committed || !this.state.investigationRemaining) return [];
    const owned = this.state.owned;
    const regular = Object.entries(this.chapter.investigationTargets)
      .filter(([, target]) => target.rewards ? !target.rewards.every((id) => owned.has(id))
        : !target.either.some((id) => owned.has(id)))
      .filter(([, target]) => !target.requires || target.requires.every((id) => owned.has(id)))
      .map(([id, target]) => ({ id, ...target }));
    const deep = Object.entries(this.chapter.deep)
      .filter(([, target]) => this.state.deepRemaining && this.#hasRequirements(target) && !owned.has(target.reward))
      .map(([id, target]) => ({ id, ...target, rewards: [target.reward], hint: target.prompt, deep: true }));
    return [...regular, ...deep];
  }

  startInvestigation(id) {
    const target = this.investigationTargets().find((candidate) => candidate.id === id);
    if (!target) return false;
    const state = this.state;
    const draft = state.drafts.get(id) ?? { owned: new Set(), flags: {}, pieces: null };
    state.investigation = { id, target, draft, origin: state.position, done: false };
    state.view = View.RPG;
    return true;
  }

  leaveInvestigation() {
    const state = this.state;
    const investigation = state.investigation;
    if (!investigation || state.view !== View.RPG) return false;
    if (!investigation.done) state.drafts.set(investigation.id, investigation.draft);
    state.position = investigation.origin;
    state.currentZone = zoneAt(this.chapter.room, state.position);
    state.investigation = null;
    state.view = View.DIALOGUE;
    return true;
  }

  finishDialogue() {
    if (!this.isTalking) return false;
    const state = this.state;
    state.resolution = dialogueResult(this.chapter.dialogue, state.dialogue);
    state.phase = Phase.ENDING;
    state.view = View.RPG;
    state.position = [...this.chapter.ending.at];
    state.currentZone = zoneAt(this.chapter.room, state.position);
    return true;
  }

  memoryRecord() {
    const { resolution, deepRemaining, investigationRemaining, crossroadsChoice } = this.state;
    if (!resolution) return null;
    const { id, version, memory, deepLimit, investigationLimit } = this.chapter;
    return {
      chapterId: id, version, ruleset: "exploration-dialogue", memoryId: memory.id, summary: memory.summary,
      deepUsed: deepLimit - deepRemaining, investigationUsed: investigationLimit - investigationRemaining,
      crossroadsChoice, ...resolution,
    };
  }

  finishEnding() {
    if (this.state.phase !== Phase.ENDING) return false;
    this.state.phase = Phase.RESULT;
    return true;
  }
}

export function createLegacyStore(chapter, storage) {
  const key = "the-unspoken-words." + chapter.id + ".legacy";
  let recent = null;
  return {
    load() {
      if (recent) return recent;
      try {
        const saved = JSON.parse(storage().getItem(key));
        if (saved?.chapterId !== chapter.id) return null;
        if (saved.memoryId === chapter.memory.id && typeof saved.summary === "string") recent = saved;
        else if (typeof saved.responseSummary === "string") recent = { summary: saved.responseSummary };
      } catch {
        return null;
      }
      return recent;
    },
    save(record) {
      if (!record) return false;
      recent = record;
      try {
        storage().setItem(key, JSON.stringify(record));
        return true;
      } catch {
        return false;
      }
    },
  };
}
