function rect(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function woodTop(ctx, x, y, width, height) {
  rect(ctx, "#38292755", x + 3, y + 6, width, height);
  rect(ctx, "#49302a", x, y, width, height);
  rect(ctx, "#86573b", x + 3, y + 3, width - 6, height - 9);
  rect(ctx, "#a87850", x + 4, y + 4, width - 8, 3);
  rect(ctx, "#704832", x + 3, y + height - 14, width - 6, 4);
  rect(ctx, "#5f3d2f", x + 4, y + height - 8, width - 8, 4);
  rect(ctx, "#986443", x + 8, y + 13, Math.floor(width * 0.45), 2);
  rect(ctx, "#75492e", x + 15, y + 19, Math.floor(width * 0.25), 2);
}

function drawFloor(ctx, id, [x, y, w, h]) {
  rect(ctx, "#332f3b", x - 9, y - 10, w + 18, h + 20);
  rect(ctx, "#50404a", x - 5, y - 8, w + 10, h + 15);
  rect(ctx, "#62483e", x - 3, y - 2, w + 6, h + 5);
  if (id === "C") {
    rect(ctx, "#697e81", x, y, w, h);
    for (let row = 0; row < h / 14; row += 1) {
      for (let column = 0; column < w / 14; column += 1) {
        rect(ctx, (row + column) % 2 ? "#8fa9a5" : "#9bb1ac", x + column * 14, y + row * 14, 13, 13);
      }
    }
    return;
  }

  const colors = id === "B" || id === "F"
    ? ["#9d7053", "#a07454", "#aa7d59", "#a37654"]
    : ["#b78960", "#ac7b53", "#b3845b", "#b98a60"];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let row = 0; row < Math.ceil(h / 14); row += 1) {
    for (let column = 0; column < Math.ceil(w / 57) + 2; column += 1) {
      const left = x + column * 57 - (row % 3) * 19;
      const top = y + row * 14;
      const grain = (row * 15 + column * 11) % 30;
      rect(ctx, colors[(row * 3 + column * 2) % colors.length], left, top, 56, 13);
      rect(ctx, "#e6bf8430", left + 3, top + 2, 49, 1);
      rect(ctx, "#6e4d3e4e", left + 4 + grain, top + 8, 17, 1);
      rect(ctx, "#755140", left, top + 13, 57, 1);
    }
  }
  rect(ctx, "#482e343d", x, y, w, 5);
  rect(ctx, "#49333a24", x, y, 4, h);
  ctx.restore();
}

function drawRug(ctx, x, y, w, h) {
  rect(ctx, "#684b4b", x, y, w, h);
  rect(ctx, "#a27668", x + 3, y + 3, w - 6, h - 6);
  rect(ctx, "#855e5c", x + 7, y + 7, w - 14, h - 14);
  for (let left = x + 11; left < x + w - 10; left += 12) {
    for (let top = y + 10; top < y + h - 9; top += 12) {
      rect(ctx, "#ba8a76", left, top + 2, 7, 2);
      rect(ctx, "#ba8a76", left + 2, top, 2, 6);
    }
  }
}

