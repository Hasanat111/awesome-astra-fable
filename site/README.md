# The website

Plain static files. No server, no database. It is published by GitHub Pages from `site/public`
(see `.github/workflows/pages.yml` at the repo root). All paths are relative, so it also works from any folder or by double-clicking a built single file.

## Settings to fill in
Open `site.config.json`:
`linkedin` (your profile address, the button is hidden until set), `email` (optional), and the text fields.
`siteUrl` is replaced automatically with the real Pages address when GitHub builds it.

## Add or change demos
`pip install openpyxl`, edit `content/additions.csv` (one row per new demo; only `title` and one of `post_url` or `video_url` are required)
or `content/demos.xlsx`, then run `python3 tools/build_data.py`. Commit and push; the site rebuilds itself.
Rows with no link are skipped and listed in the output.

## One-file version
`python3 tools/build_single.py` writes `AI-demos.html` with everything inside. Double-click to open it, no hosting needed.

## Notes
* Videos play from X and a few other sites; they are not copied here. If a creator deletes a post its video stops working.
* GitHub Pages cannot set security headers, so the page relies on being static and loading only its own scripts.
* Model names and logos belong to OpenAI, Anthropic and Google. Independent, not affiliated.
