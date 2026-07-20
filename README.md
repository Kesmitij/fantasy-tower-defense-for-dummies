# Fantasy Tower Defense for Dummies

A beginner-friendly medieval fantasy tower defense game that runs entirely in the browser.

## Play online (GitHub Pages)

**https://kesmitij.github.io/fantasy-tower-defense-for-dummies/**

No install and no local server — open the link in any modern browser (desktop or mobile).

The site deploys automatically from the `main` branch via GitHub Actions (`.github/workflows/pages.yml`).

## Features

- **20 unique towers** with specials (slow, burn, chain, splash, summons, beam ramp, auras, and more)
- **Campaign world map** with 20 main levels + challenge/endless nodes
- **Tower Workshop** permanent upgrades (Essence currency)
- **Story codex** and light narrative (Tower Warden vs the Shadow Host)
- **localStorage** save: unlocks, permanent levels, map progress, stats, story flags
- Touch-friendly UI, pause, 1×/2× speed, sell/upgrade

## Develop / test (optional)

```bash
git clone https://github.com/Kesmitij/fantasy-tower-defense-for-dummies.git
cd fantasy-tower-defense-for-dummies
node tests/run-tests.js
npx --yes serve .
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
.github/workflows/  GitHub Pages deploy
```

## License

MIT — play, fork, and expand.
