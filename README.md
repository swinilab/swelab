# SWE Lab website

Website of **SWE Lab (Software Lab), Swinburne Vietnam**: <https://swinilab.github.io/swelab/>

Plain HTML, CSS and JavaScript, with no build step. GitHub Actions publishes it to GitHub Pages.

## Versions

| Version | Pages |
|---|---|
| **v1.0** (current) | Home, Publications, Members |
| Next | News, Join us, Vietnamese |

## Editing content

Most content lives in JSON files under `data/`. Each file starts with a `_help` field that explains its fields.

| To change… | Edit |
|---|---|
| People (name, role, bio, photo, links) | `data/members.json` |
| Research themes on the home page and the Topic filter | `data/research.json` |
| Hide, fix or add a publication; how many recent years to list (`recent_years`, now 3) | `data/publications-extra.json` |
| Hero text and section titles | `index.html` |
| Home slideshow photos: one `<figure class="slide">` each in `index.html`; files in `assets/img/hero/` (`--pos`, `--origin`, `--zoom` on the `<img>` set the framing) | `index.html` |
| Lab name, contact email, menu | `SITE` and `NAV` at the top of `assets/js/site.js` |
| Colours and fonts | `:root` at the top of `assets/css/style.css` |
| Logo and favicon | `assets/img/` |

Do not edit `data/publications.json` by hand. The update script regenerates it (see below).

## Publications

The script collects publications automatically from [OpenAlex](https://openalex.org/), using the `openalex` author ID of each member in `data/members.json`:

```bash
python scripts/update_publications.py
```

It needs only the Python standard library.

- **Automatic updates:** the deploy workflow runs the script every Monday and on every push, so new papers appear without anyone running it by hand. GitHub pauses scheduled workflows after 60 days with no commits to the repository; if that happens, re-enable the workflow in the Actions tab.
- **Fixing the list:** if OpenAlex lists a paper wrongly, is missing one, or shows a duplicate, use `data/publications-extra.json`:
  - `hide` drops a record.
  - `overrides` fixes its fields.
  - `add` adds a paper by hand.

  The website merges this file at display time, so the edits survive every refresh.
- **Adding a member's papers:** set the member's `openalex` ID. To find it, search the person's name at <https://openalex.org/>; the ID looks like `A5075098210`. Check the list against their Google Scholar profile.

## Previewing locally

The pages load JSON with `fetch`, so open them through a local web server, not as files:

```bash
python -m http.server 8000
# then open http://localhost:8000/
```

## Deployment

Every push to `main` triggers `.github/workflows/deploy.yml`, which publishes the site. You can also start it from the **Actions** tab ("Deploy site" → "Run workflow").
