# Ledger

A private, serverless dashboard for money, work, travel, applications and contacts, backed by a Google Sheet you own. It works in any browser, on a phone's home screen, and without internet if you turn that on.

## At a glance

- **Your data, your sheet:** every record lives in your own copy of the template Google Sheet; there is no backend or database.
- **Narrow access:** Google's `drive.file` scope lets the app touch only the sheet you copied or picked.
- **No build step:** plain HTML, CSS and JavaScript served by GitHub Pages.
- **Works offline (opt-in):** pages open from a copy on your device, and new transactions are sent when you reconnect.
- **Opt-in services:** AI and stock data run only once you add their API keys.

## Sections

| Section | What it holds |
|---|---|
| **Finance** | Summary, charts, transactions, accounts, spending breakdown, and recurring bills and restocks |
| **Market** | Watch list with price alerts, portfolio, an AI insight on your money, and analysis of one stock |
| **Track** | Work time, car service, travel, applications and contacts |
| **Setting** | Every preference and API key, and which cards and icons the home page shows |

## Quick start

1. **Copy the template sheet and create a Google OAuth client:** see [Getting started](doc/development/getting-started.md).
2. **Fill in `asset/script/config.js`:** client ID, template sheet ID and Picker key.
3. **Run locally:** `python script/serve.py 8000`, then open `http://localhost:8000`.
4. **Test:** `node test/app.mjs` drives the app in headless Chrome with made-up data.
5. **Publish:** push to GitHub and turn on Pages: see [Deployment](doc/development/deployment.md).

## Documentation

- **[Docs index](doc/README.md):** every page, grouped as below.
- **[Guide](doc/README.md#guide):** what each page shows and does.
- **[Reference](doc/README.md#reference):** sheet tabs, conventions, design system, site map.
- **[Development](doc/README.md#development):** setup, configuration, architecture, data access, security, versioning, deployment.
- **[Changelog](doc/changelog.md):** every commit with its version.

## License

All rights reserved. See [LICENSE.md](LICENSE.md), shown on the site at `/copyright/`.
