# Postage Panic

[Play Postage Panic in your browser](https://postage-panic.danielabernathy.dev/) or [download the HTML file](https://github.com/dabernathy89/postage-panic/raw/refs/heads/main/Postage%20Panic.html) to play offline. If you cloned the repository, you can also open `dist/index.html`. No build step or server is required.

![Postage Panic previewing RAIN down and ON across on the conveyor belt for 8 points](docs/gameplay.png)

Place letter packages on the moving conveyor belt. Each new game starts with a randomized board and letter bank. Type or tap the full word, including any letters already on the belt. Placements appear only for the word you entered. Use at least one new tile and connect to the board by reusing a letter or forming a crossing word. For example, placing SEND down with the S immediately before NOW forms SNOW across. Without bonuses, SEND scores 5 and SNOW scores 7. Every word you form must be valid. Only new tiles consume bank letters and activate bonus squares.

| Control | Action |
| --- | --- |
| Letter keys or a tap on a letter | Enter letters |
| Tab, arrow keys, or a horizontal swipe on the board | Switch slots |
| Shift+Tab | Previous slot |
| Enter or Place | Place the word |
| Backspace | Remove a letter |
| Escape or Clear | Clear the entry |
| Space | Pause or resume |

Every green outline marks a playable word. For example, enter BOWL to add B before OWL. You score all four letters and spend just the B. Tap a highlighted empty square to select its slot. The bank refills after each word. The shuffle button rearranges it. The pause menu lets you replace it, adjust scrolling speed, or start a new game.

On a phone, tap the packages to enter a word without opening the keyboard. Tap the word field to type. The board and controls adjust to fit above the keyboard. Enter and Place clear the field after a successful play and keep the keyboard open for the next word. Tap the keyboard button to hide it. Rotating the device preserves your current word, selected slot and score.

## Scoring and pace

The green outline shows the main word. Pink outlines mark additional words formed by the new tiles. A breakdown appears before and after a multiword play. You can review the last play in the pause menu. For example, placing SEND down to extend NOW into SNOW scores 5 plus 7 for a total of 12 when there are no bonuses. An unchanged word earns no extra points.

Your first word starts the timer above the grid. The bar drains over 20 seconds of active play, turning amber at 10 seconds and red at 5. Each successful placement refills it at the current scroll speed. Pausing, opening help or switching away from the tab freezes the clock.

Whenever the bar empties, the board speeds up by 0.75% of the base speed and the bar refills. Your score stays intact. The time per row is `base seconds / (1 + 0.0075 × timer expirations)`. Normal starts at 13 seconds per row and takes 12.09 seconds per row after 10 expirations. Speed increases have no cap.

The pause menu shows the current time per row. Switching between Slow, Normal and Fast keeps the accumulated increase. A new game starts at the selected base speed. Best score, sound, and base speed preferences are stored in your browser when local storage is available.

## Development

Run `node bundle.cjs` to rebuild the standalone `Postage Panic.html` from `dist` after changes. The hosted version uses `dist` directly.

Run `node tests/game.test.cjs` for the rules and scrolling tests. With Playwright Core and its Chromium browser installed, run `node tests/controls.cjs` to exercise desktop shortcuts, swipe gestures, rotation and simulated keyboard resizing.

- `dist/engine.js` contains the scrolling board, word search, bank and scoring rules.
- `dist/game.js` handles the controls, animation loop, placement and audio.
- `dist/factory.js` lays out the factory and scrolls the conveyor surface with the grid.
- `dist/assets/words.js` is based on the public domain [ENABLE list](https://github.com/dolph/dictionary/blob/master/enable1.txt). Entries are limited to 2–13 letters with a few additions.
- Jersey 10 and Press Start 2P are bundled under the SIL Open Font License. License files are in `dist/assets`.

## Artwork

[Little Factory by Turturi](https://turturi.itch.io/little-factory) supplies the factory, workers, conveyors and packages. The in-game credit links to the original pack. The game uses selected PNGs from the supplied archive in `dist/assets/factory`. The original ZIP is excluded from version control.

The artist permits edits and commercial and non-commercial use with credit. Do not redistribute or resell the pack, including modified versions, or use it for AI training, NFTs, crypto or gambling projects.
