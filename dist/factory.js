"use strict";

// All scenery and packages use Turturi's Little Factory sprites.
// https://turturi.itch.io/little-factory
const factory = (() => {
  const scene = document.querySelector("#factory");
  const ctx = scene.getContext("2d");
  const belt = document.createElement("canvas");
  belt.setAttribute("aria-hidden", "true");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const art = {};
  const sprites = {
    conveyor: "assets/factory/conveyor.png",
    wall: "assets/factory/wall.png",
    floor: "assets/factory/floor.png",
    supports: "assets/factory/supports.png",
    locker1: "assets/factory/locker1.png",
    locker2: "assets/factory/locker2.png",
    locker3: "assets/factory/locker3.png",
    machine1: "assets/factory/machine1.png",
    machine2_cable: "assets/factory/machine2_cable.png",
    machine3: "assets/factory/machine3.png",
    worker: "assets/factory/worker.png",
    worker3: "assets/factory/worker3.png",
    parcel: "assets/factory/parcel.png",
    angled: "assets/factory/angled.png",
    small: "assets/factory/small.png",
    crate: "assets/factory/crate.png"
  };
  let ready = false, elapsed = 0, frame = 0;
  let sideSpace, topSpace;

  // A vertical 21px conveyor tile contains three 7px treads. Extend each
  // tread across the playable row and let the game move the whole track.
  function drawBelt() {
    const surface = belt.getContext("2d");
    surface.imageSmoothingEnabled = false;
    for (let y = 0; y < belt.height; y += 7) {
      surface.drawImage(art.conveyor, 28, 171, 7, 7, 0, y, belt.width, 7);
    }
  }

  function setRows(columns, rows) {
    belt.width = columns * 7;
    belt.height = rows * 7;
    if (ready) drawBelt();
  }

  function room() {
    const {width, height} = scene;
    for (let x = 0; x < width; x += 16) {
      const col = x / 16;
      const wear = col % 7 === 1 ? 1 : col % 9 === 6 ? 4 : 0;
      ctx.drawImage(art.wall, wear * 16, 0, 16, 32, x, 0, 16, 32);
      for (let y = 32; y < height; y += 16) {
        const variant = (col * 11 + y / 16 * 7 + col * y / 16) % 17;
        const row = variant < 4 ? 4 : variant < 7 ? 2 : 0;
        ctx.drawImage(art.floor, row ? variant % 4 * 16 : 0, row * 16, 16, 16, x, y, 16, 16);
      }
    }
    for (let x = 0; x < width; x += 7) {
      ctx.drawImage(art.supports, 0, 14, 7, 7, x, 28, 7, 7);
    }
  }

  function worker(name, x, y) {
    ctx.drawImage(art[name], (Math.floor(frame / 6) % 2) * 16, 0, 16, 16, x, y, 16, 16);
  }

  // The first column of the sheet is a direction key, followed by six frames.
  function segment(row, x, y) {
    ctx.drawImage(art.conveyor, 21 * (1 + frame % 6), 21 * row, 21, 21, x - 10, y - 10, 21, 21);
  }

  function drawScene() {
    const {width, height} = scene;
    room();
    const travel = Math.floor(frame * 7 / 6);
    if (sideSpace < 45) {
      // On tall phones, run a single line above the controls.
      if (topSpace >= 21) {
        const y = Math.floor(topSpace / 2);
        for (let x = 10; x < width + 10; x += 21) segment(11, x, y);
        for (let x = travel % 56 - 7; x < width + 7; x += 56) {
          ctx.drawImage(art.small, x - 5, y - 9, 10, 12);
        }
      }
      return;
    }

    const left = Math.min(72, sideSpace - 9);
    const right = width - Math.min(66, sideSpace - 9);

    // Incoming line, turning back towards the left edge.
    for (let x = left - 21; x >= -10; x -= 21) {
      segment(11, x, 62);
      segment(9, x, 125);
    }
    segment(2, left, 62);
    segment(8, left, 83);
    segment(8, left, 104);
    segment(0, left, 125);

    // The other line comes in from the right and exits at the bottom.
    for (let x = right + 21; x < width + 11; x += 21) segment(9, x, 80);
    segment(6, right, 80);
    for (let y = 101; y < height + 11; y += 21) segment(8, right, y);

    const loop = left * 2 + 63 + 42;
    for (let i = 0; i < 4; i++) {
      const d = (travel + Math.round(i * loop / 4)) % loop - 21;
      const x = Math.min(d, left, 2 * left + 63 - d);
      const y = 62 + Math.min(63, Math.max(0, d - left));
      if (i % 2) ctx.drawImage(art.small, x - 5, y - 9, 10, 12);
      else ctx.drawImage(art.parcel, x - 6, y - 9, 12, 12);
    }
    const length = width - right + height - 80 + 42;
    for (let i = 0; i < 3; i++) {
      const d = (travel + Math.round(i * length / 3)) % length - 21;
      const x = Math.max(right, width - d);
      const y = 80 + Math.max(0, d - width + right);
      ctx.drawImage(art.small, x - 5, y - 9, 10, 12);
    }

    ctx.drawImage(art.locker1, 5, 11);
    ctx.drawImage(art.locker2, 24, 11);
    if (sideSpace > 64) ctx.drawImage(art.locker3, 43, 11);
    if (left > 48) {
      ctx.drawImage(art.crate, 3, 82);
      ctx.drawImage(art.parcel, 3, 72);
    }
    if (left > 63) ctx.drawImage(art.angled, 10, 85);
    worker("worker", left - 24, 88);
    ctx.drawImage(art.machine3, 4, 141);
    if (sideSpace > 52) ctx.drawImage(art.small, 37, 158);
    if (sideSpace > 88) {
      ctx.drawImage(art.crate, left - 6, 143);
      ctx.drawImage(art.parcel, left - 10, 158);
    }

    if (sideSpace > 62) ctx.drawImage(art.machine1, right - 9, 13);
    ctx.drawImage(art.machine2_cable, width - 35, -34);
    worker("worker3", right + 13, 97);
    ctx.drawImage(art.crate, width - 28, 134);
    ctx.drawImage(art.parcel, width - 28, 117);
    if (sideSpace > 64) ctx.drawImage(art.angled, width - 46, 138);
    ctx.drawImage(art.small, width - 19, 153);
  }

  function resize() {
    const scale = innerHeight / (innerWidth < innerHeight ? 360 : 180);
    const bounds = document.querySelector("main").getBoundingClientRect();
    sideSpace = Math.floor(bounds.left / scale);
    topSpace = Math.floor(bounds.top / scale);
    scene.width = Math.ceil(innerWidth / scale);
    scene.height = Math.ceil(innerHeight / scale);
    ctx.imageSmoothingEnabled = false;
    if (ready) drawScene();
  }

  function advance(dt) {
    if (!ready || reducedMotion.matches || (sideSpace < 45 && topSpace < 21)) return;
    elapsed += dt;
    const next = Math.floor(elapsed / 150);
    if (next === frame) return;
    frame = next;
    drawScene();
  }

  Promise.all(Object.entries(sprites).map(([name, src]) => {
    const img = art[name] = new Image();
    img.src = src;
    return img.decode();
  })).then(() => {
    ready = true;
    drawBelt();
    resize();
    window.addEventListener("resize", resize);
    new ResizeObserver(resize).observe(document.querySelector("main"));
  });

  return {belt, setRows, advance};
})();