function drawFurniture(ctx, chapter, zone) {
  const { room, objects } = chapter;
  const size = room.tileSize;
  const box = (name) => room.furniture[name].map((value) => value * size);
  const tile = (name) => objects[name].tile.map((value) => value * size);
  if (zone === "A") {
    const [x, y, w] = room.zones.A.rect.map((value) => value * size);
    const windowX = x + 72;
    rect(ctx, "#3b313c", windowX - 4, y - 8, 69, 18);
    rect(ctx, "#e5a676", windowX, y - 6, 61, 11);
    rect(ctx, "#f9c489", windowX, y - 2, 61, 7);
    rect(ctx, "#76504b", windowX + 29, y - 6, 4, 11);
    rect(ctx, "#e5bb8d", windowX - 4, y + 5, 69, 4);
    polygon(ctx, "#ffd99349", [[windowX, y + 9], [windowX + 61, y + 9], [x + w - 8, y + 113], [x + w - 64, y + 114]]);
    drawRug(ctx, x + 87, y + 113, 85, 41);
    woodTop(ctx, ...box("desk"));
    const [px, py] = tile("OBJ_PHONE");
    rect(ctx, "#242735", px + 8, py + 8, 13, 21);
    rect(ctx, "#82adb3", px + 10, py + 10, 9, 13);
    rect(ctx, "#d3e3d8", px + 12, py + 12, 5, 3);
    rect(ctx, "#7e9ba1", px + 12, py + 25, 5, 2);
    const [dx, dy, dw] = box("desk");
    for (const offset of [30, 73, 115]) {
      rect(ctx, "#6e4938", dx + offset - 16, dy + 34, 31, 10);
      rect(ctx, "#ceab79", dx + offset - 5, dy + 37, 9, 2);
    }
    rect(ctx, "#654939", dx + 50, dy + 22, 24, 6);
    rect(ctx, "#d7a066", dx + 59, dy + 11, 5, 13);
    rect(ctx, "#f3d199", dx + 51, dy + 6, 22, 8);
    rect(ctx, "#547276", dx + dw - 29, dy + 9, 8, 19);
    rect(ctx, "#aa8a58", dx + dw - 19, dy + 11, 7, 17);

    const [bx, by, bw, bh] = box("bed");
    woodTop(ctx, bx, by, bw, bh);
    rect(ctx, "#ad774f", bx + 3, by + 3, bw - 6, 13);
    rect(ctx, "#536a78", bx + 4, by + 13, bw - 8, bh - 21);
    rect(ctx, "#f0ddc0", bx + 10, by + 16, bw - 20, 16);
    rect(ctx, "#839eaa", bx + 6, by + 33, bw - 12, bh - 43);
    rect(ctx, "#bcc6c4", bx + 6, by + 33, bw - 12, 4);
    for (let row = 44; row < bh - 10; row += 10) rect(ctx, "#6c8ca1", bx + 7, by + row, bw - 14, 2);
  } else if (zone === "B") {
    const [x, y] = tile("OBJ_PHOTO");
    rect(ctx, "#221f2b", x + 5, y + 19, 20, 17);
    rect(ctx, "#ba824d", x + 6, y + 20, 18, 14);
    rect(ctx, "#d2af82", x + 8, y + 22, 14, 10);
    rect(ctx, "#79948b", x + 9, y + 23, 12, 8);
    rect(ctx, "#eab483", x + 11, y + 25, 3, 4);
    rect(ctx, "#ecc49a", x + 16, y + 24, 3, 5);
    drawRug(ctx, 9 * size, 9 * size + 6, 60, 16);
  } else if (zone === "C") {
    woodTop(ctx, ...box("medicineCabinet"));
    const [x, y, w] = box("sink");
    rect(ctx, "#527d82", x + 1, y + 3, w - 2, 23);
    rect(ctx, "#dce8df", x + 3, y + 3, w - 6, 18);
    rect(ctx, "#88a9a8", x + 7, y + 8, w - 14, 9);
    rect(ctx, "#51767b", x + 13, y + 4, 3, 7);
  } else if (zone === "D") {
    woodTop(ctx, ...box("diningTable"));
    woodTop(ctx, ...box("diningCabinet"));
    const [x, y] = tile("OBJ_RECEIPT");
    rect(ctx, "#eccfa3", x + 9, y + 9, 15, 20);
    for (const offset of [12, 16, 20]) rect(ctx, "#ad9780", x + 11, y + offset, 10, 1);
    rect(ctx, "#7b5343", x + 40, y + 14, 22, 25);
    rect(ctx, "#d6aa82", x + 43, y + 17, 16, 19);
    rect(ctx, "#ede0c6", x + 46, y + 20, 10, 13);
  } else if (zone === "E") {
    woodTop(ctx, ...box("sideTable"));
    const [x, y] = tile("OBJ_HEADPHONE");
    rect(ctx, "#303343", x + 6, y + 6, 16, 3);
    rect(ctx, "#303343", x + 4, y + 8, 4, 10);
    rect(ctx, "#303343", x + 20, y + 8, 4, 10);
    rect(ctx, "#79899c", x + 4, y + 15, 5, 7);
    rect(ctx, "#79899c", x + 19, y + 15, 5, 7);
    const [sx, sy, sw] = box("sofa");
    rect(ctx, "#4a373c", sx, sy, sw, 28);
    rect(ctx, "#626c68", sx + 2, sy + 2, sw - 4, 21);
    rect(ctx, "#9aa08a", sx + 5, sy + 9, sw - 10, 12);
    rect(ctx, "#b8a287", sx + 16, sy + 11, 13, 8);
    rect(ctx, "#727d72", sx + 43, sy + 9, 2, 12);
  } else if (zone === "F") {
    woodTop(ctx, ...box("entryTable"));
    const [x, y] = tile("OBJ_BAG");
    rect(ctx, "#3e3e37", x + 4, y + 2, 20, 25);
    rect(ctx, "#767859", x + 6, y + 4, 16, 20);
    rect(ctx, "#8f936d", x + 10, y + 1, 8, 4);
    rect(ctx, "#4e5541", x + 7, y + 15, 14, 8);
    rect(ctx, "#c6a566", x + 12, y + 16, 4, 4);
    const [tx, ty] = tile("NODE_TRAY");
    rect(ctx, "#5c403a", tx + 3, ty + 5, 22, 13);
    rect(ctx, "#be956c", tx + 5, ty + 7, 18, 9);
    const [ex, ey] = tile("NODE_DOOR");
    rect(ctx, "#6e4e42", ex + 2, ey - 8, 24, 14);
    rect(ctx, "#c29867", ex + 4, ey - 7, 20, 2);
    rect(ctx, "#d6b17d", ex + 19, ey - 3, 4, 2);
  }
}

