export const Discovery = Object.freeze({ DISCOVERED: "discovered", FRONTIER: "frontier", UNDISCOVERED: "undiscovered" });

export function sameTile(first, second) {
  return first[0] === second[0] && first[1] === second[1];
}

function doorAt(room, position) {
  return Object.entries(room.doors).find(([, door]) => sameTile(door.tile, position));
}

export function isWalkable(room, x, y, shortcuts) {
  const entry = doorAt(room, [x, y]);
  if (entry) return !entry[1].cost || Boolean(shortcuts?.has(entry[0]));
  if (!zoneAt(room, [x, y])) return false;
  return !Object.values(room.furniture).some(
    ([left, top, width, height]) => x >= left && x < left + width && y >= top && y < top + height,
  );
}

export function stepInRoom(room, position, [dx, dy], shortcuts) {
  const x = position[0] + dx;
  const y = position[1] + dy;
  return isWalkable(room, x, y, shortcuts) ? [x, y] : position;
}

export function objectAt(objects, position) {
  return Object.keys(objects).find((id) => !objects[id].container && sameTile(objects[id].at, position));
}

export function zoneAt(room, [x, y]) {
  const entry = doorAt(room, [x, y]);
  if (entry) return entry[1].owner;
  return Object.keys(room.zones).find((id) => {
    const [left, top, width, height] = room.zones[id].rect;
    return x >= left && x < left + width && y >= top && y < top + height;
  });
}

export function zoneDistances(room, start, shortcuts) {
  const doors = openDoors(room, shortcuts);
  const distances = new Map([[start, 0]]);
  for (const [id, distance] of distances) {
    for (const { between: [a, b] } of doors) {
      const next = a === id ? b : b === id ? a : null;
      if (next && !distances.has(next)) distances.set(next, distance + 1);
    }
  }
  return distances;
}

function openDoors(room, shortcuts) {
  return Object.entries(room.doors)
    .filter(([id, door]) => !door.cost || shortcuts?.has(id))
    .map(([, door]) => door);
}

export function doorBetween(room, from, to) {
  return Object.entries(room.doors).find(([, { between }]) => between.includes(from) && between.includes(to));
}

export function discoveryOf(room, state, zone) {
  if (state.discoveredRooms.has(zone)) return Discovery.DISCOVERED;
  return openDoors(room, state.openShortcuts).some(({ between }) => (
    between.includes(zone) && between.some((id) => state.discoveredRooms.has(id))
  )) ? Discovery.FRONTIER : Discovery.UNDISCOVERED;
}

export function canAffordExploration(chapter, state) {
  const room = chapter.room;
  const objects = Object.entries(chapter.objects)
    .filter(([id, object]) => object.cost && !state.exploredObjects.has(id))
    .map(([, object]) => ({ ...object, zone: zoneAt(room, object.at) }));
  const queue = [{ zone: state.currentZone, moves: state.movementRemaining, ap: state.ap, open: state.openShortcuts }];
  const visited = new Set();
  for (const current of queue) {
    const { zone, moves, ap, open } = current;
    const key = [zone, moves, ap, ...[...open].sort()].join(":");
    if (visited.has(key)) continue;
    visited.add(key);
    if (objects.some((object) => object.zone === zone && object.cost <= ap)) return true;
    if (ap <= 0) continue;

    if (moves > 0) {
      for (const { between } of openDoors(room, open)) {
        if (between.includes(zone)) queue.push({ zone: between.find((id) => id !== zone), moves: moves - 1, ap, open });
      }
    } else {
      queue.push({ zone, moves: chapter.movesPerTurn, ap: ap - 1, open });
    }

    for (const [id, door] of Object.entries(room.doors)) {
      if (door.cost && door.cost <= ap && !open.has(id) && door.between.includes(zone)) {
        queue.push({ zone, moves: chapter.movesPerTurn, ap: ap - door.cost, open: new Set([...open, id]) });
      }
    }
  }
  return false;
}

export function zoneName(room, id) {
  return id + " " + room.zones[id].label;
}
