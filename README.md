# Scrolling Word Game

Open `dist/index.html` in a browser to play. All game assets and the word list are bundled. No build step or server is required.

Type a word or just the letters you want to add at either end. The game includes adjacent board letters when it checks and scores a word. Use at least one new tile and connect to the board by reusing a letter or forming a crossing word. For example, placing SEND down with the S immediately before NOW forms SNOW across. Without bonuses, SEND scores 5 and SNOW scores 7. Every word you form must be valid. Only new tiles consume bank letters and activate bonus squares.

| Control | Action |
| --- | --- |
| Letter keys or a tap on a letter | Enter letters |
| Tab, arrow keys, or a horizontal swipe on the board | Switch slots |
| Shift+Tab | Previous slot |
| Enter or Place | Place the word |
| Backspace | Remove a letter |
| Escape or Clear | Clear the entry |
| Space | Pause or resume |

Every green outline marks a playable word. For example, enter B and select the slot before OWL to play BOWL. You score all four letters and spend just the B. You can also enter BOWL in full. Tap a highlighted empty square to select its slot. The bank refills after each word. The shuffle button rearranges it. The pause menu lets you replace it, adjust scrolling speed, or start a new game.

On a phone, tap the tiles to enter a word without opening the keyboard. Tap the word field to type. The board and controls adjust to fit above the keyboard. Enter and Place clear the field after a successful play and keep the keyboard open for the next word. Tap the keyboard button to hide it. Rotating the device preserves your current word, selected slot and score.

## Scoring and pace

The green outline shows the main word. Pink outlines mark additional words formed by the new tiles. A breakdown appears before and after a multiword play. You can review the last play in the pause menu. On the opening board, placing STAR down to extend CAT into SCAT scores 4 plus 6 for a total of 10. An unchanged word earns no extra points.

Your first word starts the timer above the grid. The bar drains over 20 seconds of active play, turning amber at 10 seconds and red at 5. Each successful placement refills it at the current scroll speed. Pausing, opening help or switching away from the tab freezes the clock.

Whenever the bar empties, the board speeds up by 0.75% of the base speed and the bar refills. Your score stays intact. The time per row is `base seconds / (1 + 0.0075 × timer expirations)`. Normal starts at 13 seconds per row and takes 12.09 seconds per row after 10 expirations. Speed increases have no cap.

The pause menu shows the current time per row. Switching between Slow, Normal and Fast keeps the accumulated increase. A new game starts at the selected base speed. Best score, sound, and base speed preferences are stored in your browser when local storage is available.

## Development

Run `node tests/game.test.cjs` for the rules and scrolling tests. With Playwright Core and its Chromium browser installed, run `node tests/controls.cjs` to exercise desktop shortcuts, swipe gestures, rotation and simulated keyboard resizing.

- `dist/engine.js` contains the scrolling board, word search, bank and scoring rules.
- `dist/game.js` handles the controls, animation loop, graphics and audio.
- `dist/assets/words.js` is based on the public domain [ENABLE list](https://github.com/dolph/dictionary/blob/master/enable1.txt). Entries are limited to 2–13 letters with a few additions.
- Jersey 10 and Press Start 2P are bundled under the SIL Open Font License. License files are in `dist/assets`.

## Background artwork

The built-in image generation tool produced `dist/assets/lake.png` using the following prompt.

> Create a wide 16:9 full bleed retro pixel art game background. A tranquil enchanted alpine lake at blue hour, a hand placed pixel illustration from a beautifully art directed 16 bit indie game. Real, chunky, crisp square pixels like a 512 x 288 canvas enlarged nearest neighbor, stepped edges, intentional clusters of flat color. No blur, no anti-aliasing, no painterly or vector rendering.
> The sky occupies the upper 58 percent. Immense deep midnight indigo sky at the top, scattered little cream and lavender pixel stars with several bigger four-point glints, a luminous pale butter-yellow crescent moon high in the LEFT sky at x=16% y=22%, open toward upper right, about 8% of the picture height. Sparse wispy horizontally stretched stepped purple clouds edged pink. Sky descends through rich periwinkle and violet to a narrow rosy peach sunset glow along the distant horizon. Overlapping layers of angular blue and purple mountain ridges with violet highlights, fading into atmospheric distance. Dense pine forest silhouettes line the shore. A very small cozy wooden cabin with a few warmly glowing golden windows and chimney on a little outcrop to the RIGHT at x=86% y=67%, tiny golden lights reflect vertically in water. Calm dark blue lake with beautiful horizontal ribbons of pixelated lavender and dusky pink reflections. Near-black navy pines frame the far left and right edges, detailed silhouetted rocks, tufts of grass and wildflowers with just a few warm fireflies in the foreground corners. Dark at the bottom. Nostalgic and peaceful, luminous, exquisite pixel craftsmanship. Keep the tones predominantly dark blue-purple, good contrast. The middle 45% of the image will be obscured by a game, keep that area simple continuing the landscape, put focal details in the side thirds. Landscape only. No text, no characters, no interface, no board, no border, no logo.
