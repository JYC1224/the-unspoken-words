import {
  canAffordExploration, discoveryOf, doorBetween, sameTile, stepInRoom, zoneAt, zoneDistances,
} from "./room.js";
import { inspectSituation, performAction, startSituation } from "./situation.js";

export const Phase = Object.freeze({
  TITLE: "TITLE",
  INTRO: "INTRO",
  EXPLORATION: "EXPLORATION",
  CROSSROADS: "CROSSROADS",
  MEMORY_SHIFT: "MEMORY_SHIFT",
  SCENARIO: "SCENARIO",
  ENDING: "ENDING",
  RESULT: "RESULT",
});

export class Game {
  constructor(chapter) {
    this.chapter = chapter;
    this.reset();
  }

  reset() {
    const position = [...this.chapter.room.start];
    const currentZone = zoneAt(this.chapter.room, position);
    this.state = {
      phase: Phase.TITLE,
      position,
      currentZone,
      discoveredRooms: new Set([currentZone]),
      openContainers: new Set(),
      openShortcuts: new Set(),
      movementRemaining: this.chapter.movesPerTurn,
      movementLog: [],
      ap: this.chapter.initialAP,
      spentAP: 0,
      movementAP: 0,
      memoryCount: 0,
      exploredObjects: new Set(),
      inventory: new Set(),
      paidExploreCount: 0,
      crossroadsTriggered: false,
      crossroadsChoice: null,
      memoryShiftTriggered: false,
      shiftReason: null,
      pending: null,
      situation: null,
      resolution: null,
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
    this.#checkShift();
    return true;
  }

  reachableZones() {
    const state = this.state;
    return [...zoneDistances(this.chapter.room, state.currentZone, state.openShortcuts)]
      .filter(([, distance]) => distance <= state.movementRemaining)
      .map(([id]) => id);
  }

  discoveryOf(id) {
    return discoveryOf(this.chapter.room, this.state, id);
  }

  isRevealed(id) {
    const object = this.chapter.objects[id];
    return Boolean(object && this.state.discoveredRooms.has(zoneAt(this.chapter.room, object.at))
      && (!object.container || this.state.openContainers.has(object.container)));
  }

  openContainer(id) {
    const state = this.state;
    const container = this.chapter.room.containers[id];
    if (state.phase !== Phase.EXPLORATION || state.pending || !container || !sameTile(container.at, state.position)) return false;
    state.openContainers.add(id);
    return true;
  }

  shortcutProblem(id) {
    const state = this.state;
    const door = this.chapter.room.doors[id];
    const at = door?.at?.[state.currentZone];
    if (!door?.cost || !at || !sameTile(at, state.position)) return "location";
    if (state.openShortcuts.has(id)) return "opened";
    if (state.phase !== Phase.EXPLORATION || state.pending) return "phase";
    if (state.ap < door.cost) return "ap";
    return null;
  }

  openShortcut(id) {
    if (this.shortcutProblem(id)) return false;
    this.state.openShortcuts.add(id);
    this.#spendAP(this.chapter.room.doors[id].cost);
    this.state.movementRemaining = this.chapter.movesPerTurn;
    this.#checkShift();
    return true;
  }

  move(direction) {
    const state = this.state;
    if (state.phase !== Phase.EXPLORATION || state.pending) return "unavailable";
    const [dx, dy] = direction;
    if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) return "direction";
    const room = this.chapter.room;
    const target = stepInRoom(room, state.position, direction, state.openShortcuts);
    if (target === state.position) {
      const next = [target[0] + dx, target[1] + dy];
      const closedDoor = Object.entries(room.doors).some(([id, door]) => (
        door.cost && !state.openShortcuts.has(id) && sameTile(door.tile, next)
      ));
      return closedDoor ? "shortcut" : "wall";
    }
    const zone = zoneAt(room, target);
    const from = state.currentZone;
    if (zone !== from) {
      const entry = doorBetween(room, from, zone);
      if (!entry || (entry[1].cost && !state.openShortcuts.has(entry[0]))) return "adjacency";
      if (!state.movementRemaining) return "movement";
      state.currentZone = zone;
      state.movementRemaining -= 1;
      state.discoveredRooms.add(zone);
      state.movementLog.push({
        from, to: zone,
        shortcut: entry[1].cost ? entry[0] : null,
      });
    }
    state.position = target;
    if (from !== zone) this.#checkShift();
    return null;
  }

