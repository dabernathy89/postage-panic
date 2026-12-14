const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {Game, Dictionary, tileIndices, WIDTH} = require("../dist/engine.js");

const source = fs.readFileSync(path.join(__dirname, "../dist/assets/words.js"), "utf8");
const lexicon = new Dictionary(source.split('"')[1]);

function emptyBoard(words) {
  const game = new Game(words ? new Dictionary(words) : lexicon);
  for (const row of game.rows) {
    for (const c of row.cells) { c.letter = ""; c.bonus = ""; }
  }
  return game;
}

function fixedBoard() {
  const game = emptyBoard();
  game.rack = [..."RASDETIG"];
  for (const [x, y, word, down] of [[7,1,"E"],[2,2,"CAT"],[8,4,"OAK",true],[1,5,"R"],[5,7,"S"]]) {
    [...word].forEach((letter, i) => {
      game.at(x + (down ? 0 : i), y + (down ? i : 0)).letter = letter;
    });
  }
  for (const [x, y, bonus] of [[1,1,"2L"],[9,1,"2W"],[6,3,"3L"],[3,5,"2W"],[1,8,"3L"],[7,8,"2L"]]) {
    game.at(x, y).bonus = bonus;
  }
  return game;
}

function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

test("random openings vary and always contain an immediately playable word", () => {
  for (const height of [10, 13]) {
    const boards = new Set(), banks = new Set(), bonusLayouts = new Set();
    for (let seed = 1; seed <= 100; seed++) {
      const game = new Game(lexicon, height, seededRandom(seed));
      const cells = game.rows.flatMap(row => row.cells);
      boards.add(cells.map(c => c.letter || ".").join(""));
      banks.add(game.rack.join(""));
      bonusLayouts.add(cells.map(c => c.bonus || ".").join(","));
      assert.equal(game.rack.length, 8);
      assert.ok(game.rack.filter(c => "AEIOU".includes(c)).length >= 3);
      assert.ok(cells.every(c => !c.letter || !c.bonus));
      assert.equal(cells.filter(c => c.bonus).length, height === 10 ? 6 : 8);

      let playable = false;
      for (const row of game.rows) for (const cell of row.cells) {
        if (!cell.letter) continue;
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          if (game.at(cell.x-dx, cell.y-dy)?.letter) continue;
          let base = "", x = cell.x, y = cell.y;
          while (game.at(x, y)?.letter) {
            base += game.at(x, y).letter;
            x += dx;
            y += dy;
          }
          if (base.length !== 3) continue;
          for (const letter of new Set(game.rack)) {
            for (const word of [letter + base, base + letter]) {
              if (lexicon.words.has(word) && game.find(word).slots.some(slot => slot.shared > 0)) playable = true;
            }
          }
        }
      }
      assert.ok(playable, "height " + height + ", seed " + seed);
    }
    assert.ok(boards.size > 95);
    assert.ok(banks.size > 95);
    assert.ok(bonusLayouts.size > 95);
  }
});

test("opening words have distinct slots with new tiles connected to the board", () => {
  const game = fixedBoard();
  for (const word of ["STAR","RATE","AT","DOG","CAT","CATS","EAT","ART","SAD","TEST"]) {
    const {slots,state} = game.find(word);
    assert.equal(state, "ready", word);
    assert.equal(new Set(slots.map(s => s.id)).size, slots.length);
    for (const slot of slots) {
      assert.ok(slot.added.length >= 1);
      assert.ok(slot.shared > 0 || slot.words.length > 1);
      assert.equal(slot.word,word);
      assert.equal(slot.added.length + slot.shared,slot.word.length);
      assert.equal(slot.tiles.length,slot.word.length);
      assert.ok(tileIndices(game.rack,slot.added));
    }
  }
  const {slots} = game.find("RATE");
  assert.ok(slots.some(s => s.down) && slots.some(s => !s.down));
  assert.equal(game.find("ZZZZ").state, "invalid");
  assert.equal(game.find("HELLO").state, "blocked");
});

test("SEND down can start on the S that extends NOW across to SNOW", () => {
  const game = emptyBoard();
  game.rack = [..."UYNSRDEE"];
  [..."NOW"].forEach((letter,i) => game.at(6+i,4).letter = letter);
  game.score = 336;
  game.msUntilSpeedUp = 6500;
  assert.deepEqual(game.find("S").slots,[]);
  const single = game.find("SNOW").slots.find(s => s.id === "5:4:0");
  assert.equal(single.word,"SNOW");
  assert.equal(single.score,7);
  const slot = game.find("SEND").slots.find(s => s.id === "5:4:1");
  assert.ok(slot);
  assert.equal(slot.shared,0);
  assert.equal(slot.added,"SEND");
  assert.deepEqual(slot.words,[
    {word:"SEND",score:5,x:5,y:4,down:true},
    {word:"SNOW",score:7,x:5,y:4,down:false}
  ]);
  assert.equal(slot.score,12);
  assert.ok(game.play(slot));
  assert.equal(game.score,348);
  assert.equal(game.rack.slice(0,4).join(""),"UYRE");
  assert.equal(game.count,1);
  assert.equal(game.msUntilSpeedUp,20000);
  assert.equal(game.secondsPerRow(13),13);
});

