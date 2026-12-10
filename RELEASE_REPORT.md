# Release Report — Canopy Keepers

**Release Date**: 2026-12-10  
**Status**: Public GitHub Release & Vercel Production Deployment Verified

---

## 1. Project Information

- **Project Name**: `canopy-keepers` (**Canopy Keepers — Whispering Woods Restoration**)
- **Technology Stack**: React 19, TypeScript 5.8 (strict mode), Vite 6, Phaser 3.88, Zustand 5, Zod 3.24, Vitest 3, React Testing Library, ESLint 9, Prettier 3.5.
- **Architecture**: 100% client-side, offline-first static SPA with pure deterministic TypeScript simulation (`src/simulation/`), Zod-validated local educational content (`src/content/`), versioned `localStorage` + isolated `InMemoryDemoRepository` persistence (`src/persistence/`), non-authoritative Phaser 3 rendering (`src/game/`), accessible React UI (`src/ui/`), and the isolated Landscape Forest Guardian Preview (`/?preview=guardian`).
- **Repository Description**: _Canopy Keepers — Offline-first educational forest restoration game built with React, TypeScript, Vite, Phaser 3, and Zustand for FIRST LEGO League (FLL)._

---

## 2. GitHub

- **Repository URL**: https://github.com/shushruth21/canopy-keepers
- **Owner**: `shushruth21`
- **Visibility**: `PUBLIC` (verified via unauthenticated `GET https://api.github.com/repos/shushruth21/canopy-keepers` → `HTTP 200`, `private: false`)
- **Default Branch**: `main`
- **Initial Release Commit**: `fa88e45` (`feat: initial public release of Canopy Keepers`)
- **CI Badge Follow-Up Commit**: `a167b98` (`docs: add GitHub Actions CI badge to README`)
- **Documentation Files Created**:
  - `README.md`
  - `LICENSE` (MIT License)
  - `CONTRIBUTING.md`
  - `CODE_OF_CONDUCT.md` (Contributor Covenant v2.1)
  - `SECURITY.md` (GitHub Private Vulnerability Reporting)
  - `CHANGELOG.md`
  - `.github/ISSUE_TEMPLATE/bug_report.yml`
  - `.github/ISSUE_TEMPLATE/feature_request.yml`
  - `.github/PULL_REQUEST_TEMPLATE.md`
  - `.gitattributes`
- **CI Workflow**: `.github/workflows/ci.yml` (`permissions: contents: read`, Node 22 + npm cache, `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`).
  - Run `fa88e45`: **PASS** (`https://github.com/shushruth21/canopy-keepers/actions/runs/48652113116`)
  - Run `a167b98`: **PASS** (`https://github.com/shushruth21/canopy-keepers/actions/runs/48653203617`)

---

## 3. Vercel

- **Vercel Account / Team**: `shushruth21` (`shushruth21s-projects`, Hobby plan)
- **Project Name**: `canopy-keepers` (`prj_EURVL58rHbIsAmWKuVDtu7YxNi2y`)
- **Connected GitHub Repository**: `shushruth21/canopy-keepers`
- **Production Branch**: `main` (automatic production deployments on push to `main`; preview deployments enabled for pull requests and non-production branches)
- **Framework Configuration**:
  - Framework Preset: `Vite`
  - Root Directory: `.`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - SPA Fallback Rewrite: `/(.*) -> /index.html` (`vercel.json`)
  - Environment Variables Required: None (client-side static SPA)
- **Verified Production Deployment**:
  - **Production Domain**: https://canopy-keepers-rho.vercel.app
  - **Git-Main Alias**: https://canopy-keepers-git-main-shushruth21s-projects.vercel.app
  - **Deployment URL**: https://canopy-keepers-5xid57ig9-shushruth21s-projects.vercel.app
  - **Deployment ID**: `dpl_7CR529HS5pwW94eBzU6MHHZ2rvsA`
  - **Deployment Status**: `Ready` (build duration `29s`, triggered automatically by GitHub push to `main`)

---

## 4. Security

