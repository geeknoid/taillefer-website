# taillefer-website

The Taillefer family web site, built with [Hugo](https://gohugo.io) and hosted on GitHub Pages.

## Working on the site

Install Hugo (the version is pinned in `.github/workflows/pages.yml`), then run:

```bash
hugo server
```

Pages are Markdown files in `content/`, with their images and downloads stored next to them. The look of the site
is in `layouts/` and `assets/`. Broken links between pages and missing images fail the build.

Strip the metadata from photos before committing them. Phone and camera photos often record where they were taken.

Pages keep their old addresses working through `aliases`. Some differ from the new address only in upper case
(`/Ella/` and `/ella/`), so on macOS and Windows `hugo build` can overwrite one with the other. The deployed site is
built on Linux and isn't affected.

## Publishing

Every push to `main` builds and publishes the site. Pull requests are built but not published.

## Moving www.taillefer.org here

1. In the repository's **Settings > Pages**, set the custom domain to `www.taillefer.org`.
2. At the DNS provider, replace the web records, leaving the mail (MX) records alone:
   - `www`: `CNAME` to `geeknoid.github.io`
   - `taillefer.org`: `A` to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`
3. Once GitHub has issued the certificate, turn on **Enforce HTTPS**.
4. Run the **Build and deploy** workflow again, so that links use the new address.
