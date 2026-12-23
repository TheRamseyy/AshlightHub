# Ashlight Watch

An unofficial fan page that follows **Project Ashlight**, the new action MMORPG from the team that ran
Project Azoth. One page: what the game is, a roadmap, announcements, a devlog and sources.

Live: https://theramseyy.github.io/LifeSkilling/

## Add news or change the roadmap

Everything on the page comes from one file: `data/ashlight.json`. Open it in any text editor.

- **Announcements**: add an entry at the top of `news`:
  `{"d": "2027-01-15", "t": "Short title", "x": "One or two plain sentences.", "src": "a-source-key"}`
- **Devlog**: the same shape, in `devlog`.
- **Roadmap**: entries in `roadmap` have `s` set to `done`, `now` or `next`, a date or word in `d`, a title in `t` and a line in `x`.
- **Not sure about something?** Add `"unsure": "why"` to an entry and it shows a "not confirmed" badge.
- **Sources**: add a key to `sources` (`"key": ["Name of the page", "https://..."]`) and use that key as `src`.
- Change `updated` to today's date.

Keep commas between entries and quotes around text, or the page will not load. https://jsonlint.com checks the file.

## Publish

See `docs/deploying.md`. In short: change the `?v=` tag in `index.html`, then `git add -A`, `git commit -m "..."`, `git push`.

## What is here

- `index.html`: the page.
- `css/site.css`: the look.
- `js/main.js`: reads `data/ashlight.json` and fills the page.
- `img/background.webp`: the painted background (made by `tools/background/`).

The old New World crafting site (Aeternum Crafting) was removed after Project Azoth ended. It is still in the git history.
