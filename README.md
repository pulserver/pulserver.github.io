# Pulserver organization website

Static landing page for the public Pulserver ecosystem. It links to each
package's documentation, the MaRGE console and the public application repositories.

This source is intended for the `pulserver/pulserver.github.io` repository.
It uses plain HTML, CSS and a small theme script. Typography follows the browser's
system sans-serif fonts; there is no framework, build dependency or external font
service.

## Appearance

The header's light/dark button remembers the selected theme in local storage.
Without a saved selection, the site follows the system colour preference.
Both themes use the existing Pulserver logo variants. The control remains usable
when storage is unavailable; without JavaScript, the page follows the system theme.
The software catalogue uses two columns of project cards, stacking on phones.
The existing package wordmarks have matching variants for each theme.

## Preview and checks

```bash
python scripts/check_site.py
node --check theme.js
python -m http.server 3000
```

Open http://127.0.0.1:3000/. The checker validates local asset paths, unique
anchors, internal navigation and the allowlist of public project links.

Optional browser checks use Playwright as a development tool:

```bash
npm install --no-save playwright
npx playwright install chromium
node scripts/check_browser.cjs
```

These checks cover both themes at desktop and mobile widths, keyboard control,
saved preferences, system preference changes and browsers with storage disabled.
`SITE_SCREENSHOTS` optionally selects an output directory for review images.

## Publishing

The Pages workflow uploads the static files and deploys after a push to main.
Select GitHub Actions as the repository's Pages source. Pull requests validate
the source without deploying. The site does not change any package's docs URL
or the MaRGE console URL.

## Catalogue maintenance

Keep package descriptions focused on their responsibilities. Link to release
downloads only when a release supplies them. The public catalogue lists public
repositories; access-controlled research work remains in its own repository.

## License

[MIT](LICENSE).

The wordmark and favicon reuse `docs/_static/pulserver-logo.svg`,
`docs/_static/pulserver-mark.svg` and their dark variants from the Pulserver
repository.
The package wordmarks reuse the corresponding `docs/_static/*-logo.svg` and
`*-logo-dark.svg` assets from pypulseqpp, BlochSim and BARTorch.
