# Deployment

This repository builds a static Astro site and deploys the `dist/` artifact to GitHub Pages from `main`.

The workflow uses the GitHub Pages artifact deployment flow:

1. Install the lockfile-pinned Node dependencies.
2. Run Astro diagnostics and the static build.
3. Upload `dist/` as the Pages artifact.
4. Deploy the artifact with the `github-pages` environment.

The repository is named `microcodespace`, so its default project-site path is `/microcodespace/`. The Astro `base` setting and all local asset URLs use that path.

If GitHub Pages is not enabled for the repository, an administrator must set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The workflow requires only `contents: read` for building and `pages: write` plus `id-token: write` for deployment.

Do not add private contact information, credentials, or deployment secrets to the site. The profile currently links only to the verified public GitHub account.