- **Secret & Credential Audit**: **PASS**
  - Scanned entire repository for API keys, AWS/GCP/Supabase/GitHub tokens, private keys/certificates, `.env` files, personal emails, and local paths. Zero secrets or credentials found.
  - Remediated 8 local `file://` documentation links across `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/GDD.md`, and `docs/ROADMAP.md` into portable relative Markdown links before initial commit.
  - Verified all external URLs in source code are strictly public educational/scientific citations (`fs.usda.gov`, `nps.gov`, `epa.gov`, `fws.gov`, `iucnredlist.org`, `climatekids.nasa.gov`, `noaa.gov`, `invasivespeciesinfo.gov`).
  - Note: `gitleaks` was not installed in the local environment; comprehensive recursive regex and file-inventory audits were performed across the full workspace before and after documentation changes.
- **Excluded Files (`.gitignore`)**: `.env`, `.env.*` (except `!.env.example`), `node_modules/`, `dist/`, `build/`, `.next/`, `.vercel/`, `coverage/`, `.DS_Store`, `*.log`, `*.pem`, `*.key`, `*.p12`, `*.pfx`. Verified local `.env.local` and `.vercel/` created by `vercel link` remain strictly untracked and excluded from Git.
- **Licensing Status**: **MIT License** added in `LICENSE` and `package.json` with owner confirmation; all bundled artwork and sprites are 100% original as documented in `CREDITS.md`.
- **Outstanding Risks**: None blocking public release. GitHub Private Vulnerability Reporting should be verified enabled in GitHub repository settings (`Settings -> Code security and analysis`).

---

## 5. Validation Matrix

| Check                                         | Status             | Details                                                                                                                                                                                                                                                              |
| :-------------------------------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency Installation (`npm ci` / lockfile) | **PASS**           | Verified locally and in GitHub Actions CI (`package-lock.json`)                                                                                                                                                                                                      |
| Formatting (`npm run format`)                 | **PASS**           | Prettier clean across all source, test, config, and Markdown files                                                                                                                                                                                                   |
| Linting (`npm run lint`)                      | **PASS**           | ESLint `0` errors, `0` warnings                                                                                                                                                                                                                                      |
| Type Check (`npm run typecheck`)              | **PASS**           | `tsc --noEmit` `0` errors                                                                                                                                                                                                                                            |
| Automated Tests (`npm run test`)              | **PASS**           | `17/17` test files, `72/72` unit & architecture tests passing                                                                                                                                                                                                        |
| Production Build (`npm run build`)            | **PASS**           | Clean static bundle in `dist/` (also verified in CI & Vercel `29s` build)                                                                                                                                                                                            |
| Backend / Database / Env Vars                 | **NOT APPLICABLE** | 100% client-side offline SPA; zero backend, DB, or runtime env vars                                                                                                                                                                                                  |
| Live HTTP & Asset Verification                | **PASS**           | `HTTP 200` on `/`, `/?preview=guardian`, `/assets/guardian/*.jpg/.png`, and SPA fallback route                                                                                                                                                                       |
| Live Chromium Production Verification         | **PASS**           | Verified `https://canopy-keepers-rho.vercel.app/` (Classic MVP), `/?preview=guardian` (Landscape Preview, `18` assets loaded `200`, `0` external calls), and `390×844` portrait rotate guard (`0` console/page errors, `0px` horizontal overflow, single `<canvas>`) |

---

## 6. Outstanding Tasks (Optional / Manual Owner Actions)

1. **Enable GitHub Private Vulnerability Reporting** (if not enabled by default) under `https://github.com/shushruth21/canopy-keepers/settings/security_analysis`.
2. **Optional Custom Domain**: Attach a custom domain in the Vercel Dashboard if desired; the default production domain `https://canopy-keepers-rho.vercel.app` is live and verified.
3. **Optional Antigravity Vercel Plugin**: Install the official Vercel plugin from the Marketplace if you want Vercel MCP/skills inside future Antigravity sessions.
4. **Phase 3D.2 Human Playtesting**: Run `docs/PLAYTEST_PROTOCOL.md` with three FLL team members, coaches, or peers to complete human playtest sign-off.
