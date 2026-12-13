"use strict";
(() => {
  const {Dictionary, Game, WIDTH, TIMER_MS, SPEED_GAIN, scoreOf, tileIndices} = WordGame;
  const $ = selector => document.querySelector(selector);
  const main = $("main");
  const word = $("#word");
  const stage = $(".stage");
  const cycle = $("#cycle");
  const shuffle = $("#shuffle");
  const touchLayout = matchMedia("(pointer: coarse), (max-width: 650px)");
  const track = $("#track");
  const rack = $("#rack");
  const dialog = $("dialog");
  const BONUS = {"2L":"double","3L":"triple","2W":"word-bonus"};
  const lexicon = new Dictionary(wordList);
  const icons = {
    pause: [12,12,"M1 0h4v12H1zM8 0h4v12H8z"],
    help: [12,14,"M2 0h8v2h2v5h-2v1H8v2H4V7h2V6h2V3H4v2H0V2h2zM4 11h4v3H4z"],
    sound: [18,16,"M0 5h3V4h2V2h2V0h2v16H7v-2H5v-2H3v-1H0zM11 5h2v6h-2zM14 2h2v2h-2zm2 2h2v8h-2zm-2 8h2v2h-2z"],
    muted: [19,16,"M0 5h3V4h2V2h2V0h2v16H7v-2H5v-2H3v-1H0zM11 4h2v2h-2zm6 0h2v2h-2zm-4 2h4v4h-4zm-2 4h2v2h-2zm6 0h2v2h-2z"],
    dismiss: [22,21,"M0 0h22v14H0zM2 2v10h18V2zM4 4h2v2H4zm4 0h2v2H8zm4 0h2v2h-2zm4 0h2v2h-2zM6 8h10v2H6zM6 15h3v2h4v-2h3v2h-2v2h-2v2h-2v-2H8v-2H6z"],
    keyboard: [22,14,"M0 0h22v14H0zM2 2v10h18V2zM4 4h2v2H4zm4 0h2v2H8zm4 0h2v2h-2zm4 0h2v2h-2zM4 8h2v2H4zm4 0h6v2H8zm8 0h2v2h-2z"],
    enter: [16,14,"M13 0h3v10H6v2h2v2H4v-2H2v-2H0V7h2V5h2V3h4v2H6v2h7z"],
    shuffle: [22,20,"M0 3h6v2h2v3H5V6H0z M0 14h5v-2h2v-2h2V8h2V6h2V3h4V0h2v2h2v2h1v1h-1v2h-2v2h-2V6h-2v2h-2v2h-2v2H9v2H7v3H0z M12 12h3v2h2v-3h2v2h2v2h1v1h-1v2h-2v2h-2v-3h-4v-2h-1z"],
    previous: [8,12,"M5 0h3v3H6v2H4v2h2v2h2v3H5v-2H3V8H1V7H0V5h1V4h2V2h2z"],
    next: [8,12,"M0 0h3v2h2v2h2v1h1v2H7v1H5v2H3v2H0V9h2V7h2V5H2V3H0z"],
    erase: [18,14,"M4 0h14v14H4v-2H2v-2H0V4h2V2h2zM5 2v2H4v1H2v4h2v1h1v2h11V2zM7 4h2v2H7zm4 0h2v2h-2zM9 6h2v2H9zm-2 2h2v2H7zm4 0h2v2h-2z"],
    close: [12,12,"M0 0h3v2h2v2h2V2h2V0h3v3h-2v2H8v2h2v2h2v3H9v-2H7V8H5v2H3v2H0V9h2V7h2V5H2V3H0z"],
    fall: [7,12,"M0 0h2v1h1v1h1V1h1V0h2v3H5v1H4v1H3V4H2V3H0zM0 7h2v1h1v1h1V8h1V7h2v3H5v1H4v1H3v-1H2v-1H0z"]
  };

  function sprite(rows) {
    const palette = {o:"#fa8c3f",d:"#bc572e",y:"#ffce47",w:"#fff5a2",l:"#ffe77c",b:"#884543",p:"#b892ff",v:"#8356c5",a:"#e2cdff"};
    let paths = "";
    rows.forEach((line,y) => [...line].forEach((c,x) => {
      if (palette[c]) paths += '<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+palette[c]+'"/>';
    }));
    return '<svg viewBox="0 0 '+rows[0].length+' '+rows.length+'" shape-rendering="crispEdges" aria-hidden="true">'+paths+'</svg>';
  }

  function icon(target, name) {
    if (name === "star") {
      target.innerHTML = sprite([
        ".......w.......","......lwy......","......lwy......",".....lwwyy.....",".....lwyyy.....",
        "lllllwwyyyyyyyy","olwwwwyyyyyyyyo",".olyyyyyyyyyoo.","..olyyyyyyyoo..","...lyyyyyyyo...",
        "...lyyyyyyyo...","..lyyyyoyyyyo..","..lyyoo.ooyyo..","..loo.....ooo..","..o.........o.."
      ]);
    } else if (name === "hourglass") {
      target.innerHTML = sprite([
        "wwwwwwwwwww","yoooooooooy",".a.......p.",".ayyyyyyyp.","..ayyyyyp..",
        "...ayyyp...","....aya....","...a.y.p...","..a..y..p..",".a..yyy..p.",
        ".ayyyyyyyp.","wwwwwwwwwww","yoooooooooy"
      ]);
    } else if (name === "trophy") {
      target.innerHTML = sprite([
        "...wwwwwwwww...","...lyyyyyyyo...","wwwwlwyyyyyoyyy","l..ylwyyyyyo..o","l..ylwyyyyyo..o",
        ".y.ylwyyyyoo.o.",".y..lyyyyo...o.","..ooooyyooooo..",".....oyyo......","......yo.......",
        "......yo.......","....lyyyyyo....","...bbbbbbbbb...","...vllyyylov...","..vvvvvvvvvvv.."
      ]);
    } else {
      const [w,h,d] = icons[name];
      target.innerHTML = '<svg viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+d+'"/></svg>';
    }
  }
  document.querySelectorAll("[data-icon]").forEach(el => icon(el,el.dataset.icon));
  for (let i = 0; i < 47; i++) {
    const mote = document.createElement("i");
    mote.className = i < 13 ? "spark" : (i % 6 ? "" : "glint");
    mote.style.left = (i%2 ? 72 : 1) + (i*7.33)%27 + "%";
    mote.style.top = ((i < 13 ? 82 : 0) + (i*17.83)%(i < 13 ? 18 : 42)) + "%";
    mote.style.animationDelay = -i*1.31+"s";
    $("#stars").append(mote);
  }

  const get = key => { try { return localStorage.getItem("wordgame." + key); } catch { return null; } };
  const save = (key,value) => { try { localStorage.setItem("wordgame." + key, value); } catch { /* Storage can be disabled. */ } };
  let best = Number(get("best")) || 0;
  let sound = get("sound") !== "off";
  let baseSeconds = [7,13,22].includes(Number(get("speed"))) ? Number(get("speed")) : 13;
  let audio;
  function playSound(notes, volume = .032) {
    if (!sound || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") audio.resume();
      notes.forEach((hz, i) => {
        const wave = audio.createOscillator();
        const gain = audio.createGain();
        const start = audio.currentTime + i * .074;
        wave.type = "triangle";
        wave.frequency.value = hz;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(volume, start+.007);
        gain.gain.exponentialRampToValueAtTime(.0001, start+.15);
        wave.connect(gain).connect(audio.destination);
        wave.start(start);
        wave.stop(start+.16);
      });
    } catch { /* Sounds are optional. */ }
  }
  function updateSound() {
    const button = $("#sound");
    icon(button, sound ? "sound" : "muted");
    button.title = sound ? "Mute sound" : "Enable sound";
    button.setAttribute("aria-label",button.title);
  }
  $("#sound").onclick = () => {
    sound = !sound;
    save("sound",sound ? "on" : "off");
    updateSound();
    playSound([660,880]);
  };
  updateSound();

  let game, last;
  let result = {slots:[],state:"empty"};
  let index = 0;
  let manualSelection = false;
  const active = () => result.slots[index];
  const outlines = document.createElement("div");
  const breakdown = $("#breakdown");
  const timer = $("#timer");
  const timerFill = $("#timer-fill");
  const speedNotice = $("#speed-notice");
  timer.setAttribute("aria-valuemax", TIMER_MS / 1000);
  speedNotice.textContent = "Scroll speed +" + SPEED_GAIN * 100 + "%";
  let highlightMs = 0;
  let noticeMs = 0;
  let displayedSeconds;
  const cells = new Map();
  const highlighted = new Map();

  function tile(letter, type = "") {
    const el = document.createElement(type === "rack" ? "button" : "div");
    el.className = "tile " + type;
    el.dataset.letter = letter;
    el.setAttribute("aria-label",letter + ", " + scoreOf(letter) + " points");
    el.innerHTML = '<span class="letter">'+letter+'</span><small>'+scoreOf(letter)+'</small>';
    return el;
  }

  function drawRack() {
    rack.replaceChildren(...game.rack.map(letter => tile(letter,"rack")));
  }

  function markRack() {
    const used = tileIndices(game.rack,active()?.added || "") || [];
    [...rack.children].forEach((button,i) => button.classList.toggle("used",used.includes(i)));
  }

  function drawCell(c, el) {
    el.className = "cell";
    el.replaceChildren();
    delete el.dataset.slot;
    if (c.letter) el.append(tile(c.letter));
    else if (c.bonus) {
      el.classList.add("bonus",BONUS[c.bonus]);
      const label = document.createElement("span");
      label.textContent = c.bonus;
      el.append(label);
    }
  }

  function drawBoard() {
    cells.clear();
    highlighted.clear();
    const fragment = document.createDocumentFragment();
    for (const row of game.rows) {
      for (const c of row.cells) {
        const el = document.createElement("div");
        drawCell(c, el);
        el.addEventListener("click", () => onCell(c));
        fragment.append(el);
        cells.set(c, el);
      }
    }
    track.replaceChildren(fragment);
  }

  function onCell(c) {
    if (c.y < game.top || c.y > game.bottom) return;
    const hits = highlighted.get(c);
    if (hits && !c.letter) {
      const current = hits.indexOf(index);
      choose(hits[(current + 1) % hits.length]);
    } else if (c.letter) append(c.letter);
  }

  function scoreDescription(slot) {
    return slot.words.map(item =>
      item.word + (item.down ? " down, " : " across, ") + item.score + " points"
    ).join(". ") + ". Total " + slot.score + " points.";
  }

  function drawTally(container, slot) {
    container.replaceChildren();
    container.setAttribute("aria-label",scoreDescription(slot));
    for (const item of slot.words) {
      const entry = document.createElement("span");
      const direction = document.createElement("i");
      direction.className = item.down ? "down" : "across";
      direction.setAttribute("aria-hidden","true");
      entry.append(direction, item.word + " +" + item.score);
      container.append(entry);
    }
    if (slot.words.length > 1) {
      const total = document.createElement("strong");
      total.textContent = "Total " + slot.score;
      container.append(total);
    }
  }

  // Draw in track coordinates so a crossing stays aligned even as a row exits.
  function drawOutlines(slot, placed = false) {
    outlines.replaceChildren();
    outlines.className = placed ? "outlines placed" : "outlines";
    const incomplete = !slot.words;
    const start = slot.tiles[0];
    const length = slot.boardWord?.length ?? slot.tiles.length + Number(incomplete);
    if (incomplete) {
      const hint = game.at(start.x + (slot.down ? 0 : slot.tiles.length), start.y + (slot.down ? slot.tiles.length : 0));
      cells.get(hint).classList.add("continuation");
    }
    function outline(x, y, down, size, type) {
      const line = document.createElement("div");
      line.className = type;
      line.style.left = 100 * x / WIDTH + "%";
      line.style.top = 100 * (y - game.rows[0].y) / game.rows.length + "%";
      line.style.width = 100 * (down ? 1 : size) / WIDTH + "%";
      line.style.height = 100 * (down ? size : 1) / game.rows.length + "%";
      outlines.append(line);
    }
    outline(start.x, start.y, slot.down, length, incomplete ? "selection unfinished" : "selection");
    if (slot.words?.length > 1) {
      for (const cross of slot.words.slice(1)) {
        outline(cross.x, cross.y, cross.down, cross.word.length, "crossing");
      }
      drawTally(breakdown, slot);
      // Pin the score to the edge farther from the word being played.
      const middle = start.y + game.rowNumber + game.offset + (slot.down ? length / 2 : .5);
      breakdown.classList.toggle("at-top", middle > game.height / 2);
      breakdown.hidden = false;
    }
    track.append(outlines);
  }

  function clearOutlines() {
    outlines.remove();
    breakdown.hidden = true;
  }

  function drawSlots() {
    clearOutlines();
    track.querySelector(".continuation")?.classList.remove("continuation");
    for (const c of highlighted.keys()) {
      const el = cells.get(c);
      if (el) drawCell(c,el);
    }
    highlighted.clear();
    const current = active();
    if (!current) {
      if (highlightMs > 0) drawOutlines(game.lastPlay, true);
      return;
    }
    const incomplete = result.state !== "ready";
    result.slots.forEach((slot,i) => {
      for (const c of slot.tiles) {
        if (!highlighted.has(c)) highlighted.set(c,[]);
        highlighted.get(c).push(i);
      }
    });
    for (const [c,hits] of highlighted) {
      const el = cells.get(c);
      el.dataset.slot = "";
      const selected = hits.includes(index);
      if (c.letter) continue;
      const letters = hits.map(i => word.value[result.slots[i].tiles.indexOf(c)]);
      if (selected) {
        el.append(tile(letters[hits.indexOf(index)], "preview" + (incomplete ? " unfinished" : "")));
      } else {
        const ghost = document.createElement("span");
        const multiple = new Set(letters).size > 1;
        ghost.className = "ghost" + (multiple ? " multi" : "");
        ghost.textContent = multiple ? "·" : letters[0];
        el.append(ghost);
      }
    }
    drawOutlines(current);
  }

  function fitEntry() {
    word.style.fontSize = "";
    if (word.value && word.scrollWidth > word.clientWidth) {
      const scale = (word.clientWidth-4) / word.scrollWidth;
      word.style.fontSize = Math.max(16,parseFloat(getComputedStyle(word).fontSize)*scale)+"px";
    }
  }

  function updateEntry() {
    const {state,slots} = result;
    const ready = state === "ready";
    const boardWord = active()?.boardWord;
    const prefix = boardWord ? (boardWord.length <= 6 ? "Type " + boardWord : "Type full word") : "Partial word";
    const text = {empty:"",invalid:"Not in list",blocked:"No slots",prefix};
    $("#status").textContent = ready ? "+"+active().score : text[state];
    $("#status").dataset.kind = state;
    cycle.hidden = !touchLayout.matches && slots.length <= 1;
    $("#next").disabled = $("#previous").disabled = slots.length <= 1;
    $("#position").textContent = slots.length
      ? (touchLayout.matches ? "Slot " : "") + (index+1) + "/" + slots.length
      : (word.value ? "0 slots" : "Switch slot");
    $("#clear").disabled = !word.value;
    $("#place").setAttribute("aria-disabled",String(!ready));
    $("#erase").hidden = !word.value;
    fitEntry();
    if (active()) {
      const {tiles,down} = active();
      $("#announce").textContent = "Slot "+(index+1)+" of "+slots.length+", "+(down ? "down" : "across")+
        ", row "+(tiles[0].y-game.top+1)+", column "+(tiles[0].x+1)+
        (ready ? ". " + scoreDescription(active()) : "");
    }
    markRack();
    drawSlots();
  }

  function refresh(preserve = false) {
    const start = (preserve || manualSelection) && active()?.id;
    result = word.value ? game.find(word.value) : {slots:[],state:"empty"};
    const next = result.slots.findIndex(s => s.id === start);
    if (next < 0) manualSelection = false;
    index = Math.max(0,next);
    updateEntry();
  }

  function choose(i) {
    if (!result.slots.length) return;
    manualSelection = true;
    index = (i + result.slots.length) % result.slots.length;
    updateEntry();
    playSound([586],.024);
  }

  function setWord(value) {
    if (value) highlightMs = 0;
    word.value = value.toUpperCase().replace(/[^A-Z]/g, "").slice(0,word.maxLength);
    refresh();
  }

  function append(letter) {
    setWord(word.value + letter);
    playSound([356 + word.value.length * 32], .02);
  }

  function updateScore() {
    $("#score").textContent = game.score;
    if (game.score > best) {
      best = game.score;
      save("best",best);
    }
    $("#best").textContent = best;
    $(".stats").classList.toggle("large", best >= 1000);
  }

  function drawTimer() {
    const remaining = game.msUntilSpeedUp;
    timerFill.style.transform = "scaleX(" + remaining / TIMER_MS + ")";
    const seconds = Math.ceil(remaining / 1000);
    if (displayedSeconds === seconds) return;
    displayedSeconds = seconds;
    timer.dataset.phase = !seconds ? "idle" : seconds <= 5 ? "low" : seconds <= 10 ? "half" : "full";
    timer.setAttribute("aria-valuenow", seconds);
    timer.setAttribute("aria-valuetext", seconds
      ? seconds + (seconds === 1 ? " second left" : " seconds left")
      : "Timer starts after the first word");
    if (seconds === 5) $("#announce").textContent = "The board will speed up in five seconds.";
  }

  function resetTimerDisplay() {
    noticeMs = 0;
    speedNotice.hidden = true;
    drawTimer();
  }

  function updateTimer(dt, spedUp) {
    if (game.msUntilSpeedUp) drawTimer();
    if (spedUp) {
      noticeMs = 1500;
      speedNotice.hidden = false;
      $("#announce").textContent = "Scroll speed increased to " +
        game.secondsPerRow(baseSeconds).toFixed(2) + " seconds per row.";
      playSound([330,440]);
    } else if (noticeMs > 0) {
      noticeMs -= dt;
      if (noticeMs <= 0) speedNotice.hidden = true;
    }
  }

  function place() {
    const slot = active();
    if (result.state !== "ready" || !game.play(slot)) {
      const field = $(".field");
      field.classList.remove("shake");
      void field.offsetWidth;
      field.classList.add("shake");
      playSound([195,146]);
      return;
    }
    resetTimerDisplay();
    highlightMs = slot.words.length > 1 ? 3000 : 0;
    const center = slot.tiles[Math.floor((slot.tiles.length-1)/2)];
    const effect = $("#effect");
    effect.classList.remove("show");
    effect.textContent = "+" + slot.score;
    effect.style.left = (2.45 + (center.x+.5)*95.1/WIDTH)+"%";
    effect.style.top = (2.45 + (center.y+game.rowNumber+game.offset+.2)*95.1/WIDTH)+"cqw";
    void effect.offsetWidth;
    effect.classList.add("show");
    drawRack();
    setWord("");
    for (const c of slot.tiles) cells.get(c).firstElementChild.classList.add("landed");
    updateScore();
    $("#announce").textContent = scoreDescription(slot);
    playSound([523,659,784,1047],.05);
  }

  function reset() {
    const tall = matchMedia("(max-aspect-ratio: 3/5) and (min-height: 640px)").matches;
    game = new Game(lexicon, tall ? 13 : 10);
    highlightMs = 0;
    resetTimerDisplay();
    $("#effect").classList.remove("show");
    word.maxLength = Math.max(game.height, WIDTH);
    main.style.setProperty("--rows",game.height);
    main.classList.toggle("tall",tall);
    drawBoard();
    drawRack();
    updateScore();
    setWord("");
    moveBoard();
  }

  function moveBoard() {
    track.style.transform = "translate3d(0,"+(game.offset-1)*100/game.rows.length+"%,0)";
  }

  function tick(now) {
    const dt = last ? Math.min(now-last,250) : 0;
    last = now;
    if (!dialog.open && !document.hidden && dt > 0) {
      const {moved,changed,spedUp} = game.advance(dt, baseSeconds);
      if (highlightMs > 0) {
        highlightMs -= dt;
        if (highlightMs <= 0) clearOutlines();
      }
      updateTimer(dt, spedUp);
      if (moved) {
        drawBoard();
        if (highlightMs > 0) drawOutlines(game.lastPlay, true);
      }
      if (changed && word.value) refresh(true);
      moveBoard();
    }
    requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", () => last = null);
  // Keep the game state and the input node intact across rotations.
  function arrangeControls() {
    const touch = touchLayout.matches;
    main.classList.toggle("touch",touch);
    word.placeholder = touch ? "Tap tiles or type..." : "Type a word...";
    if (touch) {
      $(".touch-actions").prepend(shuffle);
      $("#clear").before(cycle);
    } else {
      $(".tray").append(shuffle);
      $("#erase").before(cycle);
    }
    updateEntry();
  }

  // The keyboard can shrink and pan the visible area independently of CSS vh.
  // Let the browser handle pinch zoom without moving the board underneath it.
  function sizeStage() {
    const view = window.visualViewport;
    if (view && Math.abs(view.scale - 1) > .02) return;
    const height = Math.round(view?.height ?? window.innerHeight);
    const keyboard = touchLayout.matches && (window.innerHeight - height > 90 ||
      (document.activeElement === word && height < 510 && height <= window.screen.height * .75));
    stage.classList.toggle("typing",keyboard);
    stage.style.height = height + "px";
    stage.style.top = (view?.offsetTop ?? 0) + "px";
  }

  reset();
  arrangeControls();
  sizeStage();
  touchLayout.addEventListener("change",arrangeControls);
  window.addEventListener("resize",sizeStage);
  window.visualViewport?.addEventListener("resize",sizeStage);
  window.visualViewport?.addEventListener("scroll",sizeStage);
  word.addEventListener("focus",sizeStage);
  word.addEventListener("blur",sizeStage);
  new ResizeObserver(fitEntry).observe(word);
  requestAnimationFrame(tick);

  word.addEventListener("input", () => {
    const cursor = word.selectionStart;
    const before = word.value.slice(0,cursor).replace(/[^A-Za-z]/g,"");
    setWord(word.value);
    word.setSelectionRange(before.length,before.length);
    playSound([356 + word.value.length * 32], .02);
  });
  rack.addEventListener("click", event => {
    const button = event.target.closest(".tile");
    if (button) append(button.dataset.letter);
  });
  $("#place").onclick = place;
  $("#previous").onclick = () => choose(index-1);
  $("#next").onclick = () => choose(index+1);
  $("#clear").onclick = () => setWord("");
  $("#dismiss").onclick = () => word.blur();

  // Keep focus in the word field through edits, slot changes and placement.
  main.addEventListener("mousedown", event => {
    if (document.activeElement === word && event.target.closest(".touch-actions, #erase, #board, #rack, #place")) {
      event.preventDefault();
    }
  });

  let swipe;
  const board = $("#board");
  board.addEventListener("pointerdown", e => {
    swipe = null;
    if (e.pointerType === "mouse" || !e.isPrimary || result.slots.length < 2) return;
    swipe = {x:e.clientX, y:e.clientY, id:e.pointerId};
  });
  board.addEventListener("pointercancel", () => swipe = null);
  board.addEventListener("pointerup", e => {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.abs(dx) > Math.max(30, Math.abs(dy)*1.5)) {
      swipe.consumed = true;
      choose(index + (dx < 0 ? 1 : -1));
    }
  });
  board.addEventListener("click", e => {
    if (swipe?.consumed) e.stopPropagation();
    swipe = null;
  },true);
  $("#erase").onclick = () => setWord(word.value.slice(0,-1));
  $("#shuffle").onclick = () => {
    game.shuffle();
    drawRack();
    markRack();
    playSound([392,466,523]);
  };

  function updateSpeedControls() {
    dialog.querySelectorAll("[data-speed]").forEach(button =>
      button.setAttribute("aria-pressed",String(+button.dataset.speed === baseSeconds)));
    $("#pace").textContent = game.secondsPerRow(baseSeconds).toFixed(2) + " seconds per row";
  }

  function show(panel) {
    for (const id of ["instructions","pause-menu","confirm"]) $("#"+id).hidden = panel !== id;
    $("#dialog-title").textContent = {instructions:"How to play", "pause-menu":"Paused", confirm:"New game?"}[panel];
    $("#pause-count").textContent = game.count;
    $("#pause-score").textContent = game.score;
    $("#pause-best").textContent = best;
    $("#last-play").hidden = !game.lastPlay;
    if (game.lastPlay) drawTally($("#last-play .tally"), game.lastPlay);
    updateSpeedControls();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector(panel === "pause-menu" ? "#resume" : ".close").focus({preventScroll:true});
  }
  function close() {
    dialog.close();
    last = null;
  }
  $("#help").onclick = () => show("instructions");
  $("#pause").onclick = $("#cancel").onclick = () => show("pause-menu");
  $("#done").onclick = $("#resume").onclick = $(".close").onclick = close;
  $("#exchange").onclick = () => {
    game.redraw();
    drawRack();
    setWord("");
    playSound([392,523,659]);
    close();
  };
  $("#restart").onclick = () => show("confirm");
  $("#reset").onclick = () => {
    reset();
    close();
  };
  dialog.querySelectorAll("[data-speed]").forEach(button => button.onclick = () => {
    baseSeconds = +button.dataset.speed;
    save("speed",baseSeconds);
    updateSpeedControls();
  });
  dialog.addEventListener("click", e => {
    if (e.target === dialog) close();
  });
  main.addEventListener("click", e => {
    if (e.detail && e.target.closest("button")) e.target.closest("button").blur();
  });
  document.addEventListener("keydown", e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key;
    const focusedButton = e.target.closest("button:focus-visible");
    if (dialog.open) {
      if (key === " " && e.target === $("#resume")) {
        e.preventDefault();
        if (!e.repeat) close();
      }
      return;
    }
    if (key === "Escape") {
      if (word.value) setWord("");
      else show("pause-menu");
    } else if (key === " " && (!focusedButton || focusedButton === $("#pause"))) {
      if (!e.repeat) show("pause-menu");
    } else if (key === "Enter" && (word.value || !focusedButton)) {
      if (!e.repeat) place();
    } else if (key === "Tab" && result.slots.length > 1) {
      choose(index+(e.shiftKey ? -1 : 1));
    } else if (key.startsWith("Arrow") && result.slots.length > 1) {
      choose(index+((key === "ArrowLeft" || key === "ArrowUp") ? -1 : 1));
    } else if (e.target !== word && key === "Backspace") {
      setWord(word.value.slice(0,-1));
    } else if (e.target !== word && /^[a-zA-Z]$/.test(key)) {
      append(key.toUpperCase());
    } else return;
    e.preventDefault();
  });
})();
