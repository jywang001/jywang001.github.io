# wjysite (Astro rewrite)

Personal site of Junyang Wang — playful theme, EN/中文 toggle, dark mode, persistent music player, ⌘K menu, friends page.

## Edit content
- `src/data/site.ts` — profile, about, papers, experience, community, skills (every string is `{ en, zh }`)
- `src/data/projects.ts` — project cards + detail pages
- `src/data/music.ts` — albums & track order (audio files live in `public/music/`)
- `src/data/friends.ts` — friend links (delete the `example: true` placeholders)

## Run
    pnpm install
    pnpm dev        # http://localhost:4321
    pnpm build && pnpm preview

URL helpers: `?theme=light|dark`, `?lang=en|zh` (also remembered), `?static` (shows all scroll-reveal content).

## Deploy
`public/` also carries the old static labs (`steerrsi/`, `discoveryrsi-lab/`) and `CNAME`. Re-copy `steerrsi/` from the old repo before deploying if it has changed.
`.github/workflows/deploy.yml` builds with `withastro/action` and publishes to GitHub Pages (set Pages → Source: GitHub Actions).
