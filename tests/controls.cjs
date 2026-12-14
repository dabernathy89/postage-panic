const assert = require('node:assert/strict');
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const url = process.argv[2] || pathToFileURL(resolve(__dirname, "../dist/index.html")).href;

async function useRandomSeed(page, initialSeed) {
  await page.addInitScript(seed => {
    Math.random = () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }, initialSeed);
}

async function checkArtwork(page) {
  assert.equal(await page.title(), "Postage Panic");
  const credit = page.locator("a.credit");
  assert.equal(await credit.getAttribute("href"), "https://turturi.itch.io/little-factory");
  assert.match(await credit.innerText(), /Little Factory.*Turturi/);
  assert.ok(await credit.evaluate(link => {
    const rect = link.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === link;
  }));
  // The scene is sized after all sprites decode. Local file URLs disallow pixel reads.
  await page.locator("#factory[width][height]").waitFor({timeout: 3000});
  assert.equal(await page.locator("#track canvas").getAttribute("width"), "77");
  await page.evaluate(async () => {
    const parcel = new Image();
    const background = getComputedStyle(document.querySelector("#rack .tile"), "::before").backgroundImage;
    parcel.src = background.slice(5, -2);
    await parcel.decode();
    if (parcel.naturalWidth !== 21 || parcel.naturalHeight !== 21) throw Error("Missing package sprite");
  });
}

