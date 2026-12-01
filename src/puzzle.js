export function initialPieces(definition) {
  return Object.fromEntries(Object.entries(definition.pieces).map(([id, { start, angle }]) => [
    id, { x: start[0], y: start[1], angle, snapped: false },
  ]));
}

export function fitPiece(definition, id, x, y, angle) {
  const { width, height, origin, pieces, tolerance } = definition;
  const target = pieces[id].center.map((value, index) => value + origin[index]);
  const snapped = angle === 0 && Math.hypot(x - target[0], y - target[1]) <= tolerance;
  return snapped ? { x: target[0], y: target[1], angle, snapped } : {
    x: Math.min(width - 68, Math.max(68, x)),
    y: Math.min(height - 67, Math.max(67, y)),
    angle, snapped,
  };
}

export function assembled(definition, positions, owned) {
  return Object.keys(definition.pieces).every((id) => owned.has(id) && positions[id].snapped);
}
