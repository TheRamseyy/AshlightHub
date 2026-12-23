# Project: Ashlight Watch (unofficial fan page for Project Ashlight)

Owner: Ramsey (non-coder, Windows PC). Static website hosted on GitHub Pages at https://theramseyy.github.io/AshlightHub/ (repo TheRamseyy/AshlightHub, renamed from LifeSkilling on 23 December 2026; the old address no longer works). No build step, no framework: plain HTML, CSS and JavaScript. Explain changes in plain language and keep steps short.

## Background
Until December 2026 this repo was "Aeternum Crafting", a crafting and gathering tool for Project Azoth, a fan server for New World. Project Azoth ended after a legal letter from Amazon Games (announced 21–22 December 2026). Its team renamed the community Project Ashlight and is building a new action MMORPG from scratch. On 23 December 2026 Ramsey asked to replace the whole site with ONE page about Project Ashlight, delete the crafting tools and all data extracted from New World's game files, and remove Discord sign-in, saves, the admin panel and suggestions. The old site is in git history (last commit before the change: 8ce1f6c); do not bring back New World game data or tools.

## Goal
One page that answers: what is Project Ashlight, what has happened, what comes next. Sections: overview with key facts, roadmap (done / now / next), announcements, devlog, sources.

## Files
- index.html: the page shell and all section headings. Content-Security-Policy meta allows only this site (script, style, images, connect). The script tag needs defer.
- css/site.css: the whole look. Colours: dark teal-charcoal, parchment text, ember gold accent (--ember); headings in --title (Palatino). No purple. Still background img/background.webp (painted by tools/background/render.py from scene.html), no animation, no backdrop-filter.
- js/main.js: fetches data/ashlight.json and fills the page; escapes all text; links must start with https://; clears the old site's localStorage keys (nwcalc.v2, nwapp.session, nwapp.lastRoute).
- sw.js: service worker, registered by main.js as sw.js?v=<tag>. Saves the page's files; ?v= files cache-first, the page network-first (offline fallback), background stale-while-revalidate; drops other ?v= copies on activate. Same-origin only. Data edits only reach visitors after a ?v= bump.
- data/ashlight.json: all content. about (lead, status, facts, src), links, roadmap [{s done|now|next, d, t, x, src, unsure}], news and devlog [{d YYYY-MM-DD, t, x, src, unsure}], sources {key: [label, url]}, updated.
- docs/deploying.md, docs/security.md, README.md (written for a non-coder: how to add news and publish).

## Facts and honesty
- Very little is public. Every fact needs a source in data/ashlight.json; anything not fully confirmed gets "unsure" (shows "not confirmed"). Never invent dates; anything not announced says "Not announced".
- The page is an unofficial fan page: never imply it is run or endorsed by the Project Ashlight team. Keep the footer lines (unofficial, nothing stored, New World trademark of Amazon).
- Don't copy text from sources; summarise in plain words, short quotes only.

## Working rules
- Bump the ?v= tag (and data-v) in index.html after each change.
- Escape all text put into the page. No secrets in the repo. No inline scripts or on* handlers.
- Test on desktop and phone width (375px) with no sideways scrolling.
- Commit in small steps with plain-English messages.
