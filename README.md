# Mohammed Alghoul — Portfolio

A bilingual Arabic / English portfolio for Mohammed Alghoul, Software Engineer and Product Builder. Built with Astro and designed around a premium cinematic visual identity.

**Positioning:** Software Engineering · AI Systems · Automation · SaaS & Product Building

## Project structure

- `src/data/projects.json` — bilingual project catalogue and case-study content.
- `src/pages/admin.astro` — mobile-friendly project editor.
- `src/data/i18n.ts` — Arabic and English interface copy.
- `src/pages/index.astro` — homepage.
- `src/pages/projects/index.astro` — project catalogue.
- `src/pages/projects/[slug].astro` — reusable project case-study page.
- `src/styles/global.css` — design system and responsive layout.
- `public/visuals/` — project artwork and visual assets.
- `.github/workflows/deploy.yml` — manual Cloudflare Pages deployment.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

The static website is generated in `dist/`.

## Add or edit a project

1. Open `/admin/` on the deployed portfolio and choose an existing project or **مشروع جديد**.
2. Enter the project details in Arabic and English. For custom cover art, first commit a file under `public/visuals/` and deploy it so the editor can offer it in the cover picker.
3. Use a GitHub fine-grained personal access token scoped to this repository with **Contents: Read and write**. Enter it directly in the editor. The editor saves to `main` and clears the token field after the request starts.
4. Run **Build and deploy portfolio** from GitHub Actions when you want changes to go live.

The editor page renders as static HTML. GitHub authenticates and authorizes all writes. Its file SHA rejects overwrites if a newer update has already changed the same content file. The JSON file can also be edited directly in GitHub.

## Manual deployment: GitHub Actions + Cloudflare Pages

This repository uses **manual Direct Upload**. Pushing to `main` does not deploy automatically. To publish a reviewed revision from GitHub without using the Actions UI, fast-forward the dedicated `portfolio-publish` branch to that revision. Its push runs the same Cloudflare Pages deployment against the default project.

1. In Cloudflare, create or sign in to your account and find the Account ID for the account where Pages should live.
2. Create a Cloudflare API Token with Account-level **Cloudflare Pages: Edit** permission.
3. In this GitHub repository, open **Settings → Secrets and variables → Actions** and add repository secrets named `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. Open **Actions → Build and deploy portfolio → Run workflow**.
5. Keep the default Pages project name `mohammed-al-ghoul-portfolio` and run the workflow. It creates the Pages project if it does not exist, builds the site, and deploys it.

The expected production URL is `https://mohammed-al-ghoul-portfolio.pages.dev`, provided the project name is available in the Cloudflare account.

## Security

- Never commit API tokens, passwords, `.env` files, client records, or private workflow exports.
- Keep all Cloudflare credentials in GitHub Actions repository secrets.
- The DOKAN, BARBER, and AI Social System visuals in this first version are concept artwork, not real application screenshots.
- DOKAN is presented as the shipped product. BARBER and the AI Social System are labelled as work in progress where relevant.

## Hosting note

Cloudflare Pages Direct Upload is intentional for this project. Cloudflare does not support converting an existing Direct Upload Pages project into a Git-integrated project later; choose a separate Pages project if you ever decide to switch deployment models.