async function run() {
  const browser = await chromium.launch({headless:true});
  try {
    const errors = [];
    const randomPage = await browser.newPage({viewport:{width:1280, height:720}});
    await randomPage.goto(url);
    const boardSignature = () => randomPage.locator("#track .cell").evaluateAll(cells =>
      cells.map(cell => cell.querySelector(".tile")?.dataset.letter || cell.textContent || ".").join("|"));
    const bankSignature = () => randomPage.locator("#rack .tile").evaluateAll(tiles =>
      tiles.map(tile => tile.dataset.letter).join(""));
    const boards = new Set([await boardSignature()]);
    const banks = new Set([await bankSignature()]);
    for (let i = 0; i < 3; i++) {
      await randomPage.click("#pause");
      await randomPage.click("#restart");
      await randomPage.click("#reset");
      boards.add(await boardSignature());
      banks.add(await bankSignature());
    }
    assert.ok(boards.size > 1);
    assert.ok(banks.size > 1);
    await randomPage.close();
    console.log("PASS new games generate different boards and banks");

    const desktop = await browser.newPage({viewport:{width:1280, height:720}});
    desktop.on("pageerror", e => errors.push(e.message));
    await useRandomSeed(desktop, 9);
    await desktop.clock.install({time: new Date(2026,0,1)});
    await desktop.clock.pauseAt(new Date(2026,0,1,0,1));
    await desktop.goto(url);
    const meter = () => desktop.locator('#timer-fill').evaluate(el =>
      el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width);
    await desktop.clock.runFor(32);
    await checkArtwork(desktop);
    assert.equal(await meter(), 0);
    for (const letter of "rai") {
      await desktop.keyboard.type(letter);
      assert.equal(await desktop.textContent("#status"), "Partial word");
      assert.equal(await desktop.getAttribute("#place","aria-disabled"), "true");
      assert.equal(await desktop.locator(".selection, [data-slot]").count(), 0);
      await desktop.keyboard.press("Enter");
      assert.equal(await desktop.textContent("#score"), "0");
      assert.equal(await meter(), 0);
    }
    await desktop.keyboard.type("n");
    assert.equal(await desktop.textContent("#status"), "+8");
    assert.deepEqual(await desktop.locator("#breakdown span").allTextContents(), ["RAIN +6","ON +2"]);
    assert.equal(await desktop.locator(".crossing").count(), 1);
    const first = await desktop.getAttribute(".selection", "style");
    await desktop.keyboard.press("Tab");
    assert.notEqual(await desktop.getAttribute(".selection", "style"), first);
    assert.equal(await desktop.isVisible("#breakdown"), false);
    assert.equal(await desktop.locator(".crossing").count(), 0);
    await desktop.keyboard.press("ArrowLeft");
    assert.equal(await desktop.getAttribute(".selection", "style"), first);
    const points = Number(await desktop.textContent("#status"));
    await desktop.keyboard.press("Enter");
    assert.equal(await desktop.textContent("#score"), String(points));
    assert.equal(await desktop.isVisible(".placed .crossing"), true);
    assert.equal(await meter(), 1);
    await desktop.clock.runFor(10000);
    assert.equal(await meter(), .5);
    await desktop.keyboard.press("Space");
    assert.equal(await desktop.textContent("#pace"), "13.00 seconds per row");
    await desktop.clock.runFor(12000);
    assert.equal(await meter(), .5);
    await desktop.keyboard.press("Space");
    await desktop.clock.runFor(6016);
    assert.equal(await desktop.getAttribute("#timer","data-phase"), "low");
    assert.equal(await desktop.textContent("#score"), String(points));
    await desktop.clock.runFor(4000);
    assert.equal(await meter(), 1);
    assert.equal(await desktop.textContent("#score"), String(points));
    assert.equal(await desktop.textContent("#speed-notice"), "Scroll speed +0.75%");
    assert.equal(await desktop.isVisible("#speed-notice"), true);
    await desktop.clock.runFor(5008);
    assert.equal(await desktop.textContent("#score"), String(points));
    assert.equal(await desktop.isVisible("#speed-notice"), false);
    await desktop.keyboard.press("Space");
    assert.deepEqual(await desktop.locator("#last-play span").allTextContents(), ["RAIN +6","ON +2"]);
    assert.equal(await desktop.textContent("#last-play strong"), "Total 8");
    assert.equal(await desktop.textContent("#pace"), "12.90 seconds per row");
    await desktop.click('[data-speed="7"]');
    assert.equal(await desktop.textContent("#pace"), "6.95 seconds per row");
    await desktop.click("#restart");
    await desktop.click("#reset");
    assert.equal(await meter(), 0);
    await desktop.click("#pause");
    assert.equal(await desktop.textContent("#pace"), "7.00 seconds per row");
    assert.equal(await desktop.isVisible("#last-play"), false);
    await desktop.close();
    console.log("PASS desktop word completion, placement, timer, pause and speed increase");

    const p = await browser.newPage({viewport:{width:390, height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:2.5});
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => {if (m.type()==='error')errors.push(m.text())});
    p.setDefaultTimeout(3000);
    await useRandomSeed(p, 1);
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    await checkArtwork(p);
    // Headless Chromium has no soft keyboard, so simulate its visible height.
    const keyboard = async height => p.evaluate(h => {
      if (h) Object.defineProperty(visualViewport, 'height', {value:h, configurable:true});
      else delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    }, height);
    const bounds = async() => p.evaluate(() => {
      const elements = ['#board', '#timer', '#rack', '.compose', '.touch-actions', '#clear', '#dismiss', '#cycle', '#next', '#place', '#word'];
      return elements.filter(s => {
        const r = document.querySelector(s).getBoundingClientRect();
        return r.top<-.5||r.left<-.5||r.right>window.innerWidth+.5||r.bottom>visualViewport.height+.5;
      });
    });
    const word = () => p.inputValue('#word');
    const slot = () => p.textContent('#position');
    const firstBox = await p.locator('#track [data-letter="D"]').first().boundingBox();
    await p.touchscreen.tap(firstBox.x + firstBox.width / 2, firstBox.y + firstBox.height / 2);
    assert.equal(await p.getAttribute("#place","aria-disabled"), "true");
    assert.equal(await p.locator("[data-slot]").count(), 0);
    // The belt keeps moving, so tap the current center of each package.
    for (const l of "OG") {
      const box = await p.locator('#track [data-letter="'+l+'"]').first().boundingBox();
      await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    }
    await p.tap('#rack [data-letter="S"]');
    assert.equal(await word(), "DOGS");
    assert.equal(await p.textContent("#status"), "+6");
    assert.equal(await p.locator("#rack .used").count(), 1);
    await p.tap("#clear");
    for (const l of 'STONE') await p.tap('#rack [data-letter="'+l+'"]');
    assert.equal(await word(), 'STONE');
    const initial = await slot();
    const session = await p.context().newCDPSession(p);
    const swipe = async dx => {
      const {x, y, width, height} = await p.locator('#board').boundingBox();
      const startX = x+width/2, midY = y+height/2;
      const send = (type, x, y) => session.send('Input.dispatchTouchEvent', {type, touchPoints:type === 'touchEnd'? []:[{x, y}]});
      await send('touchStart', startX, midY);
      await send('touchMove', startX+dx/2, midY);
      await send('touchMove', startX+dx, midY-2);
      await send('touchEnd');
      await p.waitForTimeout(80);
    };
    await swipe(-100);
    assert.notEqual(await slot(), initial);
    await swipe(100);
    assert.equal(await slot(), initial);
    assert.equal(await word(), 'STONE');
    await p.tap('#next');
    const chosen = await slot();
    const predicted = await p.textContent('#status');
    await p.setViewportSize({width:844, height:390});
    await p.waitForTimeout(80);
    await checkArtwork(p);
    assert.equal(await slot(), chosen);
    assert.equal(await word(), 'STONE');
    assert.deepEqual(await bounds(), []);
    await p.tap('#place');
    assert.equal(await p.textContent('#score'), String(+predicted));
    assert.notEqual(await p.evaluate(() => document.activeElement.id), 'word');
    assert.equal(await p.getAttribute('#timer','data-phase'), 'full');
    await p.tap('#pause');
    assert.equal(await p.textContent('#pace'), '13.00 seconds per row');
    await p.tap('#resume');
    await p.setViewportSize({width:390, height:844});
    await p.waitForTimeout(80);
    assert.equal(await p.textContent('#score'), String(+predicted));
    console.log('PASS swiping either way, rotating mid-word, placing and retaining score');
    await p.reload();
    await p.tap('#word');
    await keyboard(430);
    await p.keyboard.type("stone");
    assert.equal(await p.isVisible('#dismiss'), true);
    assert.equal(await p.isVisible('#breakdown'), true);
    await p.tap('#next');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'word');
    await p.tap('#erase');
    assert.equal(await word(), 'STON');
    await p.tap('#rack [data-letter="E"]');
    assert.equal(await word(), 'STONE');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'word');
    for (const h of [515, 420, 350, 320, 292]) {
      await keyboard(h);
      assert.deepEqual(await bounds(), [], 'height '+h);
    }
    await p.tap('#dismiss');
    assert.notEqual(await p.evaluate(() => document.activeElement.id), 'word');
    await keyboard(0);
    assert.equal(await word(), 'STONE');
    await p.tap('#word');
    await keyboard(430);
    await p.evaluate(() => {
      window.wordBlurs = 0;
      document.querySelector('#word').addEventListener('blur', () => window.wordBlurs++);
    });
    await p.keyboard.press('Enter');
    assert.equal(await word(), '');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'word');
    const firstScore = Number(await p.textContent('#score'));
    // R remains in the bank after STONE, regardless of the random refill.
    await p.keyboard.type('rink');
    assert.equal(await word(), 'RINK');
    await p.tap('#place');
    assert.ok(Number(await p.textContent('#score')) > firstScore);
    assert.equal(await word(), '');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'word');
    assert.equal(await p.evaluate(() => window.wordBlurs), 0);
    await p.tap('#dismiss');
    assert.notEqual(await p.evaluate(() => document.activeElement.id), 'word');
    await keyboard(0);
    console.log('PASS consecutive Enter and Place submissions keep focus until keyboard dismissal');
    await p.setViewportSize({width:844, height:390});
    await p.tap('#word');
    for (const h of [274, 252, 200, 170, 155, 135]) {
      await keyboard(h);
      assert.equal(await p.isVisible('#timer-fill'), true);
      assert.deepEqual(await bounds(), [], 'height '+h);
    }
    await p.tap('#dismiss');
    await keyboard(0);
    await p.tap('#pause');
    await p.tap('#restart');
    await p.tap('#reset');
    assert.equal(await p.textContent('#score'), '0');
    assert.deepEqual(errors, []);
    console.log('PASS landscape keyboard, pause and restart');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
