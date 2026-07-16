# Quick Highlights (Chrome Extension)

A minimal, elegant text highlight saver Chrome extension. Select text on any web page and instantly save it to a GitHub repository as Markdown notes, automatically grouped by domain name and page title.

---

## Features

- **Quick Save**: Highlight text and press `Alt + S` or right-click to choose **"Save highlight to GitHub"**.
- **Auto-organization**: Saves files in the repo structure `notes/<domain>/<page-title>.md`.
- **Timestamps**: Each entry is appended with a local timestamp.
- **Direct Navigation**: A floating toast notifies you of success and provides a link to open the note file directly on GitHub.
- **Options Config**: Full options page to set your PAT (Personal Access Token), Repo, Owner, and Branch.

---

## Installation (Developer Mode)

1. Clone or download this repository.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (toggle switch on the top right).
4. Click **"Load unpacked"** on the top left.
5. Select the **`reading.highlights`** folder from your local directory.

---

## Configuration

1. Create a GitHub repository (private is recommended). Make sure a default branch exists (e.g. `main`).
2. Generate a Personal Access Token (PAT) on GitHub:
   * **Fine-grained token**: Set repository permissions for **Contents** to **Read and Write**.
   * **Classic token**: Check the `repo` scope.
3. Open the extension Options page (click Details under the extension in `chrome://extensions`, then click *Extension options*).
4. Enter the required details:
   - **Token**: Your GitHub PAT.
   - **Owner**: Your GitHub username.
   - **Repo**: The repository name (e.g., `reading.highlights`).
   - **Branch**: Default is `main`.
   - **Root Folder**: Directory in the repo to store notes (default is `notes`).
   - Optional custom Committer name, email, and commit message prefix.

---

## File Format

Highlights are saved in the following format:
```markdown
# <Page Title>
Source: <URL>

- [YYYY-MM-DD HH:mm] "Extracted selection..."
```

---

## Git Workflow & Best Practices

1. **Branch Names**: Create feature branches like `feature/ui-enhancements` or `bugfix/auth-token`.
2. **Conventional Commits**:
   - `feat: ...` — for new features.
   - `fix: ...` — for bug fixes.
   - `docs: ...` — for documentation additions/changes.
   - `chore: ...` — for repository configuration or tooling.