test("a crossing can connect the last tile, but every crossing must be valid", () => {
  const game = emptyBoard("SEND DOG");
  game.rack = [..."SEND"];
  game.at(4,5).letter = "O";
  game.at(4,6).letter = "G";
  assert.equal(game.find("SE").state,"prefix");
  const slot = game.find("SEND").slots.find(s => s.id === "1:4:0");
  assert.deepEqual(slot.words.map(w => w.word),["SEND","DOG"]);
  assert.equal(slot.score,10);
  game.at(3,3).letter = "X"; // XN would be an invalid second crossing.
  assert.equal(game.find("SEND").slots.some(s => s.id === slot.id),false);
  assert.equal(game.play(slot),false);
  assert.equal(game.score,0);
  assert.equal(game.rack.join(""),"SEND");
});

test("words built entirely from bank tiles still need a board connection", () => {
  const game = emptyBoard("SEND");
  game.rack = [..."SEND"];
  assert.equal(game.find("SEND").state,"blocked");
  game.at(5,5).letter = "H";
  assert.equal(game.find("SEND").state,"blocked");
});

test("unfinished entries have no highlighted slots and cannot be placed", () => {
  const game = emptyBoard("STAR");
  game.at(4,4).letter = "A";
  game.rack = [..."STR"];
  for (const word of ["S","ST","STA"]) {
    const {state,slots} = game.find(word);
    assert.equal(state,"prefix");
    assert.deepEqual(slots,[]);
    assert.equal(game.play(slots[0]),false);
  }
  game.rack = [..."ST"];
  assert.equal(game.find("ST").state,"blocked");
  assert.equal(game.count,0);
});

test("BOWL requires all four letters but consumes only B before OWL", () => {
  const game = emptyBoard("BO BOW BOWL");
  game.rack = [..."OFZYBINT"];
  [..."OWL"].forEach((letter,i) => game.at(4+i,5).letter = letter);
  for (const entry of ["B","BO","BOW"]) {
    const result = game.find(entry);
    assert.ok(result.slots.every(s => s.word === entry));
    assert.ok(!result.slots.some(s => s.id === "3:5:0"));
  }
  const slot = game.find("BOWL").slots.find(s => s.id === "3:5:0");
  assert.equal(slot.score,9);
  assert.equal(slot.tiles.length,4);
  assert.equal(slot.added, "B");
  assert.ok(game.play(slot));
  assert.equal(game.score,9);
  assert.equal(game.msUntilSpeedUp, 20000);
  assert.equal(game.lastPlay.word,"BOWL");
  assert.equal(game.count,1);
  assert.equal(game.rack.slice(0,7).join(""),"OFZYINT");
  assert.equal(game.play(slot),false);
});

test("extensions at either end require the entire word", () => {
  const game = emptyBoard("SCAT CATS");
  game.rack = ["S"];
  [..."CAT"].forEach((letter,i) => game.at(5,2+i).letter = letter);
  assert.deepEqual(game.find("S"),{slots:[],state:"prefix"});
  assert.equal(game.find("SCAT").slots[0].id,"5:1:1");
  const cats = game.find("CATS").slots[0];
  assert.equal(cats.id,"5:2:1");
  assert.equal(cats.down,true);
  assert.ok(game.play(cats));
  assert.equal(game.at(5,5).letter,"S");
  assert.equal(game.score,6);
});

test("a tile between board letters that makes two words appears once and scores both", () => {
  const game = emptyBoard("CAT BAT");
  game.rack = ["A"];
  game.at(4,5).letter="C";
  game.at(6,5).letter="T";
  game.at(5,4).letter="B";
  game.at(5,6).letter="T";
  game.at(5,5).bonus="2W";
  assert.deepEqual(game.find("A").slots,[]);
  assert.equal(game.find("BAT").slots[0].score,20);
  const {slots} = game.find("CAT");
  assert.equal(slots.length,1);
  assert.deepEqual(slots[0].words.map(w=>w.word),["CAT","BAT"]);
  assert.equal(slots[0].score,20);
  assert.ok(game.play(slots[0]));
  assert.equal(game.score,20);
  assert.equal(game.count,1);
});

