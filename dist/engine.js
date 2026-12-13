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

    // Read the uninterrupted board letters on both sides of a proposed run.
    // A partially visible word cannot be clipped to make a different word.
    neighbors(x, y, dx, dy, length = 1) {
      let left = "", right = "", value = 0;
      for (const sign of [-1, 1]) {
        for (let d = sign < 0 ? -1 : length; ; d += sign) {
          const c = this.at(x + d * dx, y + d * dy);
          if (!c?.letter) break;
          if (c.y < this.top || c.y > this.bottom) return null;
          if (sign < 0) left = c.letter + left;
          else right += c.letter;
          value += scoreOf(c.letter);
        }
      }
      return {left, right, value};
    }

    // Distinguish an unfinished entry from one with no available slots.
    completion(x, y, dx, dy, word, rack, connected, added, steps = 0) {
      const c = this.at(x, y);
      if (steps && connected && added && !c?.letter && this.lexicon.words.has(word)) return steps;
      if (!c || y < this.top || y > this.bottom || !this.lexicon.prefixes.has(word)) return 0;
      if (c.letter) return this.completion(x+dx, y+dy, dx, dy, word+c.letter, rack, true, added, steps+1);
      if (!connected) {
        // A remaining tile can reach an existing letter ahead or on either side.
        let reachable = false;
        for (let i = 0; i < rack.length; i++) {
          const tx = x + i*dx, ty = y + i*dy;
          if (this.at(tx+dx,ty+dy)?.letter ||
              this.at(tx-dy,ty-dx)?.letter || this.at(tx+dy,ty+dx)?.letter) {
            reachable = true;
            break;
          }
        }
        if (!reachable) return 0;
      }
      const cross = this.neighbors(x, y, dy, dx);
      if (!cross) return 0;
      for (const letter of new Set(rack)) {
        if (cross.value && !this.lexicon.words.has(cross.left + letter + cross.right)) continue;
        const rest = rack.replace(letter, "");
        const found = this.completion(x+dx, y+dy, dx, dy, word+letter, rest,
          connected || cross.value > 0, true, steps+1);
        if (found) return found;
      }
      return 0;
    }

    find(entry) {
      if (!entry) return {slots:[], state:"empty"};
      const candidates = [], partials = [];
      const rack = this.rack.join("");

      for (const down of [false, true]) {
        const dx = +!down, dy = +down;
        for (let y = this.top; y <= this.bottom - (entry.length-1) * dy; y++) {
          for (let x = 0; x < WIDTH - (entry.length-1) * dx; x++) {
            const edges = this.neighbors(x, y, dx, dy, entry.length);
            if (!edges) continue;
            const word = edges.left + entry + edges.right;
            const exact = this.lexicon.words.has(word);
            const prefix = this.lexicon.prefixes.has(word);
            if (!exact && !prefix) continue;
            const startX = x - dx * edges.left.length, startY = y - dy * edges.left.length;
            let sum = 0, multiplier = 1, shared = 0, added = "", remaining = rack;
            const tiles = [], crosses = [];
            for (let i = 0; i < word.length; i++) {
              const c = this.at(startX+i*dx, startY+i*dy);
              const letter = word[i], points = scoreOf(letter);
              if (c.letter) {
                if (c.letter !== letter) break;
                shared++;
                sum += points;
              } else {
                if (!remaining.includes(letter)) break;
                const cross = this.neighbors(c.x, c.y, dy, dx);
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
            const connected = shared > 0 || crosses.length > 0;
            if (exact && connected && added) {
              const slot = {id:slotKey(x,y,down), tiles, down, added, shared, word, entry};
              slot.words = [{word, score:sum*multiplier, x:startX, y:startY, down}, ...crosses];
              slot.score = slot.words.reduce((total, item) => total + item.score, 0);
              candidates.push(slot);
            } else if (prefix) {
              partials.push([startX + dx*word.length, startY + dy*word.length,
                dx, dy, word, remaining, connected, !!added]);
            }
          }
        }
      }
      if (candidates.length) {
        // Prefer the exact entry when both it and a longer word fit.
        candidates.sort((a,b) => Number(b.word === entry) - Number(a.word === entry) ||
          b.shared-a.shared || b.score-a.score);
        // A single tile can complete two words, or match at multiple offsets.
        // Offer each distinct set of new tiles just once.
        const seen = new Set();
        const slots = candidates.filter(slot => {
          const key = slot.tiles.filter(c => !c.letter).map(c => c.x + "," + c.y).join("/") + slot.added;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        return {slots, state:"ready"};
      }
      if (partials.some(args => this.completion(...args))) return {slots:[], state:"prefix"};
      const known = this.lexicon.words.has(entry) || this.lexicon.prefixes.has(entry);
      return {slots:[], state:known ? "blocked" : "invalid"};
    }

    play(slot) {
      // Recheck at commit time in case the selected row has scrolled out.
      if (!slot) return false;
      const result = this.find(slot.entry);
      const current = result.slots.find(s => s.id === slot.id && s.word === slot.word && s.added === slot.added);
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
