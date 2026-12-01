export const Discovery = Object.freeze({ DISCOVERED: "discovered", FRONTIER: "frontier", UNDISCOVERED: "undiscovered" });

export function sameTile(first, second) {
  return first[0] === second[0] && first[1] === second[1];
}

function doorAt(room, position) {
  return Object.entries(room.doors).find(([, door]) => sameTile(door.tile, position));
}

export function isWalkable(room, x, y, shortcuts) {
  const entry = doorAt(room, [x, y]);
  if (entry) return !entry[1].shortcut || Boolean(shortcuts?.has(entry[0]));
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
  return Object.keys(objects).find((id) => sameTile(objects[id].at, position));
}

export function zoneAt(room, [x, y]) {
  const entry = doorAt(room, [x, y]);
  if (entry) return entry[1].owner;
  return Object.keys(room.zones).find((id) => {
    const [left, top, width, height] = room.zones[id].rect;
    return x >= left && x < left + width && y >= top && y < top + height;
  });
}

function openDoors(room, shortcuts) {
  return Object.entries(room.doors)
    .filter(([id, door]) => !door.shortcut || shortcuts?.has(id))
    .map(([, door]) => door);
}

export function discoveryOf(room, state, zone) {
  if (state.discoveredRooms.has(zone)) return Discovery.DISCOVERED;
  return openDoors(room, state.openShortcuts).some(({ between }) => (
    between.includes(zone) && between.some((id) => state.discoveredRooms.has(id))
  )) ? Discovery.FRONTIER : Discovery.UNDISCOVERED;
}

export function zoneName(room, id) {
  return id + " " + room.zones[id].label;
}
