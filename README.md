<div align="center">
  <img src="public/icons/icon-128.png" width="72" height="72" alt="Modern PR Reviewer icon">
  <h1>Modern PR Reviewer</h1>
  <p><strong>Chapter-grouped Pull Request reading drawer, file guides, concepts, and selection Explain for your browser.</strong></p>
  <p>Chrome and Edge Manifest V3 extension for Azure DevOps, GitHub, GitLab (cloud &amp; self-hosted), and Bitbucket (cloud &amp; self-hosted).</p>
  <p>
    <a href="#quick-start">Quick Start</a> ·
    <a href="#features">Features</a> ·
    <a href="#supported-platforms">Supported Platforms</a> ·
    <a href="#privacy--permissions">Privacy &amp; Permissions</a> ·
    <a href="#developing">Developing</a>
  </p>
</div>

| Chapter-Grouped PR Reading Drawer | Selection Explain & Copy Prompt |
| :---: | :---: |
| ![Chapter-grouped PR reading drawer open beside a Pull Request diff](docs/assets/readme/drawer-chapters.png) | ![Selection floating toolbar and inline Explain popover over selected code](docs/assets/readme/selection-explain.png) |
| *Organize changed files into reading chapters with progress tracking* | *Select code on a PR page to explain it in context or copy a structured prompt* |

## Quick Start

1. Download the `modern-pr-reviewer-v*.zip` asset from the [latest release](https://github.com/ness001/modern-pr-reviewer/releases/latest) and extract it.
2. Open `edge://extensions` or `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Open a Pull Request or Merge Request on any supported host:
   - **Azure DevOps:** `https://dev.azure.com/<org>/<project>/_git/<repo>/pullrequest/<id>` or `https://<org>.visualstudio.com/.../_git/<repo>/pullrequest/<id>`
   - **GitHub / GitHub Enterprise:** `https://github.com/<owner>/<repo>/pull/<id>`
   - **GitLab (cloud & self-hosted):** `https://<host>/<group>/<repo>/-/merge_requests/<id>`
   - **Bitbucket (cloud & Server/DC):** `https://bitbucket.org/<workspace>/<repo>/pull-requests/<id>` or `https://<host>/projects/<PROJECT>/repos/<repo>/pull-requests/<id>`
5. Click the `⚙` icon in the drawer header — or click the extension toolbar icon on any page — to switch language (English / 简体中文) and configure your OpenAI-compatible model endpoint and API key.

## Features

### Chapter-Grouped PR Reading Drawer
Groups changed files into logical reading chapters with 1-sentence behavior summaries, key-file star markers (`★`), and per-file read progress checkboxes. On Azure DevOps PRs with multiple iterations, switch between **All changes** and **Since #N** incremental diffs.

![Chapter-grouped PR reading drawer showing chapters, summaries, star markers, and read progress](docs/assets/readme/drawer-chapters.png)

### On-Demand File Explanations & Symbol Jump
Click the `i` button beside any file in the drawer to generate a 2–3 bullet reading guide grounded in the file's diff. Click any backticked code symbol in a chapter summary, file guide, or concept card to jump directly to its declaration or usage in the diff (including off-screen lines in Azure DevOps Monaco diff editors).

![Expanded per-file reading guide with bulleted summary and clickable code symbols](docs/assets/readme/drawer-file-explain.png)

### Concept Groups
Open the **Concepts** tab in the drawer to extract the PR's core functionality, key algorithms (when present), and domain concepts, grouped by category.

![Concepts tab grouping core functionality, algorithms, and domain concepts](docs/assets/readme/drawer-concepts.png)

### Selection Explain, Copy Prompt & Inline Comment
Select code or technical text on any supported Pull Request page (including Monaco editors on Azure DevOps) to open a compact floating toolbar with **Explain**, **Copy prompt** (includes repository URL, branch, page URL, selection, and surrounding context), and **Comment** (triggers the host PR page's native inline comment button).

![Floating selection toolbar and Explain popover displaying a contextual explanation over PR diff code](docs/assets/readme/selection-explain.png)

### Bilingual UI & Flexible Model Settings
Switch between English and Simplified Chinese (`简体中文`), load models from any OpenAI-compatible endpoint (cloud or local gateway such as `127.0.0.1`), choose reasoning effort, configure request timeout, and optionally cap diff files and lines per file (ADO, GitHub, and GitLab; Bitbucket lists changed file paths only).

| English Settings | Simplified Chinese (`简体中文`) Settings |
| :---: | :---: |
| ![Settings page in English showing language toggle, API endpoint, model selector, and diff limits](docs/assets/readme/settings-en.png) | ![Settings page in Simplified Chinese showing localized labels and model configuration](docs/assets/readme/settings-zh.png) |

## Supported Platforms

| Platform | PR Drawer | Incremental Compare | File & Symbol Jump | Selection Explain / Copy Prompt |
| :--- | :--- | :--- | :--- | :--- |
| Azure DevOps (`dev.azure.com`, `*.visualstudio.com`) | Yes | Yes (iteration diffs) | Yes (incl. Monaco model jump) | Yes (incl. Monaco selection) |
| GitHub & GitHub Enterprise | Yes | No (full PR diff) | Yes (`/files` & `/changes`) | Yes |
| GitLab (cloud & self-hosted) | Yes | No (full MR diff) | Yes | Yes |
| Bitbucket (cloud & Server/DC) | Yes | No (full PR diff) | Yes | Yes |

## Privacy & Permissions

- **Broad host access (`http://*/*`, `https://*/*`):** Required so self-hosted GitLab / Bitbucket Server / GitHub Enterprise PR pages and user-configured local or remote OpenAI-compatible endpoints work without per-domain manual setup.
- **`scripting` (`MAIN` world):** Used only on Azure DevOps pages with Monaco editors to read the active editor selection (`READ_MONACO_SELECTION`) and jump to symbols in off-screen diff lines (`JUMP_MONACO_SYMBOL`).
- **Local storage (`storage`):** Settings (including your optional API key), read-progress checkboxes, and bounded PR caches stay in `chrome.storage.local` on your machine.
- **External network calls:** Changed file paths/diff lines (for chapters, concepts, and file explanations) and selected text with surrounding context (for Explain) are sent only to the OpenAI-compatible endpoint URL you configure in Settings.

## Developing

Want to build from source, run checks, or contribute? See [CONTRIBUTING.md](CONTRIBUTING.md).
