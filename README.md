# Fantasy Tower Defense for Dummies

A beginner-friendly medieval fantasy tower defense game that runs entirely in the browser.

## Play

Open `index.html` via a local static server (recommended):

```bash
npx --yes serve .
# or: python -m http.server 8080
```

Then visit the printed URL. Double-clicking `index.html` also works (plain scripts, no ES modules).

## Features

- **20 unique towers** with specials (slow, burn, chain, splash, summons, beam ramp, auras, and more)
- **Campaign world map** with 20 main levels + challenge/endless nodes
- **Tower Workshop** permanent upgrades (Essence currency)
- **Story codex** and light narrative (Tower Warden vs the Shadow Host)
- **localStorage** save: unlocks, permanent levels, map progress, stats, story flags
- Touch-friendly UI, pause, 1×/2× speed, sell/upgrade

## Tests

```bash
node tests/run-tests.js
```

## Project layout

```
index.html          Entry page
css/style.css       Responsive UI
js/core/            Path, combat, match sim, save
js/data/            Towers, enemies, levels, story, achievements
js/ui/              Renderer, screens
js/game.js          App controller
assets/             Grok Imagine–generated art
tests/              Pure-logic unit tests
```

## License

MIT — play, fork, and expand.