test("extensions cannot ignore an invalid crossing or a scrolling boundary", () => {
  const game = emptyBoard("BOWL");
  game.rack = ["B"];
  [..."OWL"].forEach((letter,i) => game.at(5,7+i).letter = letter);
  game.at(4,6).letter = "C";
  assert.equal(game.find("BOWL").slots.length,0);
  game.at(4,6).letter = "";
  const slot = game.find("BOWL").slots[0];
  assert.equal(slot.word,"BOWL");
  game.scroll(.3);
  assert.equal(game.find("BOWL").slots.length,0);
  assert.equal(game.play(slot),false);
  assert.equal(game.score,0);
});

test("placements consume only new letters, refill the bank, and cannot be replayed", () => {
  const game = fixedBoard();
  const slot = game.find("CATS").slots.find(s=>s.added==="S");
  const before = game.rack.filter(ch => ch !== "S");
  assert.ok(game.play(slot));
  assert.equal(game.score,6);
  assert.equal(game.count,1);
  assert.equal(game.rack.length,8);
  assert.deepEqual(game.rack.slice(0,7),before);
  assert.equal(game.at(5,2).letter,"S");
  assert.equal(game.play(slot),false);
  assert.equal(game.score,6);
  assert.equal(game.secondsPerRow(13),13);
});

test("the full run is required, and cross words are checked and scored", () => {
  const game = emptyBoard("AT CAT CATS");
  game.at(3,4).letter = "C";
  game.at(4,3).letter = "B";
  game.rack = [..."ATS"];
  assert.equal(game.find("CAT").slots.some(s=>s.id==="3:4:0"),false);
  game.at(4,3).letter = "D";
  game.lexicon.words.add("DA");
  // AT is a word, but this placement would silently prepend C.
  assert.ok(!game.find("AT").slots.some(s => s.id === "4:4:0"));
  game.at(4,4).bonus = "2W";
  game.at(5,4).bonus = "3L";
  const slot = game.find("CAT").slots.find(s=>s.id==="3:4:0");
  assert.equal(slot.score,(3+1+3)*2 + (2+1)*2);
  assert.deepEqual(slot.words, [
    {word:"CAT", score:14, down:false, x:3, y:4},
    {word:"DA", score:6, down:true, x:4, y:3}
  ]);
  assert.ok(game.play(slot));
  assert.equal(game.secondsPerRow(13),13);
  assert.equal(game.at(4,4).bonus,"");
  assert.equal(game.at(5,4).bonus,"");
  assert.equal(game.find("AT").slots.some(s=>s.id==="4:4:0"),false);
  game.rack = ["S"];
  assert.equal(game.find("CATS").slots.find(s=>s.id==="3:4:0").score,6);
});

test("duplicates need enough bank tiles, and disconnected plays are rejected", () => {
  const game = emptyBoard("TREE");
  game.at(3,4).letter = "R";
  game.rack = [..."TRE"];
  assert.equal(game.find("TREE").state,"blocked");
  game.rack.push("E");
  const {slots} = game.find("TREE");
  assert.equal(slots.length,2);
  assert.ok(slots.every(s => s.shared===1));
  assert.deepEqual(tileIndices(game.rack,"TEE"),[0,2,3]);
  assert.equal(tileIndices(game.rack,"EEE"),null);
});

test("each timer expiration adds the same fraction of the selected base speed", () => {
  const game = fixedBoard();
  assert.ok(game.play(game.find("STAR").slots[0]));
  for (const [expirations, multiplier] of [[0,1], [1,1.0075], [10,1.075], [50,1.375], [100,1.75], [200,2.5], [500,4.75]]) {
    game.advance((expirations - game.speedUps) * 20000, 13);
    assert.equal(game.speedUps, expirations);
    for (const base of [22,13,7]) {
      assert.equal(game.secondsPerRow(base), base / multiplier);
    }
  }
  assert.equal(game.count,1);
  assert.equal(game.score,10);
});

test("a play retains the current speed and a new game resets it", () => {
  const game = fixedBoard();
  game.scroll(.25);
  assert.equal(game.play(game.find("ST").slots[0]),false);
  assert.equal(game.secondsPerRow(13),13);
  assert.ok(game.play(game.find("STAR").slots[0]));
  assert.equal(game.offset,.25);
  assert.equal(game.secondsPerRow(13),13);
  game.advance(21000,22);
  assert.equal(game.secondsPerRow(13),13 / 1.0075);
  assert.ok(game.play(game.find("DOG").slots[0]));
  assert.equal(game.msUntilSpeedUp,20000);
  assert.equal(game.count,2);
  game.shuffle();
  game.redraw();
  assert.equal(game.secondsPerRow(13),13 / 1.0075);
  assert.equal(new Game(lexicon).secondsPerRow(13),13);
});

