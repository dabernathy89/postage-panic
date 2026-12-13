"use strict";

const WordGame = (() => {
  const WIDTH = 11;
  const SPEED_GAIN = 0.0075;
  const TIMER_MS = 20000;
  const POINTS = [1,3,3,2,1,4,2,4,1,8,5,1,3,1,1,3,10,1,1,1,1,4,4,8,4,10];
  const BANK = "RASDETIG".split("");
  const VOWELS = "AAEEEEEIIOOU";
  const CONSONANTS = "BBCCDDDDFFGGGHHJKLLLLMMNNNNNNPPRRRRRRSSSSSSTTTTTTVVWWXYYZ";
  const SEEDS = ["ART","SEA","NET","OAR","BEE","ICE","SKY","RED","HAT","OWL","AIR","SUN","MAP","DAY","INK","TEA","CAR","DOG","KEY","FOX","GEM","LOG","RAY","TIP","FIN","ELM","DOT","HEN"];
  const scoreOf = letter => POINTS[letter.charCodeAt(0) - 65];
  const pick = (items, random) => items[Math.floor(random() * items.length)];
  const slotKey = (x, y, down) => x + ":" + y + ":" + Number(down);

  class Dictionary {
    constructor(list) {
      this.words = new Set(list.split(" "));
      this.prefixes = new Set();
      for (const word of this.words) {
        for (let i = 1; i < word.length; i++) this.prefixes.add(word.slice(0, i));
      }
    }
  }

  function makeRow(y) {
    return {y, cells: Array.from({length: WIDTH}, (_, x) => ({x, y, letter: "", bonus: ""}))};
  }

  function tileIndices(rack, letters) {
    const remaining = rack.slice();
    const indices = [];
    for (const letter of letters) {
      const i = remaining.indexOf(letter);
      if (i < 0) return null;
      remaining[i] = "";
      indices.push(i);
    }
    return indices;
  }

  class Game {
    constructor(lexicon, height = 10, random = Math.random) {
      this.lexicon = lexicon;
      this.height = height;
      this.random = random;
      this.score = 0;
      this.count = 0;
      this.lastPlay = null;
      this.speedUps = 0;
      this.msUntilSpeedUp = 0;
      this.rack = BANK.slice();
      this.offset = 0;
      this.rows = Array.from({length: height + 1}, (_, i) => makeRow(i - 1));
      this.rowNumber = 0;
      this.seed();
    }

    seed() {
      for (const [x, y, word, down] of [[7,1,"E"],[2,2,"CAT"],[8,4,"OAK",true],[1,5,"R"],[5,7,"S"],[3,10,"INK"],[8,11,"A"]]) {
        for (let i = 0; i < word.length; i++) {
          const tile = this.at(x + (down ? 0 : i), y + (down ? i : 0));
          if (tile) tile.letter = word[i];
        }
      }
      for (const [x, y, bonus] of [[1,1,"2L"],[9,1,"2W"],[6,3,"3L"],[3,5,"2W"],[1,8,"3L"],[7,8,"2L"],[9,10,"2W"],[2,11,"2L"]]) {
        const tile = this.at(x, y);
        if (tile && !tile.letter) tile.bonus = bonus;
      }
    }

    at(x, y) {
      return this.rows[y + 1 + this.rowNumber]?.cells[x];
    }

    // World coordinates stay fixed as rows travel across the viewport.
    get top() { return -this.rowNumber - Number(this.offset >= 0.82); }
    get bottom() { return this.height - 1 - this.rowNumber - Number(this.offset > 0.18); }

    // Only timer expirations increase the scroll speed.
    secondsPerRow(baseSeconds) {
      return baseSeconds / (1 + this.speedUps * SPEED_GAIN);
    }

    advance(ms, baseSeconds) {
      const previousSpeedUps = this.speedUps;
      let rows = 0;
      // The first word starts the timer. Split elapsed time at each expiration
      // so the new speed applies only to the time after the bar emptied.
      if (this.msUntilSpeedUp > 0) {
        while (ms >= this.msUntilSpeedUp) {
          rows += this.msUntilSpeedUp / 1000 / this.secondsPerRow(baseSeconds);
          ms -= this.msUntilSpeedUp;
          this.speedUps++;
          this.msUntilSpeedUp = TIMER_MS;
        }
        this.msUntilSpeedUp -= ms;
      }
      rows += ms / 1000 / this.secondsPerRow(baseSeconds);
      return {...this.scroll(rows), spedUp: this.speedUps > previousSpeedUps};
    }

    scroll(rows) {
      const top = this.top, bottom = this.bottom;
      this.offset += rows;
      let moved = false;
      while (this.offset >= 1) {
        this.offset -= 1;
        this.rowNumber++;
        this.rows.pop();
        this.rows.unshift(makeRow(-this.rowNumber - 1));
        this.populate();
        moved = true;
      }
      return {moved, changed: moved || top !== this.top || bottom !== this.bottom};
    }

    populate() {
      const {cells, y} = this.rows[0];
      const n = this.rowNumber;
      if (n % 2 === 1) {
        const word = n % 4 === 1 ? pick(SEEDS, this.random) : pick("ADEILNORST", this.random);
        const starts = [];
        for (let i = 1; i <= WIDTH - word.length - 1; i++) {
          if ([...word].some((_, j) => this.at(i + j, y + 1)?.letter)) continue;
          // Favor columns away from the last seed.
          starts.push(i);
          if (![...word].some((_, j) => this.at(i + j, y + 2)?.letter)) starts.push(i, i, i);
        }
        if (starts.length) {
          const start = pick(starts, this.random);
          [...word].forEach((letter, i) => cells[start + i].letter = letter);
        }
      }
      if (n % 3 !== 1) {
        const open = cells.filter(c => !c.letter && !this.at(c.x, y + 1)?.bonus && !this.at(c.x, y + 2)?.bonus);
        if (open.length) pick(open, this.random).bonus = pick(["2L","2W","3L","2L","2W"], this.random);
      }
    }

    refill() {
      let vowels = this.rack.filter(c => VOWELS.includes(c)).length;
      while (this.rack.length < BANK.length) {
        const missing = BANK.length - this.rack.length;
        const vowel = vowels + missing <= 3 || (vowels < 4 && this.random() < 0.4) || (this.rack.includes("Q") && !this.rack.includes("U"));
        let pool = vowel ? VOWELS : CONSONANTS;
        if (this.rack.includes("Q") && !this.rack.includes("U")) pool = "U";
        const options = [...pool].filter(c => this.rack.filter(l => l === c).length < 2);
        this.rack.push(pick(options.length ? options : pool, this.random));
        if (vowel) vowels++;
      }
    }

    redraw() {
      this.rack = [];
      this.refill();
    }

    shuffle() {
      const before = this.rack.join("");
      for (let i = this.rack.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.rack[i], this.rack[j]] = [this.rack[j], this.rack[i]];
      }
      if (before === this.rack.join("")) this.rack.push(this.rack.shift());
    }

    // A new tile can form a second word at right angles to the main word.
    cross(tile, dx, dy) {
      let left = "", right = "", value = 0;
      for (const sign of [-1, 1]) {
        for (let d = 1; ; d++) {
          const c = this.at(tile.x + d * dy * sign, tile.y + d * dx * sign);
          if (!c?.letter) break;
          if (c.y < this.top || c.y > this.bottom) return null;
          if (sign < 0) left = c.letter + left;
          else right += c.letter;
          value += scoreOf(c.letter);
        }
      }
      return {left, right, value};
    }

    // Find a real completion for an unfinished entry. This checks the rack,
    // board boundaries, and perpendicular words before showing a preview.
    completion(x, y, dx, dy, word, rack, connected, added, steps = 0) {
      const c = this.at(x, y);
      if (steps && connected && added && !c?.letter && this.lexicon.words.has(word)) return steps;
      if (!c || y < this.top || y > this.bottom || !this.lexicon.prefixes.has(word)) return 0;
      if (c.letter) return this.completion(x+dx, y+dy, dx, dy, word+c.letter, rack, true, added, steps+1);
      if (!connected) {
        // A letter in this line must be reachable with the remaining bank.
        let reachable = false;
        for (let i = 1; i <= rack.length; i++) {
          if (this.at(x + i*dx, y + i*dy)?.letter) { reachable = true; break; }
        }
        if (!reachable) return 0;
      }
      const cross = this.cross(c, dx, dy);
      if (!cross) return 0;
      for (const letter of new Set(rack)) {
        if (cross.value && !this.lexicon.words.has(cross.left + letter + cross.right)) continue;
        const rest = rack.replace(letter, "");
        const found = this.completion(x+dx, y+dy, dx, dy, word+letter, rest, connected, true, steps+1);
        if (found) return found;
      }
      return 0;
    }

    find(word) {
      const exact = this.lexicon.words.has(word);
      const prefix = this.lexicon.prefixes.has(word);
      const slots = [], partials = [];
      if (!exact && !prefix) return {slots, state: "invalid"};
      const rack = this.rack.join("");

      for (const down of [false, true]) {
        const dx = +!down, dy = +down;
        for (let y = this.top; y <= this.bottom - (word.length-1) * dy; y++) {
          for (let x = 0; x < WIDTH - (word.length-1) * dx; x++) {
            if (this.at(x-dx, y-dy)?.letter) continue;
            let sum = 0, multiplier = 1, shared = 0, added = "", remaining = rack;
            const tiles = [], crosses = [];
            for (let i = 0; i < word.length; i++) {
              const c = this.at(x+i*dx, y+i*dy);
              const letter = word[i], points = scoreOf(letter);
              if (c.letter) {
                if (c.letter !== letter) break;
                shared++;
                sum += points;
              } else {
                if (!remaining.includes(letter)) break;
                const cross = this.cross(c, dx, dy);
                if (!cross || (cross.value && !this.lexicon.words.has(cross.left + letter + cross.right))) break;
                const value = points * (c.bonus === "2L" ? 2 : c.bonus === "3L" ? 3 : 1);
                const times = c.bonus === "2W" ? 2 : 1;
                if (cross.value) {
                  crosses.push({
                    word: cross.left + letter + cross.right,
                    score: (cross.value + value) * times,
                    down: !down,
                    x: c.x - dy * cross.left.length,
                    y: c.y - dx * cross.left.length
                  });
                }
                sum += value;
                multiplier *= times;
                remaining = remaining.replace(letter, "");
                added += letter;
              }
              tiles.push(c);
            }
            if (tiles.length !== word.length) continue;
            const nx = x + dx*word.length, ny = y + dy*word.length;
            const slot = {id:slotKey(x,y,down), tiles, down, added, shared, word};
            const connected = shared > 0;
            if (exact && connected && added && !this.at(nx,ny)?.letter) {
              slot.words = [{word, score:sum*multiplier, x, y, down}, ...crosses];
              slot.score = slot.words.reduce((total, item) => total + item.score, 0);
              slots.push(slot);
            } else if (prefix) partials.push({slot,nx,ny,dx,dy,remaining,connected});
          }
        }
      }
      if (slots.length) {
        slots.sort((a,b) => b.shared-a.shared || b.score-a.score);
        return {slots, state:"ready"};
      }
      // An entry like B before OWL still needs the full word. Show that
      // completion only if the board already supplies the entire suffix.
      for (const {slot,nx,ny,dx,dy} of partials) {
        if (!slot.added) continue;
        let suffix = "";
        for (let x = nx, y = ny; this.at(x,y)?.letter; x += dx, y += dy) {
          if (y > this.bottom) { suffix = ""; break; }
          suffix += this.at(x,y).letter;
        }
        if (suffix && this.lexicon.words.has(word + suffix)) slot.boardWord = word + suffix;
      }
      // Prefer visible completions and connected previews over distant slots.
      partials.sort((a,b) => Number(!!b.slot.boardWord) - Number(!!a.slot.boardWord) ||
        b.slot.shared - a.slot.shared);
      for (const {slot,nx,ny,dx,dy,remaining,connected} of partials) {
        if (!connected && !slot.boardWord && slots.length >= 4) break;
        if (slot.boardWord || this.completion(nx,ny,dx,dy,word,remaining,connected,!!slot.added)) slots.push(slot);
        if (slots.length === 12) break;
      }
      return {slots, state:slots.length ? "prefix" : "blocked"};
    }

    play(slot) {
      // Recheck at commit time in case the selected row has scrolled out.
      if (!slot) return false;
      const result = this.find(slot.word);
      const current = result.slots.find(s => s.id === slot.id);
      if (result.state !== "ready" || !current) return false;
      const used = tileIndices(this.rack, current.added);
      this.rack = this.rack.filter((_, i) => !used.includes(i));
      for (const [i, tile] of current.tiles.entries()) {
        tile.letter = current.word[i];
        tile.bonus = "";
      }
      this.score += current.score;
      this.count++;
      this.lastPlay = current;
      this.msUntilSpeedUp = TIMER_MS;
      this.refill();
      return true;
    }
  }

  return {Game, Dictionary, WIDTH, TIMER_MS, SPEED_GAIN, scoreOf, tileIndices};
})();
if (typeof module === "object") module.exports = WordGame;
