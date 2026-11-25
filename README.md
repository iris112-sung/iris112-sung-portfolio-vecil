# Yunseong Bae Portfolio

React + Vite portfolio with a local paper-review archive.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Production build: `npm run build`.
Editorial homepage, navigation, and archive verification (requires Google Chrome): `node scripts/check-navigation.mjs`.
Project case-study verification: `node scripts/check-project-pages.mjs`.
Set `TEST_URL` to use a different local or deployed base URL.

Project details open in a new tab at `#/projects/run-a-b`, `#/projects/reply`
and `#/projects/speaki`. Each page includes a service-flow study, development
notes, labeled troubleshooting, benchmark sources and next validation steps.
Section URLs such as `#/projects/speaki/troubleshooting` support direct loading.

The homepage uses Motion for its opening sequence and heading reveals. The
project list exposes a shared preview on desktop and inline covers on smaller
screens. The earlier graphics components and their verification scripts remain
in the source tree for reference, with licenses in `src/components/react-bits/`.

## Deployment

Repository: https://github.com/iris112-sung/yunseong-portfolio

Production: https://iris112-sung.github.io/yunseong-portfolio/

GitHub Actions builds and deploys `dist/` to GitHub Pages on every push to `main`.
The workflow can also be started manually from the Actions tab.
Vercel is not used by this deployment.

`blog/` is a separate checkout of the existing GitHub Pages repository.
Notion source exports in `content/notion/` are local-only and ignored by Git.
`npm run import:reviews` converts that export into blog posts and the React
archive, downloading expiring Notion images into permanent local assets.
