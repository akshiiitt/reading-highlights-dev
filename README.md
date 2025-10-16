# Quick Highlights (Chrome Extension)

Minimal, elegant highlight saver. Select text on any page and save to a GitHub repository as Markdown, grouped by URL.

## Features
- Save selection via Alt+S or right-click context menu
- Stores to GitHub repo as `notes/<host>/<page-title>.md`
- Each entry is a bullet with local timestamp
- Popup links to the page's note file
- Options page to configure repo/token

## Install (developer)
1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click "Load unpacked" and select the `text-highlighter-extension/` folder.

## Configure
1. Create a repository (private recommended). Default branch should exist (e.g., `main`).
2. Create a PAT (Personal Access Token):
   - Prefer fine-grained token scoped to the repo with Contents: Read and Write
   - Or classic token with `repo` scope
3. Open the extension Options and fill:
   - Token, Owner, Repo, Branch (default `main`), Root Folder (default `notes`)
   - Optional: Commit name/email and commit message prefix

## Use
- Select text on any page
- Press Alt+S or right-click → "Save highlight to GitHub"
- A toast confirms and links to the Markdown file

## File format
```
# <Page Title>
Source: <URL>

- [YYYY-MM-DD HH:mm] "Extracted text…"
```

## Notes
- Works best on normal web pages (content scripts don't run on Chrome Web Store, chrome:// pages, etc.)
- For private repos, the popup link opens in GitHub where you must be logged in
- Deduplicates exact same line in the file

## Uninstall
- Remove the extension from `chrome://extensions`
- Your notes remain in your GitHub repo
