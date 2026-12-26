# Chrome Web Store Listing — Modern PR Reviewer

## Store Metadata

- **Name:** Modern PR Reviewer
- **Version:** 0.2.0
- **Category:** Developer Tools
- **Languages:** English, Simplified Chinese (`zh_CN`)

## Short Description (<= 132 chars)

Chapter-grouped PR reading drawer, file guides, concept groups, and selection Explain / Copy Prompt for ADO, GitHub, GitLab & Bitbucket.

## Detailed Description

Modern PR Reviewer turns large Pull Requests into a structured, chapter-by-chapter reading guide without leaving your browser.

**Key features**
- **Chapter-grouped reading drawer:** Organizes changed files into logical behavior chapters with 1-sentence summaries, key-file star markers, and persistent read-progress checkboxes.
- **Incremental iteration compare (Azure DevOps):** Switch between full PR changes and changes since the previous iteration.
- **On-demand file guides & symbol jump:** Click `i` on any file for a concise 2–3 bullet diff guide, and click any backticked symbol to jump directly to it in the diff (including off-screen lines in Azure DevOps Monaco editors).
- **Concepts tab:** Extracts and groups core functionality, key algorithms (when present), and domain concepts introduced or modified in the PR.
- **Selection Explain & Copy Prompt:** Highlight code or text on any supported Pull Request page to explain it in context, copy a structured prompt with repo/branch metadata, or trigger the host PR page's native inline comment button.
- **Flexible model setup:** Connect any OpenAI-compatible model endpoint (cloud or local gateway) in Settings.

## Permission Justifications

- **`storage`:** Stores user preferences (language, endpoint, API key, model, reasoning effort, diff limits), per-PR read progress, and bounded local caches in `chrome.storage.local`.
- **`tabs`:** Used in development builds to reload open PR tabs after a local rebuild.
- **`alarms`:** Used in development builds to check for local rebuilds.
- **`scripting`:** Injects narrow, on-demand `MAIN`-world helpers on Azure DevOps Monaco diff views to read editor selections and scroll to off-screen symbol matches.
- **Host permissions (`http://*/*`, `https://*/*`):** Supports self-hosted GitLab, Bitbucket Server/Data Center, and GitHub Enterprise Pull Request pages, plus user-configured local or remote OpenAI-compatible endpoints.

## Privacy Practices

- Does **not** collect, sell, or transmit telemetry or personal data to the extension author.
- API keys are stored only in `chrome.storage.local`.
- Code diffs and selected text are transmitted only to the OpenAI-compatible endpoint URL configured by the user in Settings.

## Store Assets Checklist

- [x] Extension icons (`public/icons/icon-{16,32,48,128}.png`)
- [ ] Promotional screenshots (1280x800) showing the PR drawer, file explanation, concepts tab, and selection Explain popover
- [ ] Small promo tile (440x280)