  #spendAP(amount) {
    this.state.ap -= amount;
    this.state.spentAP += amount;
  }

  canReplanMovement() {
    const state = this.state;
    return state.phase === Phase.EXPLORATION && !state.pending && !state.movementRemaining && state.ap > 0;
  }

  replanMovement() {
    if (!this.canReplanMovement()) return false;
    this.#spendAP(1);
    this.state.movementAP += 1;
    this.state.movementRemaining = this.chapter.movesPerTurn;
    this.#checkShift();
    return true;
  }

  explorationProblem(id) {
    const state = this.state;
    const object = this.chapter.objects[id];
    if (state.phase !== Phase.EXPLORATION || state.pending || !object?.cost) return "unavailable";
    if (state.exploredObjects.has(id)) return "explored";
    if (!sameTile(object.at, state.position)) return "location";
    if (!this.isRevealed(id)) return "hidden";
    if (state.ap < object.cost) return "ap";
    return null;
  }

  explore(id) {
    if (this.explorationProblem(id)) return false;
    const state = this.state;
    const object = this.chapter.objects[id];
    this.#spendAP(object.cost);
    state.exploredObjects.add(id);
    for (const reward of object.rewards) state.inventory.add(reward);
    state.memoryCount += object.memory ?? 0;
    state.paidExploreCount += 1;
    state.movementRemaining = this.chapter.movesPerTurn;
    state.pending = { type: "exploration" };
    return true;
  }

  finishExploration() {
    const state = this.state;
    if (state.phase !== Phase.EXPLORATION || state.pending?.type !== "exploration") return;
    state.pending = null;
    if (!state.crossroadsTriggered && state.paidExploreCount >= this.chapter.crossroads.afterExplorations) {
      state.crossroadsTriggered = true;
      state.phase = Phase.CROSSROADS;
      return;
    }
    this.#checkShift();
  }

  canChooseCrossroads(id) {
    const state = this.state;
    const choice = this.chapter.crossroads.choices[id];
    return choice && state.phase === Phase.CROSSROADS && !state.crossroadsChoice && state.ap >= choice.cost;
  }

  chooseCrossroads(id) {
    if (!this.canChooseCrossroads(id)) return false;
    const choice = this.chapter.crossroads.choices[id];
    this.state.crossroadsChoice = id;
    this.#spendAP(choice.cost);
    for (const reward of choice.rewards ?? []) this.state.inventory.add(reward);
    return true;
  }

  finishCrossroads() {
    const state = this.state;
    if (state.phase !== Phase.CROSSROADS || !state.crossroadsChoice) return;
    state.phase = Phase.EXPLORATION;
    this.#checkShift();
  }

  #checkShift() {
    const state = this.state;
    if (state.phase !== Phase.EXPLORATION || state.pending || state.memoryShiftTriggered) return;

    let reason;
    if (state.ap === 0) reason = "ap";
    else if (state.memoryCount >= this.chapter.memoryTarget) reason = "memory";
    else if (!canAffordExploration(this.chapter, state)) reason = "unaffordable";
    if (!reason) return;
    if (!state.crossroadsTriggered) {
      state.crossroadsTriggered = true;
      state.phase = Phase.CROSSROADS;
      return;
    }

    state.shiftReason = reason;
    state.phase = Phase.MEMORY_SHIFT;
    state.memoryShiftTriggered = true;
    state.ap = 0;
    state.movementRemaining = this.chapter.movesPerTurn;
  }

  enterScenario() {
    if (this.state.phase !== Phase.MEMORY_SHIFT) return false;
    this.state.phase = Phase.SCENARIO;
    this.state.movementRemaining = 0;
    this.state.situation = startSituation(this.chapter.situation);
    return true;
  }

  get situationView() {
    const state = this.state;
    return state.situation ? inspectSituation(this.chapter.situation, state.situation, state.inventory) : null;
  }

  takeAction(id, aid, expectedRound) {
    const state = this.state;
    if (state.phase !== Phase.SCENARIO) return { ok: false, reason: "今晚的情境行動已經結束。" };
    const result = performAction(this.chapter.situation, state.situation, state.inventory, id, aid, expectedRound);
    if (result.ok) {
      state.situation = result.situation;
      state.inventory = result.inventory;
    }
    return result;
  }

  finishStrategy() {
    const state = this.state;
    if (state.phase !== Phase.SCENARIO) return false;
    state.resolution = this.situationView.result;
    state.phase = Phase.ENDING;
    state.position = [...this.chapter.ending.at];
    state.currentZone = zoneAt(this.chapter.room, state.position);
    return true;
  }

  memoryRecord() {
    const { resolution, situation } = this.state;
    if (!resolution) return null;
    return {
      chapterId: this.chapter.id,
      version: this.chapter.version,
      memoryId: this.chapter.memory.id,
      ...resolution,
      usedCombo: resolution.combo?.id ?? null,
      roundsUsed: situation.history.length,
      summary: resolution.reflection,
      history: situation.history,
    };
  }

  finishEnding() {
    if (this.state.phase === Phase.ENDING) this.state.phase = Phase.RESULT;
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
