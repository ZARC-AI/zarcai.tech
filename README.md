# zarcai.tech

The ZARC AI website. Plain files, no build step: what is in `docs` is what visitors get.

## See it on this PC

```powershell
.\tools\preview.ps1
```

It opens http://localhost:8123/. Opening `index.html` by double-clicking does not work.

## Change it

Almost everything the site shows is in [docs/js/data.js](docs/js/data.js): projects, cinematics,
Instagram posts, the applications around the Bridge, and the tools. After any change there, run this
too. It refreshes the copy of the lists that search engines read:

```powershell
.\tools\preview.ps1 -UpdateLists
```

**Add a tool.** Add a line to `TOOLS`. With an `href` it becomes a link, without one it offers an
email about early access:

```js
{ name: 'Name of the tool', note: 'One sentence on what it does.', href: 'download/File-1.0.0.zip', status: 'Download' },
{ name: 'Name of the tool', note: 'One sentence on what it does.', mail: 'Subject of the email' }
```

Put the file in `docs/download`. Keep each file under 50 MB; GitHub refuses anything over 100 MB.

**Add a project.** Put its images in `docs/media/work/<slug>/` as WebP, each in three widths:
`01-640.webp`, `01-1280.webp`, `01-2200.webp` for landscape, `01-480.webp`, `01-960.webp`,
`01-1600.webp` for portrait. Then add an entry to `PROJECTS`, with a description of every image.
The first image is the one in the rows of projects. `place` is where the concept is set. Write it
without accents: ZARC Datum has none.

**Change the cinematics.** One clip per project: `docs/media/film/<name>.mp4` (H.264, no sound, 720 ×
1280 or 1600 × 900, a few megabytes) with a first picture `<name>.webp`, and a line in `CINEMATICS`.

**Add an Instagram post.** Save its cover as `docs/media/ig/<id>.webp`, 320 × 400, where `<id>` is the
part of the post's address after `/reel/` or `/p/`. Add a line at the top of `POSTS` and take the last
one out. The row does not update by itself.

**Publish a new version of the Bridge.** Build the package in the Bridge repository. Publish it on
GitHub first, from the folder of [ZARC-AI/bridge](https://github.com/ZARC-AI/bridge), which is expected
beside this one: add the version to its `CHANGELOG.md`, commit, push, and run its
`tools\new-release.ps1`. Then, here:

```powershell
.\tools\set-bridge.ps1 -Package C:\path\to\dist\ZARC-AI-Bridge-One-0.3.0.mcpb
```

It links the site to the release, because GitHub counts the downloads of a release and this site
cannot count its own. The version, size, SHA-256 and licence agreement come from the package, so the
pages always match it. The history of versions and the download record are on GitHub only: the site
does not mention them. The words of the guide and the privacy page are in
`docs/bridge/index.html` and `docs/privacy/index.html`.

**Feedback.** The form in `docs/feedback/index.html` sends its answers to a Google Form in the ZARC AI
Google account, which puts them, with the date and time, into the Google Sheet "ZARC AI Bridge record".
Nothing of Google is loaded until someone presses Send. Each field is named after the number of its
question in the Google Form, and each choice has the words of the Google Form exactly. So change a
question or a choice in both places, or Google will not take the answer.

**Change the email address.** It is `EMAIL` in `data.js`, and is written out in `docs/index.html`,
`docs/bridge/index.html` and `docs/privacy/index.html`. Then run `set-bridge.ps1` again with the
current package, which puts it on the licence page.

## Publish

GitHub Pages serves the `docs` folder of the `main` branch. Commit, push, and the site changes a
minute or two later.

These records at the domain's DNS panel point zarcai.tech at GitHub:

| Type | Name | Value |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | zarc-ai.github.io |

GitHub asks that a Pages site stays under 1 GB and about 100 GB of traffic a month. The Bridge does not
count towards that, because it is downloaded from its release.

## How it is made

- `docs/js/main.js` turns the scroll position into one state of the scene and `stage.js` draws it:
  the lake pavilion in points, the same view as a drawing and as the render, then the bay towers as a
  line model that becomes the render. `scans.js` gives the pictures their depth and turns them into
  points, in a worker. `towers.js` is the line model, traced from the render.
- `docs/media/mask` holds what is building and what is water in the lake picture, and the outline of
  the towers. Change the pictures and these have to be drawn again.
- `docs/js/lab.js` is the generator: every tower is eight numbers, and the figures beside them are
  computed from the shapes.
- `docs/media/still` has the pictures shown when nothing moves.
- With reduced motion, without WebGL 2 or without JavaScript, the same content is a still page.
- No cookies, no analytics, nothing loaded from other sites. The `Content-Security-Policy` in each
  page enforces that: no inline scripts and no `style` attributes in the HTML.
- Type and colour follow the ZARC AI Brand Kit v2: ZARC Datum for the name, headlines, labels and
  buttons, Hanken Grotesk at 15 px for running text, IBM Plex Mono for data and contact details, and
  its eight neutrals only. The logo files are the kit's own. Hanken Grotesk and IBM Plex Mono are under the SIL
  Open Font License, and carry its notice inside the files.

© 2026 ZARC AI. All rights reserved. That this repository is public does not license its images,
films, text, brand or code for other uses.