test("a slot follows the same tiles until it leaves the playable area", () => {
  const game = fixedBoard();
  const slot = game.find("SAT").slots.find(s=>s.id==="5:7:0");
  game.scroll(1.6);
  assert.ok(game.find("SAT").slots.some(s=>s.id===slot.id));
  game.scroll(.7);
  assert.equal(game.play(slot),false);
  game.scroll(.7);
  assert.equal(game.at(5,7),undefined);
  assert.equal(game.score,0);
});

test("scrolling is bounded and replaces old seeds during long games", () => {
  const game = new Game(lexicon,13);
  for (let i = 0; i<1000; i++) {
    game.scroll(.35);
    assert.equal(game.rows.length,14);
    assert.equal(game.rows[0].cells.length,WIDTH);
    assert.equal(game.rows[0].y,-1-game.rowNumber);
    assert.ok(game.rows.some(row=>row.cells.some(c => c.letter)));
    assert.ok(game.rows.every(row=>row.cells.every(c=>!c.letter || !c.bonus)));
  }
  assert.equal(game.at(2,2),undefined);
});

test("shuffling changes order without consuming tiles or changing the score", () => {
  const game = new Game(lexicon);
  const original = game.rack.slice();
  game.shuffle();
  assert.notDeepEqual(original,game.rack);
  assert.deepEqual([...game.rack].sort(),original.sort());
  game.redraw();
  assert.equal(game.rack.length,8);
  assert.ok(game.rack.filter(c=>"AEIOU".includes(c)).length >= 3);
  assert.equal(game.score,0);
});

test("a new prefix extending CAT scores SCAT and STAR once each", () => {
  const game = fixedBoard();
  const slot = game.find("STAR").slots[0];
  assert.deepEqual(slot.words, [
    {word:"STAR", score:4, down:true, x:1, y:2},
    {word:"SCAT", score:6, down:false, x:1, y:2}
  ]);
  assert.equal(game.score,0);
  assert.ok(game.play(slot));
  assert.deepEqual(game.lastPlay.words,slot.words);
  assert.equal(game.score,10);
  assert.equal(game.count,1);
  assert.equal(game.find("DOG").slots[0].words.length,1);
});

test("every crossing appears in the breakdown for the selected placement", () => {
  const game = fixedBoard();
  const slot = game.find("AERIE").slots.find(s => s.id === "3:1:0");
  assert.deepEqual(slot.words, [
    {word:"AERIE", score:5, down:false, x:3, y:1},
    {word:"AA", score:2, down:true, x:3, y:1},
    {word:"ET", score:2, down:true, x:4, y:1}
  ]);
  assert.ok(game.play(slot));
  assert.equal(game.score,9);
  assert.equal(game.count,1);
});

test("the timer starts on the first play and speeds up the board without reducing the score", () => {
  const game = fixedBoard();
  assert.equal(game.msUntilSpeedUp,0);
  assert.equal(game.advance(25000,22).spedUp,false);
  assert.equal(game.secondsPerRow(22),22);
  assert.ok(game.play(game.find("STAR").slots[0]));
  assert.equal(game.msUntilSpeedUp,20000);
  assert.equal(game.advance(19999,13).spedUp,false);
  assert.equal(game.msUntilSpeedUp,1);
  assert.equal(game.advance(1,13).spedUp,true);
  assert.equal(game.msUntilSpeedUp,20000);
  assert.equal(game.secondsPerRow(13),13/1.0075);
  assert.equal(game.advance(60125,13).spedUp,true);
  assert.equal(game.msUntilSpeedUp,19875);
  assert.equal(game.speedUps,4);
  assert.equal(game.secondsPerRow(13),13/1.03);
  assert.equal(game.score,10);
  assert.equal(game.count,1);
  const expected = 25/22 + (20*(1 + 1.0075 + 1.015 + 1.0225) + .125*1.03)/13;
  assert.ok(Math.abs(game.rowNumber + game.offset - expected) < 1e-9);
});

test("a valid play refills a partly drained timer, shuffling and invalid plays do not", () => {
  const game = fixedBoard();
  assert.equal(game.advance(4000,13).spedUp,false);
  assert.ok(game.play(game.find("STAR").slots[0]));
  game.advance(19000,22);
  assert.equal(game.play(null),false);
  game.shuffle();
  const slot = game.find("DOG").slots[0];
  assert.equal(game.msUntilSpeedUp,1000);
  assert.ok(game.play(slot));
  assert.equal(game.msUntilSpeedUp,20000);
  assert.equal(game.secondsPerRow(7),7);
  game.advance(19999,7);
  game.redraw();
  assert.equal(game.advance(1,7).spedUp,true);
  assert.equal(game.secondsPerRow(7),7/1.0075);
});