export function makeRoomArt(chapter) {
  const { room } = chapter;
  return Object.fromEntries(Object.entries(room.zones).map(([id, zone]) => {
    const [x, y, width, height] = zone.rect.map((value) => value * room.tileSize);
    const canvas = document.createElement("canvas");
    const padding = 10;
    canvas.width = width + padding * 2;
    canvas.height = height + padding * 2;
    const ctx = canvas.getContext("2d");
    ctx.translate(padding - x, padding - y);
    drawFloor(ctx, id, [x, y, width, height]);
    drawFurniture(ctx, chapter, id);
    return [id, { canvas, x: x - padding, y: y - padding }];
  }));
}

function drawPlayer(ctx, x, y, facing, stride, adult = false) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  rect(ctx, "#332c3859", -10, 7, 20, 4);
  if (facing === "left") ctx.scale(-1, 1);

  rect(ctx, "#352b38", -7, -15, 13, 12);
  rect(ctx, "#403141", -5, -17, 9, 3);
  rect(ctx, "#645061", -5, -14, 8, 2);
  if (facing === "down") {
    rect(ctx, "#e1a984", -5, -10, 10, 8);
    rect(ctx, "#472f36", -3, -8, 2, 2);
    rect(ctx, "#472f36", 2, -8, 2, 2);
  } else if (facing !== "up") {
    rect(ctx, "#e1a984", 0, -10, 7, 8);
    rect(ctx, "#472f36", 4, -8, 2, 2);
  } else {
    rect(ctx, "#e1a984", -3, -4, 6, 2);
  }
  rect(ctx, adult ? "#654342" : "#354b67", -7, -2, 14, 8);
  rect(ctx, adult ? "#ad7067" : "#718aa2", -5, -2, 10, 6);
  rect(ctx, adult ? "#d59b84" : "#a1b2bb", -3, -1, 6, 2);
  rect(ctx, "#dfaa87", -8, 2 + stride, 2, 3);
  rect(ctx, "#dfaa87", 6, 2 - stride, 2, 3);
  rect(ctx, "#393748", -5, 5 + stride, 4, 5);
  rect(ctx, "#393748", 1, 5 - stride, 4, 5);
  rect(ctx, "#e8cbb1", -5, 6 + stride, 4, 2);
  rect(ctx, "#262635", -6, 9 + stride, 5, 2);
  rect(ctx, "#262635", 1, 9 - stride, 5, 2);
  ctx.restore();
}

function drawDoor(ctx, size, door, locked, frontier) {
  const [x, y] = door.tile.map((value) => value * size);
  rect(ctx, "#252632", x, y, size, size);
  const horizontal = door.axis === "horizontal";
  if (locked) {
    rect(ctx, "#795440", x + 4, y + 2, size - 8, size - 4);
    rect(ctx, "#a67552", x + 7, y + 4, size - 14, size - 8);
    rect(ctx, "#dcb37b", x + 16, y + 13, 4, 3);
    return;
  }
  const color = frontier ? "#b98956" : "#987757";
  if (horizontal) {
    rect(ctx, color, x, y + 4, size, size - 8);
    rect(ctx, "#e0b276", x + 12, y + 4, 3, size - 8);
  } else {
    rect(ctx, color, x + 4, y, size - 8, size);
    rect(ctx, "#e0b276", x + 4, y + 12, size - 8, 3);
  }
}

function drawOpenObjects(ctx, chapter, discovered, containers, explored, placed) {
  const size = chapter.room.tileSize;
  const [dx, dy] = chapter.room.containers.NODE_DRAWER.tile.map((value) => value * size);
  if (containers?.has("NODE_DRAWER")) {
    rect(ctx, "#6c4a3e", dx - 5, dy + 13, 32, 11);
    rect(ctx, "#a37454", dx - 5, dy + 21, 32, 4);
    rect(ctx, "#e1c5a2", dx + 10, dy + 14, 12, 6);
    rect(ctx, "#9e6259", dx, dy + 12, 10, 8);
  }
  if (containers?.has("NODE_CABINET")) {
    const [mx, my] = chapter.objects.OBJ_MEDKIT.tile.map((value) => value * size);
    rect(ctx, "#573e39", mx + 3, my + 1, 21, 20);
    rect(ctx, "#e4cfac", mx + 5, my + 4, 16, 13);
    rect(ctx, "#bb7164", mx + 11, my + 6, 3, 9);
    rect(ctx, "#bb7164", mx + 8, my + 9, 9, 3);
  }
  if (explored?.has("OBJ_BAG")) {
    const [bx, by] = chapter.objects.OBJ_BAG.tile.map((value) => value * size);
    rect(ctx, "#30382f", bx + 6, by + 6, 15, 9);
    rect(ctx, "#e4d1a5", bx + 9, by + 4, 10, 9);
    rect(ctx, "#b49370", bx + 11, by + 8, 5, 1);
  }
  if (discovered.has("F") && placed === "NODE_TRAY") {
    const [tx, ty] = chapter.objects.NODE_TRAY.tile.map((value) => value * size);
    rect(ctx, "#f2dfb5", tx + 7, ty + 6, 14, 9);
    rect(ctx, "#b49674", tx + 10, ty + 9, 8, 1);
  }
}

export function paintRoom(ctx, art, chapter, view) {
  const { room } = chapter;
  const {
    position, facing, stride = 0, cool = false, tint = 1, discovered, shortcuts,
    reveals, now = 0, markers = [], nearby, companion, carried, placed, containers, explored,
  } = view;
  const size = room.tileSize;
  rect(ctx, "#141c27", 0, 0, room.columns * size, room.rows * size);
  for (const id of discovered) {
    const entry = art[id];
    ctx.save();
    if (reveals?.has(id)) ctx.globalAlpha = Math.min(1, Math.max(0, (now - reveals.get(id)) / 330));
    ctx.drawImage(entry.canvas, entry.x, entry.y);
    ctx.restore();
  }
  for (const [id, door] of Object.entries(room.doors)) {
    if (!door.between.some((zone) => discovered.has(zone))) continue;
    drawDoor(ctx, size, door, door.cost && !shortcuts?.has(id), !door.between.every((zone) => discovered.has(zone)));
  }
  drawOpenObjects(ctx, chapter, discovered, containers, explored, placed);
  if (cool) {
    ctx.save();
    ctx.globalAlpha = tint;
    rect(ctx, "#27386476", 0, 0, room.columns * size, room.rows * size);
    ctx.restore();
  }
  for (const { id, tile, active } of markers) {
    const x = tile[0] * size + 22;
    const y = tile[1] * size + 8;
    const color = id === nearby ? "#fff1cf" : active ? "#ffd99c" : "#adabb0";
    if (id === nearby) rect(ctx, "#fff1cf31", x - 7, y - 7, 15, 15);
    polygon(ctx, "#342d35", [[x, y - 6], [x + 6, y], [x, y + 6], [x - 6, y]]);
    polygon(ctx, color, [[x, y - 4], [x + 4, y], [x, y + 4], [x - 4, y]]);
  }
  const x = (position[0] + .5) * size;
  const y = (position[1] + .5) * size;
  if (companion) drawPlayer(ctx, (companion[0] + .5) * size, (companion[1] + .5) * size, "left", 0, true);
  drawPlayer(ctx, x, y, facing, stride);
  if (carried) {
    rect(ctx, "#ad805e", Math.round(x) + 5, Math.round(y) + 1, 9, 7);
    rect(ctx, "#edc28d", Math.round(x) + 6, Math.round(y), 7, 5);
  }
}
