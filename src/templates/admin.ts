import {
  KATEX_HEAD_TAGS,
  SHARED_CLIENT_HELPERS,
  SHARED_THEME_CSS,
} from "./shared";

export function renderAdminPage(): string {
  return `<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Quiz Feed | Kelola Soal &amp; Peserta</title>
  ${KATEX_HEAD_TAGS}
  <style>
    ${SHARED_THEME_CSS}

    .app-shell {
      max-width: 1240px;
      margin: 0 auto;
      padding: clamp(14px, 2.5vw, 24px) 16px 48px;
    }

    .topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 16px;
      margin-bottom: 20px;
      border-bottom: 1px solid var(--border);
    }

    .topbar-left {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .topbar-left h1 {
      margin: 0;
      font-size: clamp(1.25rem, 2.2vw, 1.55rem);
      line-height: 1.2;
    }

    .topbar-sub {
      margin: 0;
      font-size: 0.9rem;
      color: var(--ink-muted);
    }

    .topbar-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .secret-group {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .secret-input {
      min-height: 44px;
      width: 210px;
      max-width: 100%;
      padding: 0 12px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface);
      color: var(--ink);
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.85rem;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .secret-input:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-soft);
      outline: none;
    }

    .btn {
      min-height: 44px;
      padding: 0 16px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      text-decoration: none;
      transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
    }

    .btn:hover:not(:disabled) {
      background: var(--surface-alt);
      border-color: var(--border-control);
    }

    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-ink);
      box-shadow: 0 1px 2px rgba(29, 78, 216, 0.2);
    }

    .btn-primary:hover:not(:disabled) {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
    }

    .btn-danger {
      color: var(--err);
      border-color: transparent;
      background: var(--err-bg);
    }

    .btn-danger:hover:not(:disabled) {
      border-color: var(--err-border);
    }

    .btn-sm {
      min-height: 40px;
      padding: 0 12px;
      font-size: 0.84rem;
    }

    .btn-icon {
      width: 40px;
      min-width: 40px;
      height: 40px;
      min-height: 40px;
      padding: 0;
      border-radius: 8px;
    }

    .btn-count {
      height: 40px;
      min-height: 40px;
      padding: 0 11px;
      border-radius: 8px;
      font-size: 0.84rem;
      background: var(--accent-soft);
      border-color: transparent;
      color: var(--accent);
    }

    .btn-count:hover:not(:disabled) {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-ink);
    }

    .icon-svg {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }

    .nav-tabs {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 4px;
      padding: 4px;
      border-radius: 10px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      margin-bottom: 22px;
    }

    .tab-btn {
      min-height: 40px;
      padding: 0 16px;
      border-radius: 7px;
      border: none;
      background: transparent;
      color: var(--ink-muted);
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
    }

    .tab-btn:hover {
      color: var(--ink);
    }

    .tab-btn[aria-selected="true"] {
      background: var(--surface);
      color: var(--ink);
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
    }

    .panel-hidden {
      display: none !important;
    }

    .workspace-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
      gap: 24px;
      align-items: start;
    }

    @media (max-width: 980px) {
      .workspace-grid {
        grid-template-columns: 1fr;
      }
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: clamp(18px, 3vw, 28px);
      box-shadow: var(--shadow-card);
      min-width: 0;
    }

    .card-title {
      margin: 0 0 18px;
      font-size: 1.12rem;
      font-weight: 700;
      letter-spacing: -0.01em;
    }

    .field {
      margin-bottom: 20px;
      min-width: 0;
    }

    .field-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    label {
      display: block;
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--ink);
      margin-bottom: 8px;
    }

    .field-header label {
      margin-bottom: 0;
    }

    .hint-text {
      font-size: 0.78rem;
      color: var(--ink-muted);
    }

    input[type="text"],
    input[type="url"],
    textarea,
    select {
      width: 100%;
      min-height: 44px;
      padding: 11px 14px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface);
      color: var(--ink);
      font-family: inherit;
      font-size: 0.94rem;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    input[type="text"]:hover,
    input[type="url"]:hover,
    textarea:hover,
    select:hover {
      border-color: var(--border-control);
    }

    input[type="text"]:focus,
    input[type="url"]:focus,
    textarea:focus,
    select:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-soft);
      outline: none;
    }

    textarea {
      resize: vertical;
      line-height: 1.55;
    }

    /* Category presets with Discord embed color swatches */
    .category-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 10px;
    }

    .cat-chip {
      min-height: 40px;
      padding: 0 14px;
      border-radius: 99px;
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--ink-muted);
      font-family: inherit;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .cat-chip:hover {
      color: var(--ink);
      border-color: var(--border-control);
    }

    .cat-chip[aria-pressed="true"] {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--ink);
    }

    .cat-dot {
      width: 9px;
      height: 9px;
      border-radius: 99px;
      flex-shrink: 0;
    }

    /* Compact sticky floating editor toolbar */
    .toolbar-box {
      position: sticky;
      top: 10px;
      z-index: 20;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: color-mix(in srgb, var(--surface) 92%, transparent);
      backdrop-filter: blur(8px);
      padding: 8px 10px;
      margin-bottom: 18px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.07);
    }

    .toolbar-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 6px;
      padding: 0 4px;
    }

    .toolbar-title {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--ink-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .toolbar-target {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.76rem;
      color: var(--accent);
      font-weight: 600;
    }

    .toolbar-main {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .tool-chip {
      min-height: 34px;
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--ink);
      font-family: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
      transition: background-color 0.12s ease, border-color 0.12s ease;
    }

    @media (max-width: 640px) {
      .toolbar-main {
        flex-wrap: nowrap;
        overflow-x: auto;
        padding-bottom: 4px;
      }
    }

    .tool-chip:hover {
      background: var(--surface-alt);
      border-color: var(--border);
    }

    .toolbar-more {
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    /* Modern clean option rows (single container, borderless inner input) */
    .options-stack {
      display: grid;
      gap: 10px;
    }

    .option-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 6px 4px 8px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
    }

    .option-row:hover {
      border-color: var(--border-control);
    }

    .option-row:focus-within {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-soft);
    }

    .option-row.is-key {
      border-color: var(--ok-border);
      background: var(--ok-bg);
    }

    .option-letter {
      width: 32px;
      height: 32px;
      border-radius: 7px;
      border: none;
      background: var(--surface-alt);
      color: var(--ink);
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.85rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .option-row.is-key .option-letter {
      background: var(--ok);
      color: #ffffff;
    }

    .option-row input {
      flex: 1;
      min-width: 0;
      border: none;
      background: transparent;
      min-height: 38px;
      padding: 6px 8px;
      box-shadow: none;
    }

    .option-row input:focus {
      outline: none;
      box-shadow: none;
    }

    .key-pick-btn {
      min-height: 36px;
      padding: 0 12px;
      border-radius: 7px;
      border: none;
      background: var(--surface-alt);
      color: var(--ink-muted);
      font-family: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 0.15s ease, color 0.15s ease;
    }

    .key-pick-btn:hover {
      color: var(--ink);
    }

    .option-row.is-key .key-pick-btn {
      background: var(--ok);
      color: #ffffff;
    }

    .score-pick-select {
      width: auto !important;
      min-width: 84px;
      min-height: 36px !important;
      padding: 4px 10px !important;
      border-radius: 7px;
      font-size: 0.82rem !important;
      font-weight: 700;
      flex-shrink: 0;
    }

    .edit-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      margin-bottom: 16px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--accent);
      background: var(--accent-soft);
      font-size: 0.88rem;
      font-weight: 600;
    }

    .grid-2-compact {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    @media (max-width: 640px) {
      .grid-2-compact {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 540px) {
      .option-row {
        flex-wrap: wrap;
        padding: 8px;
      }
      .option-row input {
        flex: 1 1 calc(100% - 46px);
      }
      .key-pick-btn {
        width: 100%;
      }
    }

    /* Drag & drop + Ctrl+V WebP dropzone */
    .dropzone {
      margin-top: 10px;
      padding: 16px;
      border: 1.5px dashed var(--border-control);
      border-radius: 10px;
      background: var(--surface-alt);
      text-align: center;
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }

    .dropzone:hover {
      border-color: var(--accent);
    }

    .dropzone.is-dragover {
      border-color: var(--accent);
      background: var(--accent-soft);
    }

    .dropzone-main {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--ink);
    }

    .dropzone-sub {
      font-size: 0.77rem;
      color: var(--ink-muted);
    }

    .url-disclosure {
      margin-top: 8px;
      font-size: 0.8rem;
      color: var(--ink-muted);
    }

    .url-disclosure summary {
      cursor: pointer;
      user-select: none;
      font-weight: 600;
      padding: 4px 0;
    }

    .url-fallback {
      margin-top: 6px;
    }

    .media-preview {
      margin-top: 8px;
      padding: 8px 10px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface);
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .media-preview.is-visible {
      display: flex;
    }

    .media-preview img {
      max-height: 84px;
      max-width: 200px;
      border-radius: 6px;
      object-fit: contain;
    }

    .status-box {
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 0.9rem;
      display: none;
      white-space: pre-wrap;
    }

    .status-box.ok {
      display: block;
      background: var(--ok-bg);
      border: 1px solid var(--ok-border);
      color: var(--ok);
    }

    .status-box.err {
      display: block;
      background: var(--err-bg);
      border: 1px solid var(--err-border);
      color: var(--err);
    }

    /* Sticky Preview Column */
    .preview-sticky {
      position: sticky;
      top: 16px;
    }

    @media (max-width: 980px) {
      .preview-sticky {
        position: static;
      }
    }

    .preview-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 4px;
      border-radius: 10px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      margin-bottom: 16px;
    }

    @media (max-width: 520px) {
      .preview-tabs {
        grid-template-columns: 1fr;
      }
    }

    .preview-tab {
      min-height: 38px;
      padding: 6px 8px;
      border-radius: 7px;
      border: none;
      background: transparent;
      color: var(--ink-muted);
      font-family: inherit;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
    }

    .preview-tab:hover {
      color: var(--ink);
    }

    .preview-tab[aria-pressed="true"] {
      background: var(--surface);
      color: var(--ink);
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
    }

    .discord-mock {
      background: #313338;
      color: #f2f3f5;
      border-radius: 8px;
      padding: 14px;
      font-size: 0.9rem;
    }

    .discord-embed {
      background: #2b2d31;
      border-left: 4px solid #2563eb;
      border-radius: 4px;
      padding: 12px 14px;
    }

    .discord-title {
      font-size: 1rem;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 8px;
    }

    .discord-desc {
      white-space: pre-wrap;
      word-break: break-word;
      color: #dbdee1;
      margin-bottom: 10px;
      font-size: 0.88rem;
      line-height: 1.5;
    }

    .discord-fields {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 10px;
      font-size: 0.82rem;
    }

    .discord-field-name {
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 2px;
    }

    .discord-field-val {
      color: #dbdee1;
    }

    .discord-img {
      max-width: 100%;
      max-height: 210px;
      border-radius: 4px;
      margin-bottom: 10px;
      display: none;
    }

    .discord-img.is-visible {
      display: block;
    }

    .discord-footer {
      font-size: 0.76rem;
      color: #b5bac1;
      border-top: 1px solid #3f4147;
      padding-top: 8px;
    }

    .discord-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }

    .discord-btn {
      background: #4e5058;
      color: #ffffff;
      padding: 6px 14px;
      border-radius: 4px;
      font-size: 0.84rem;
      font-weight: 600;
    }

    .discord-link-btn {
      background: #4e5058;
      color: #ffffff;
      padding: 7px 14px;
      border-radius: 4px;
      font-size: 0.84rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .batch-details {
      margin-top: 16px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 12px 14px;
      background: var(--surface-alt);
    }

    .batch-details summary {
      cursor: pointer;
      font-weight: 600;
      font-size: 0.92rem;
    }

    .manage-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }

    .table-wrap {
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
    }

    table {
      width: 100%;
      border-collapse: collapse;
      min-width: 680px;
      font-size: 0.9rem;
    }

    th, td {
      text-align: left;
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }

    th {
      background: var(--surface-alt);
      font-weight: 700;
      font-size: 0.82rem;
      color: var(--ink-muted);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    tr:last-child td {
      border-bottom: none;
    }

    .row-actions {
      display: inline-flex;
      flex-wrap: nowrap;
      align-items: center;
      gap: 6px;
    }

    .state-banner {
      padding: 24px;
      border: 1px dashed var(--border-control);
      border-radius: var(--radius-sm);
      text-align: center;
    }

    .state-banner p {
      margin: 0 0 12px;
      color: var(--ink-muted);
    }

    .votes-drawer {
      margin-top: 20px;
    }

    .dist-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 14px;
    }

    .dist-chip {
      padding: 6px 12px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface-alt);
      font-size: 0.85rem;
      font-weight: 600;
    }

    .status-text-ok {
      color: var(--ok);
      font-weight: 700;
    }

    .status-text-err {
      color: var(--err);
      font-weight: 700;
    }

    .mono {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.82rem;
      color: var(--ink-muted);
    }
  </style>
</head>
<body>
  <div class="app-shell">
    <header class="topbar">
      <div class="topbar-left">
        <h1>Quiz Feed Admin</h1>
        <p class="topbar-sub">Buat soal dengan rumus dan gambar, pratinjau tampilan Discord, serta pantau peserta yang menjawab.</p>
      </div>

      <div class="topbar-controls">
        <div class="secret-group">
          <label for="adminSecret" class="sr-only">ADMIN_SECRET</label>
          <input id="adminSecret" class="secret-input" type="password" placeholder="Masukkan ADMIN_SECRET" autocomplete="current-password" />
          <button id="toggleSecretBtn" class="btn btn-icon" type="button" title="Tampilkan ADMIN_SECRET" aria-label="Tampilkan ADMIN_SECRET">
            <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
        <button id="themeToggle" class="btn btn-icon" type="button" data-icon-only="true" title="Mode Gelap" aria-label="Mode Gelap"></button>
      </div>
    </header>

    <nav class="nav-tabs" role="tablist" aria-label="Navigasi panel admin">
      <button id="tabCreate" class="tab-btn" type="button" role="tab" aria-selected="true" aria-controls="panelCreate">
        <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        Buat &amp; Kirim Soal
      </button>
      <button id="tabManage" class="tab-btn" type="button" role="tab" aria-selected="false" aria-controls="panelManage">
        <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        Daftar Soal &amp; Peserta
      </button>
      <button id="tabLeaderboard" class="tab-btn" type="button" role="tab" aria-selected="false" aria-controls="panelLeaderboard">
        <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
        Leaderboard &amp; Bot
      </button>
    </nav>

    <section id="panelCreate" role="tabpanel" aria-labelledby="tabCreate">
      <div class="workspace-grid">
        <div class="card">
          <h2 id="editorHeading" class="card-title">Editor Soal Baru</h2>
          <div id="editModeBanner" class="edit-banner panel-hidden">
            <span id="editModeText">Mengedit soal</span>
            <button id="cancelEditBtn" class="btn btn-sm" type="button">Batal Edit</button>
          </div>
          <form id="quizForm">
            <div class="field">
              <label>Kategori Soal &amp; Warna Embed Discord</label>
              <div class="category-row" role="group" aria-label="Preset kategori soal">
                <button class="cat-chip" type="button" data-cat="TIU" aria-pressed="true">
                  <span class="cat-dot" style="background:#2563EB;"></span>TIU / Deret (Biru)
                </button>
                <button class="cat-chip" type="button" data-cat="TWK" aria-pressed="false">
                  <span class="cat-dot" style="background:#16A34A;"></span>TWK (Hijau)
                </button>
                <button class="cat-chip" type="button" data-cat="TKP" aria-pressed="false">
                  <span class="cat-dot" style="background:#EAB308;"></span>TKP (Kuning)
                </button>
                <button class="cat-chip" type="button" data-cat="Umum" aria-pressed="false">
                  <span class="cat-dot" style="background:#0891B2;"></span>Umum (Teal)
                </button>
              </div>
              <div class="grid-2-compact">
                <input id="category" type="text" value="TIU" placeholder="Atau ketik detail topik, misal: TIU - Deret Angka" />
                <select id="questionTypeSelect" aria-label="Mode penilaian soal">
                  <option value="standard">Penilaian Standar (Benar +5 / Salah 0)</option>
                  <option value="tkp">Penilaian TKP (Skala Poin 1 sampai 5)</option>
                </select>
              </div>
            </div>

            <div class="toolbar-box" aria-label="Alat bantu format dan simbol matematika">
              <div class="toolbar-head">
                <span class="toolbar-title">Format &amp; Simbol Matematika</span>
                <span id="activeTargetLabel" class="toolbar-target">Target: Pertanyaan</span>
              </div>
              <div class="toolbar-main">
                <button class="tool-chip" type="button" data-wrap="**" data-wrap-end="**"><strong>B</strong> Tebal</button>
                <button class="tool-chip" type="button" data-wrap="*" data-wrap-end="*"><em>I</em> Miring</button>
                <button class="tool-chip" type="button" data-wrap="<u>" data-wrap-end="</u>"><u>U</u> Garis Bawah</button>
                <button class="tool-chip" type="button" data-snippet="$\\frac{a}{b}$">Pecahan</button>
                <button class="tool-chip" type="button" data-snippet="^2">Pangkat ^2</button>
                <button class="tool-chip" type="button" data-snippet="$\\sqrt{x}$">Akar √</button>
                <button class="tool-chip" type="button" data-snippet="\\n[langkah]\\n36 ÷ 3 = 12\\n= 12\\n[/langkah]\\n">Langkah (=)</button>
                <button class="tool-chip" type="button" data-snippet="\\n| Kolom 1 | Kolom 2 |\\n| --- | --- |\\n| Isi 1 | Isi 2 |\\n">Tabel</button>
                <button class="tool-chip" type="button" data-snippet="\\n$$\\frac{a}{b} = c$$\\n">Kotak Rumus</button>
                <button class="tool-chip" type="button" data-snippet="\\n> **Catatan:** ">Catatan (&gt;)</button>
                <button id="toggleMoreSymbols" class="tool-chip" type="button" aria-expanded="false">Simbol Lainnya ▾</button>
              </div>
              <div id="moreSymbolsPane" class="toolbar-more panel-hidden">
                <button class="tool-chip" type="button" data-snippet="^3">x³</button>
                <button class="tool-chip" type="button" data-snippet="^n">xⁿ</button>
                <button class="tool-chip" type="button" data-snippet="½">½</button>
                <button class="tool-chip" type="button" data-snippet="¼">¼</button>
                <button class="tool-chip" type="button" data-snippet="¾">¾</button>
                <button class="tool-chip" type="button" data-snippet="×">×</button>
                <button class="tool-chip" type="button" data-snippet="÷">÷</button>
                <button class="tool-chip" type="button" data-snippet="±">±</button>
                <button class="tool-chip" type="button" data-snippet="≠">≠</button>
                <button class="tool-chip" type="button" data-snippet="≤">≤</button>
                <button class="tool-chip" type="button" data-snippet="≥">≥</button>
                <button class="tool-chip" type="button" data-snippet="≈">≈</button>
                <button class="tool-chip" type="button" data-snippet="→">→</button>
                <button class="tool-chip" type="button" data-snippet="⇒">⇒</button>
                <button class="tool-chip" type="button" data-snippet="∴">∴</button>
                <button class="tool-chip" type="button" data-snippet="π">π</button>
              </div>
            </div>

            <div class="field">
              <div class="field-header">
                <label for="question">Teks Soal *</label>
                <span class="hint-text">Klik field lalu pakai tombol simbol di atas</span>
              </div>
              <textarea id="question" rows="3" required placeholder="Contoh: Jika 36 ÷ 3 × 2^3 - 4^2 = ..."></textarea>

              <div id="questionDropzone" class="dropzone" tabindex="0" role="button" aria-label="Upload atau tempel gambar soal">
                <div class="dropzone-main">
                  <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                  <span>Tarik &amp; lepas gambar soal, klik untuk pilih, atau fokus lalu Ctrl+V</span>
                </div>
                <span class="dropzone-sub">Otomatis dikompres ke WebP hemat ukuran (maks. 750 KB)</span>
              </div>
              <input id="questionImageFile" class="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
              <details class="url-disclosure" id="questionUrlDisclosure">
                <summary>Atau tempel URL gambar soal eksternal</summary>
                <div class="url-fallback">
                  <input id="questionImageUrl" type="text" placeholder="https://... atau /media/..." />
                </div>
              </details>
              <div id="questionImagePreview" class="media-preview">
                <img id="questionImageThumb" src="" alt="Preview gambar soal" />
                <button id="clearQuestionImage" class="btn btn-sm" type="button">Hapus Gambar</button>
              </div>
            </div>

            <div class="field">
              <label id="optionsLabel">Pilihan Jawaban (A sampai E) &amp; Kunci Jawaban *</label>
              <div class="options-stack" id="optionsStack">
                <div class="option-row is-key" data-opt="A">
                  <span class="option-letter">A</span>
                  <input id="option_a" type="text" required placeholder="Isi opsi A" />
                  <button class="key-pick-btn" type="button" data-pick="A">✓ Kunci</button>
                  <select class="score-pick-select panel-hidden" data-score-opt="A" aria-label="Skor TKP opsi A">
                    <option value="5" selected>5 poin</option><option value="4">4 poin</option><option value="3">3 poin</option><option value="2">2 poin</option><option value="1">1 poin</option>
                  </select>
                </div>
                <div class="option-row" data-opt="B">
                  <span class="option-letter">B</span>
                  <input id="option_b" type="text" required placeholder="Isi opsi B" />
                  <button class="key-pick-btn" type="button" data-pick="B">Pilih Kunci</button>
                  <select class="score-pick-select panel-hidden" data-score-opt="B" aria-label="Skor TKP opsi B">
                    <option value="5">5 poin</option><option value="4" selected>4 poin</option><option value="3">3 poin</option><option value="2">2 poin</option><option value="1">1 poin</option>
                  </select>
                </div>
                <div class="option-row" data-opt="C">
                  <span class="option-letter">C</span>
                  <input id="option_c" type="text" required placeholder="Isi opsi C" />
                  <button class="key-pick-btn" type="button" data-pick="C">Pilih Kunci</button>
                  <select class="score-pick-select panel-hidden" data-score-opt="C" aria-label="Skor TKP opsi C">
                    <option value="5">5 poin</option><option value="4">4 poin</option><option value="3" selected>3 poin</option><option value="2">2 poin</option><option value="1">1 poin</option>
                  </select>
                </div>
                <div class="option-row" data-opt="D">
                  <span class="option-letter">D</span>
                  <input id="option_d" type="text" required placeholder="Isi opsi D" />
                  <button class="key-pick-btn" type="button" data-pick="D">Pilih Kunci</button>
                  <select class="score-pick-select panel-hidden" data-score-opt="D" aria-label="Skor TKP opsi D">
                    <option value="5">5 poin</option><option value="4">4 poin</option><option value="3">3 poin</option><option value="2" selected>2 poin</option><option value="1">1 poin</option>
                  </select>
                </div>
                <div class="option-row" data-opt="E">
                  <span class="option-letter">E</span>
                  <input id="option_e" type="text" placeholder="Isi opsi E (kosongkan jika hanya A-D)" />
                  <button class="key-pick-btn" type="button" data-pick="E">Pilih Kunci</button>
                  <select class="score-pick-select panel-hidden" data-score-opt="E" aria-label="Skor TKP opsi E">
                    <option value="5">5 poin</option><option value="4">4 poin</option><option value="3">3 poin</option><option value="2">2 poin</option><option value="1" selected>1 poin</option>
                  </select>
                </div>
              </div>
              <input id="correct_option" type="hidden" value="A" />
            </div>

            <div class="field">
              <div class="field-header">
                <label for="explanation">Pembahasan Lengkap *</label>
                <span class="hint-text">Gunakan [langkah] untuk tanda = sejajar</span>
              </div>
              <textarea id="explanation" rows="6" required placeholder="Tulis langkah pembahasan. Bisa memakai [langkah] ... [/langkah], $...$, atau > Catatan."></textarea>

              <div id="explanationDropzone" class="dropzone" tabindex="0" role="button" aria-label="Upload atau tempel gambar pembahasan">
                <div class="dropzone-main">
                  <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                  <span>Tarik &amp; lepas gambar pembahasan, klik untuk pilih, atau fokus lalu Ctrl+V</span>
                </div>
                <span class="dropzone-sub">Otomatis dikompres ke WebP hemat ukuran (maks. 750 KB)</span>
              </div>
              <input id="explanationImageFile" class="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
              <details class="url-disclosure" id="explanationUrlDisclosure">
                <summary>Atau tempel URL gambar pembahasan eksternal</summary>
                <div class="url-fallback">
                  <input id="explanationImageUrl" type="text" placeholder="https://... atau /media/..." />
                </div>
              </details>
              <div id="explanationImagePreview" class="media-preview">
                <img id="explanationImageThumb" src="" alt="Preview gambar pembahasan" />
                <button id="clearExplanationImage" class="btn btn-sm" type="button">Hapus Gambar</button>
              </div>
            </div>

            <div class="grid-2-compact field">
              <div>
                <div class="field-header">
                  <label for="mentionSelect">Notifikasi Discord</label>
                </div>
                <select id="mentionSelect">
                  <option value="none">Tanpa Ping Notifikasi</option>
                  <option value="everyone">@everyone (Semua member)</option>
                  <option value="here">@here (Yang sedang online)</option>
                  <option value="role">Role Khusus (Role ID / secret)</option>
                </select>
                <div id="mentionRoleIdWrap" class="url-fallback panel-hidden">
                  <input id="mentionRoleId" type="text" placeholder="Role ID angka (opsional jika sudah set secret)" />
                </div>
              </div>
              <div>
                <div class="field-header">
                  <label for="durationSelect">Tutup Otomatis &amp; Rekap</label>
                </div>
                <select id="durationSelect">
                  <option value="">Tanpa Batas Waktu</option>
                  <option value="1">1 Jam dari sekarang</option>
                  <option value="6">6 Jam dari sekarang</option>
                  <option value="12">12 Jam dari sekarang</option>
                  <option value="24">24 Jam dari sekarang</option>
                  <option value="48">48 Jam dari sekarang</option>
                  <option value="72">72 Jam dari sekarang</option>
                  <option value="keep" class="panel-hidden" id="durationKeepOpt">Pertahankan jadwal lama</option>
                </select>
              </div>
            </div>

            <button id="submitBtn" class="btn btn-primary" style="width:100%;" type="submit">Simpan &amp; Kirim ke Discord</button>
            <div id="formStatus" class="status-box" role="status" aria-live="polite"></div>
          </form>

          <details class="batch-details">
            <summary>Import Batch JSON (unggah banyak soal sekaligus)</summary>
            <div class="field" style="margin-top:12px;">
              <label for="batchJson">Paste array JSON soal (format sama dengan questions.json)</label>
              <textarea id="batchJson" rows="5" placeholder='[{"category":"TIU","question":"...","option_a":"...","option_b":"...","option_c":"...","option_d":"...","correct_option":"A","explanation":"..."}]'></textarea>
            </div>
            <button id="batchSubmitBtn" class="btn" type="button">Upload Batch JSON</button>
            <div id="batchStatus" class="status-box" role="status" aria-live="polite"></div>
          </details>
        </div>

        <aside class="card preview-sticky" aria-label="Pratinjau langsung">
          <div class="preview-tabs">
            <button id="prevTabDiscord" class="preview-tab" type="button" aria-pressed="true">Embed Discord</button>
            <button id="prevTabDiscordReply" class="preview-tab" type="button" aria-pressed="false">Balasan Discord</button>
            <button id="prevTabWeb" class="preview-tab" type="button" aria-pressed="false">Halaman Web</button>
          </div>

          <div id="previewDiscordPane">
            <div class="discord-mock">
              <div id="prevDiscPing" class="panel-hidden" style="margin-bottom:8px;font-size:0.88rem;color:#dbdee1;"></div>
              <div id="prevDiscEmbed" class="discord-embed">
                <div id="prevDiscTitle" class="discord-title">Latihan Soal · TIU</div>
                <div id="prevDiscDesc" class="discord-desc"></div>
                <img id="prevDiscImg" class="discord-img" src="" alt="Preview gambar embed Discord" />
                <div id="prevDiscStats1">
                  <div class="discord-fields">
                    <div>
                      <div class="discord-field-name">Statistik Jawaban</div>
                      <div class="discord-field-val">▱▱▱▱▱▱▱▱▱▱<br/>Benar <strong>0%</strong> · Salah <strong>0%</strong></div>
                    </div>
                    <div>
                      <div class="discord-field-name">Partisipasi</div>
                      <div class="discord-field-val"><strong>0</strong> peserta<br/>Status: <strong>Terbuka</strong></div>
                    </div>
                  </div>
                  <div class="discord-footer">📊 Benar: 0% | Salah: 0% (0 peserta)</div>
                </div>
              </div>
              <div id="prevDiscEmbed2" class="discord-embed panel-hidden" style="margin-top:6px;">
                <div id="prevDiscDesc2" class="discord-desc"></div>
                <div class="discord-fields">
                  <div>
                    <div class="discord-field-name">Statistik Jawaban</div>
                    <div class="discord-field-val">▱▱▱▱▱▱▱▱▱▱<br/>Benar <strong>0%</strong> · Salah <strong>0%</strong></div>
                  </div>
                  <div>
                    <div class="discord-field-name">Partisipasi</div>
                    <div class="discord-field-val"><strong>0</strong> peserta<br/>Status: <strong>Terbuka</strong></div>
                  </div>
                </div>
                <div class="discord-footer">📊 Benar: 0% | Salah: 0% (0 peserta)</div>
              </div>
              <div id="prevDiscButtons" class="discord-buttons"></div>
            </div>
          </div>

          <div id="previewDiscordReplyPane" class="panel-hidden">
            <div class="discord-mock">
              <div class="discord-embed" style="border-left-color:#16a34a;">
                <div id="prevReplyTitle" class="discord-title">Jawaban Benar (Opsi A)</div>
                <div id="prevReplyDesc" class="discord-desc"></div>
                <img id="prevReplyImg" class="discord-img" src="" alt="Preview gambar pembahasan Discord" />
                <div class="discord-footer">Untuk tampilan pecahan, rumus KaTeX, dan gambar lebih lega, buka halaman pembahasan di bawah.</div>
              </div>
              <div class="discord-buttons">
                <span class="discord-link-btn">Buka Pembahasan &amp; Rumus ↗</span>
              </div>
            </div>
          </div>

          <div id="previewWebPane" class="panel-hidden">
            <p class="topbar-sub" id="prevWebMeta" style="margin-bottom:10px;">TIU · Kunci: Opsi A</p>
            <div id="prevWebQuestion" class="rich-prose" style="font-weight:600;margin-bottom:10px;"></div>
            <img id="prevWebQuestionImg" src="" alt="Preview gambar soal" style="display:none;max-width:100%;border-radius:6px;margin-bottom:12px;" />
            <div id="prevWebOptions" style="font-size:0.9rem;margin-bottom:14px;"></div>
            <div style="border-top:1px solid var(--border);padding-top:12px;">
              <strong style="font-size:0.9rem;">Pembahasan Lengkap</strong>
              <div id="prevWebExplanation" class="rich-prose" style="margin-top:6px;"></div>
              <img id="prevWebExplanationImg" src="" alt="Preview gambar pembahasan" style="display:none;max-width:100%;border-radius:6px;margin-top:10px;" />
            </div>
          </div>
        </aside>
      </div>
    </section>

    <section id="panelManage" class="panel-hidden" role="tabpanel" aria-labelledby="tabManage">
      <div class="card">
        <div class="manage-toolbar">
          <div>
            <h2 class="card-title" style="margin-bottom:2px;">Daftar Soal &amp; Siapa yang Sudah Menjawab</h2>
            <p class="topbar-sub">Klik tombol <strong>Lihat Peserta</strong> pada salah satu soal untuk melihat nama akun Discord, pilihan, dan status benar/salah.</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <button id="refreshQuestionsBtn" class="btn btn-sm" type="button" title="Muat Ulang Data">
              <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
              Muat Ulang
            </button>
            <button id="resetAllBtn" class="btn btn-sm btn-danger" type="button" title="Hapus semua soal, leaderboard, dan pesan di Discord">
              <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              Reset Semua
            </button>
          </div>
        </div>

        <div id="manageState" class="state-banner">
          <p>Isi ADMIN_SECRET di kanan atas lalu klik Muat Daftar Soal untuk melihat siapa saja yang sudah menjawab.</p>
          <button id="loadQuestionsCta" class="btn btn-primary" type="button">Muat Daftar Soal</button>
        </div>

        <div id="questionsTableWrap" class="table-wrap panel-hidden">
          <table>
            <thead>
              <tr>
                <th>Soal</th>
                <th>Kategori</th>
                <th>Partisipasi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="questionsTbody"></tbody>
          </table>
        </div>
      </div>

      <div id="votesDrawer" class="card votes-drawer panel-hidden" tabindex="-1">
        <div class="manage-toolbar">
          <div>
            <h3 id="votesTitle" class="card-title" style="margin-bottom:2px;">Peserta Soal</h3>
            <p id="votesSub" class="topbar-sub"></p>
          </div>
          <button id="closeVotesBtn" class="btn btn-icon" type="button" title="Tutup Panel (Esc)" aria-label="Tutup Panel">
            <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div id="votesDist" class="dist-row"></div>
        <div id="votesState" class="state-banner panel-hidden"></div>

        <div id="votesTableWrap" class="table-wrap panel-hidden">
          <table>
            <thead>
              <tr>
                <th>Peserta Discord</th>
                <th>Pilihan</th>
                <th>Status &amp; Poin</th>
                <th>Waktu Jawab (UTC)</th>
              </tr>
            </thead>
            <tbody id="votesTbody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="panelLeaderboard" class="panel-hidden" role="tabpanel" aria-labelledby="tabLeaderboard">
      <div class="workspace-grid">
        <div class="card">
          <div class="manage-toolbar">
            <div>
              <h2 class="card-title" style="margin-bottom:2px;">Leaderboard Peserta</h2>
              <p class="topbar-sub">Peringkat berdasarkan akumulasi poin SKD (TIU/TWK benar = +5, TKP = 1–5 poin).</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <select id="leaderboardPeriod" style="width:auto;min-height:40px;padding:6px 12px;" aria-label="Periode leaderboard">
                <option value="semua">Semua Waktu</option>
                <option value="bulan">30 Hari Terakhir</option>
                <option value="minggu">7 Hari Terakhir</option>
              </select>
              <button id="refreshLeaderboardBtn" class="btn btn-sm" type="button">Muat Ulang</button>
            </div>
          </div>

          <div id="leaderboardState" class="state-banner">
            <p>Isi ADMIN_SECRET di atas lalu klik Muat Leaderboard.</p>
            <button id="loadLeaderboardCta" class="btn btn-primary" type="button">Muat Leaderboard</button>
          </div>

          <div id="leaderboardTableWrap" class="table-wrap panel-hidden">
            <table>
              <thead>
                <tr>
                  <th>Peringkat</th>
                  <th>Peserta Discord</th>
                  <th>Total Poin</th>
                  <th>Tepat / Skor 5</th>
                  <th>Dijawab</th>
                </tr>
              </thead>
              <tbody id="leaderboardTbody"></tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">Slash Command Discord</h2>
          <p class="topbar-sub" style="margin-bottom:14px;">Daftarkan perintah <code>/leaderboard</code> dan <code>/skor</code> agar peserta dapat melihat klasemen dan statistik pribadi langsung di Discord.</p>
          <button id="registerCommandsBtn" class="btn btn-primary" style="width:100%;" type="button">Daftarkan / Perbarui Slash Commands</button>
          <div id="registerCommandsStatus" class="status-box" role="status" aria-live="polite"></div>
        </div>
      </div>
    </section>
  </div>

  <script>
    ${SHARED_CLIENT_HELPERS}

    document.addEventListener("DOMContentLoaded", function () {
      initThemeToggle("themeToggle");

      var secretInput = document.getElementById("adminSecret");
      var savedSecret = sessionStorage.getItem("quiz_admin_secret") || "";
      if (savedSecret) secretInput.value = savedSecret;
      secretInput.addEventListener("input", function () {
        sessionStorage.setItem("quiz_admin_secret", secretInput.value.trim());
      });

      var eyeOpenSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
      var eyeOffSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

      document.getElementById("toggleSecretBtn").addEventListener("click", function () {
        var isHidden = secretInput.type === "password";
        secretInput.type = isHidden ? "text" : "password";
        this.innerHTML = isHidden ? eyeOffSvg : eyeOpenSvg;
        var label = isHidden ? "Sembunyikan ADMIN_SECRET" : "Tampilkan ADMIN_SECRET";
        this.setAttribute("title", label);
        this.setAttribute("aria-label", label);
      });

      function getSecret() {
        return secretInput.value.trim();
      }

      // Main tabs
      var tabCreate = document.getElementById("tabCreate");
      var tabManage = document.getElementById("tabManage");
      var tabLeaderboard = document.getElementById("tabLeaderboard");
      var panelCreate = document.getElementById("panelCreate");
      var panelManage = document.getElementById("panelManage");
      var panelLeaderboard = document.getElementById("panelLeaderboard");

      function switchMainTab(target) {
        tabCreate.setAttribute("aria-selected", target === "create" ? "true" : "false");
        tabManage.setAttribute("aria-selected", target === "manage" ? "true" : "false");
        tabLeaderboard.setAttribute("aria-selected", target === "leaderboard" ? "true" : "false");
        panelCreate.classList.toggle("panel-hidden", target !== "create");
        panelManage.classList.toggle("panel-hidden", target !== "manage");
        panelLeaderboard.classList.toggle("panel-hidden", target !== "leaderboard");
        if (target === "manage" && getSecret()) {
          loadQuestions();
        }
        if (target === "leaderboard" && getSecret()) {
          loadLeaderboard();
        }
      }

      tabCreate.addEventListener("click", function () { switchMainTab("create"); });
      tabManage.addEventListener("click", function () { switchMainTab("manage"); });
      tabLeaderboard.addEventListener("click", function () { switchMainTab("leaderboard"); });

      // Preview tabs (3 views)
      var prevTabDiscord = document.getElementById("prevTabDiscord");
      var prevTabDiscordReply = document.getElementById("prevTabDiscordReply");
      var prevTabWeb = document.getElementById("prevTabWeb");
      var previewDiscordPane = document.getElementById("previewDiscordPane");
      var previewDiscordReplyPane = document.getElementById("previewDiscordReplyPane");
      var previewWebPane = document.getElementById("previewWebPane");

      function switchPreviewTab(which) {
        prevTabDiscord.setAttribute("aria-pressed", which === "discord" ? "true" : "false");
        prevTabDiscordReply.setAttribute("aria-pressed", which === "reply" ? "true" : "false");
        prevTabWeb.setAttribute("aria-pressed", which === "web" ? "true" : "false");
        previewDiscordPane.classList.toggle("panel-hidden", which !== "discord");
        previewDiscordReplyPane.classList.toggle("panel-hidden", which !== "reply");
        previewWebPane.classList.toggle("panel-hidden", which !== "web");
      }

      prevTabDiscord.addEventListener("click", function () { switchPreviewTab("discord"); });
      prevTabDiscordReply.addEventListener("click", function () { switchPreviewTab("reply"); });
      prevTabWeb.addEventListener("click", function () { switchPreviewTab("web"); });

      // Category preset chips + TKP mode sync
      var categoryInput = document.getElementById("category");
      var questionTypeSelect = document.getElementById("questionTypeSelect");
      var durationSelect = document.getElementById("durationSelect");
      var durationKeepOpt = document.getElementById("durationKeepOpt");
      var catChips = document.querySelectorAll(".cat-chip");
      function syncCatChips() {
        var val = categoryInput.value.trim().toLowerCase();
        catChips.forEach(function (chip) {
          var preset = chip.getAttribute("data-cat").toLowerCase();
          var active = val === preset || val.indexOf(preset) === 0;
          chip.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }
      catChips.forEach(function (chip) {
        chip.addEventListener("click", function () {
          var chosen = chip.getAttribute("data-cat") || "";
          categoryInput.value = chosen;
          if (chosen.toLowerCase() === "tkp") {
            questionTypeSelect.value = "tkp";
          } else {
            questionTypeSelect.value = "standard";
          }
          syncScoringMode();
          syncCatChips();
          updateLivePreview();
        });
      });
      categoryInput.addEventListener("input", syncCatChips);

      // Active-input toolbar tracking (Pertanyaan, Opsi A-E, Pembahasan)
      var activeFieldEl = document.getElementById("question");
      var activeTargetLabel = document.getElementById("activeTargetLabel");
      var fieldLabels = {
        question: "Pertanyaan",
        explanation: "Pembahasan",
        option_a: "Opsi A",
        option_b: "Opsi B",
        option_c: "Opsi C",
        option_d: "Opsi D",
        option_e: "Opsi E"
      };
      Object.keys(fieldLabels).forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        el.addEventListener("focus", function () {
          activeFieldEl = el;
          activeTargetLabel.textContent = "Target: " + fieldLabels[id];
        });
      });

      document.getElementById("toggleMoreSymbols").addEventListener("mousedown", function (e) {
        e.preventDefault();
      });

      document.getElementById("toggleMoreSymbols").addEventListener("click", function () {
        var pane = document.getElementById("moreSymbolsPane");
        var expanded = this.getAttribute("aria-expanded") === "true";
        this.setAttribute("aria-expanded", expanded ? "false" : "true");
        this.textContent = expanded ? "Simbol Lainnya ▾" : "Simbol Lainnya ▴";
        pane.classList.toggle("panel-hidden", expanded);
      });

      document.querySelectorAll(".tool-chip[data-snippet], .tool-chip[data-wrap]").forEach(function (btn) {
        btn.addEventListener("mousedown", function (e) {
          e.preventDefault();
        });
        btn.addEventListener("click", function () {
          var el = activeFieldEl || document.getElementById("question");
          var start = el.selectionStart || 0;
          var end = el.selectionEnd || 0;
          var wrap = btn.getAttribute("data-wrap");
          var wrapEnd = btn.getAttribute("data-wrap-end");
          var snippet = btn.getAttribute("data-snippet");
          var inserted = "";

          if (wrap) {
            var selected = el.value.slice(start, end) || "teks";
            inserted = wrap + selected + (wrapEnd || wrap);
          } else if (snippet) {
            inserted = snippet.replace(/\\\\n/g, "\\n");
          }

          el.value = el.value.slice(0, start) + inserted + el.value.slice(end);
          el.focus({ preventScroll: true });
          var cursor = start + inserted.length;
          el.setSelectionRange(cursor, cursor);
          updateLivePreview();
        });
      });

      // CAT-style inline Pilih Kunci / TKP 1-5 score selectors
      var hiddenCorrect = document.getElementById("correct_option");
      function getTkpScores() {
        var scores = {};
        document.querySelectorAll(".score-pick-select").forEach(function (sel) {
          scores[sel.getAttribute("data-score-opt")] = Number(sel.value) || 1;
        });
        return scores;
      }

      function syncScoringMode() {
        var isTkp = questionTypeSelect.value === "tkp";
        document.getElementById("optionsLabel").textContent = isTkp
          ? "Pilihan Jawaban (A sampai E) & Bobot Poin TKP (1–5) *"
          : "Pilihan Jawaban (A sampai E) & Kunci Jawaban *";

        var scores = getTkpScores();
        document.querySelectorAll(".option-row").forEach(function (row) {
          var opt = row.getAttribute("data-opt");
          var keyBtn = row.querySelector(".key-pick-btn");
          var scoreSel = row.querySelector(".score-pick-select");
          if (keyBtn) keyBtn.classList.toggle("panel-hidden", isTkp);
          if (scoreSel) scoreSel.classList.toggle("panel-hidden", !isTkp);
          var isKey = isTkp ? scores[opt] === 5 : opt === hiddenCorrect.value;
          row.classList.toggle("is-key", isKey);
        });
      }

      function setCorrectOption(letter) {
        hiddenCorrect.value = letter;
        document.querySelectorAll(".option-row").forEach(function (row) {
          var opt = row.getAttribute("data-opt");
          var isKey = opt === letter;
          if (questionTypeSelect.value !== "tkp") {
            row.classList.toggle("is-key", isKey);
          }
          var btn = row.querySelector(".key-pick-btn");
          if (btn) btn.textContent = isKey ? "✓ Kunci" : "Pilih Kunci";
        });
        updateLivePreview();
      }

      document.querySelectorAll(".key-pick-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          setCorrectOption(btn.getAttribute("data-pick") || "A");
        });
      });

      document.querySelectorAll(".score-pick-select").forEach(function (sel) {
        sel.addEventListener("change", function () {
          syncScoringMode();
          updateLivePreview();
        });
      });

      questionTypeSelect.addEventListener("change", function () {
        syncScoringMode();
        updateLivePreview();
      });
      durationSelect.addEventListener("change", updateLivePreview);
      syncScoringMode();

      function syncImagePreview(inputId, previewBoxId, thumbId) {
        var url = document.getElementById(inputId).value.trim();
        var box = document.getElementById(previewBoxId);
        var thumb = document.getElementById(thumbId);
        if (url) {
          thumb.src = url;
          box.classList.add("is-visible");
        } else {
          thumb.removeAttribute("src");
          box.classList.remove("is-visible");
        }
      }

      function updateLivePreview() {
        var cat = categoryInput.value.trim();
        var isTkp = questionTypeSelect.value === "tkp";
        var scores = getTkpScores();
        var q = document.getElementById("question").value.trim() || "Teks soal akan tampil di sini...";
        var qImg = document.getElementById("questionImageUrl").value.trim();
        var eImg = document.getElementById("explanationImageUrl").value.trim();
        var exp = document.getElementById("explanation").value.trim() || "Pembahasan lengkap akan tampil di sini...";
        var key = hiddenCorrect.value || "A";

        var opts = [
          { letter: "A", text: document.getElementById("option_a").value.trim() || "Opsi A" },
          { letter: "B", text: document.getElementById("option_b").value.trim() || "Opsi B" },
          { letter: "C", text: document.getElementById("option_c").value.trim() || "Opsi C" },
          { letter: "D", text: document.getElementById("option_d").value.trim() || "Opsi D" }
        ];
        var optE = document.getElementById("option_e").value.trim();
        if (optE) opts.push({ letter: "E", text: optE });

        if (isTkp) {
          var best = "A";
          opts.forEach(function (o) {
            if ((scores[o.letter] || 0) > (scores[best] || 0)) best = o.letter;
          });
          key = best;
        }

        // 1. Preview Embed Discord (Channel): 2 stacked embeds when question image exists
        var embedColor = getCategoryHexColor(cat);
        document.getElementById("prevDiscEmbed").style.borderLeftColor = embedColor;
        document.getElementById("prevDiscEmbed2").style.borderLeftColor = embedColor;
        document.getElementById("prevDiscTitle").textContent = cat ? "Latihan Soal · " + cat : "Latihan Soal";

        var optLines = opts.map(function (o) {
          return o.letter + "   " + formatDiscordPlainClient(o.text);
        });
        var discImg = document.getElementById("prevDiscImg");
        var discStats1 = document.getElementById("prevDiscStats1");
        var discEmbed2 = document.getElementById("prevDiscEmbed2");

        if (qImg) {
          document.getElementById("prevDiscDesc").textContent = formatDiscordPlainClient(q);
          discImg.src = qImg;
          discImg.classList.add("is-visible");
          discStats1.classList.add("panel-hidden");
          discEmbed2.classList.remove("panel-hidden");
          document.getElementById("prevDiscDesc2").textContent = "Pilihan Jawaban\\n" + optLines.join("\\n");
        } else {
          document.getElementById("prevDiscDesc").textContent = [formatDiscordPlainClient(q), ""].concat(optLines).join("\\n");
          discImg.classList.remove("is-visible");
          discStats1.classList.remove("panel-hidden");
          discEmbed2.classList.add("panel-hidden");
        }

        document.getElementById("prevDiscButtons").innerHTML = opts.map(function (o) {
          return '<span class="discord-btn">' + o.letter + "</span>";
        }).join("");

        // 2. Preview Balasan Pembahasan Discord (Ephemeral)
        if (isTkp) {
          var scoreStr = opts.map(function (o) { return o.letter + "(" + (scores[o.letter] || 1) + ")"; }).join(" · ");
          document.getElementById("prevReplyTitle").textContent = "Skor TKP Kamu: " + (scores[key] || 5) + "/5 (Opsi " + key + ")";
          document.getElementById("prevReplyDesc").textContent =
            "Pilihan kamu " + key + " bernilai " + (scores[key] || 5) + " poin.\\nOpsi poin tertinggi (5): " + key + " · Rincian poin: " + scoreStr + "\\n\\nPembahasan:\\n" + formatDiscordPlainClient(exp);
        } else {
          document.getElementById("prevReplyTitle").textContent = "Jawaban Benar · +5 Poin (Opsi " + key + ")";
          document.getElementById("prevReplyDesc").textContent =
            "Pilihan kamu " + key + " tepat (+5 poin SKD).\\n\\nPembahasan:\\n" + formatDiscordPlainClient(exp);
        }
        var replyImg = document.getElementById("prevReplyImg");
        if (eImg) { replyImg.src = eImg; replyImg.classList.add("is-visible"); }
        else { replyImg.classList.remove("is-visible"); }

        // 3. Preview Halaman Web (/q/:slug)
        document.getElementById("prevWebMeta").textContent = (cat ? cat + " · " : "") + (isTkp ? "TKP Skala 1–5 · Poin 5: Opsi " + key : "Kunci: Opsi " + key);
        renderRichMath(document.getElementById("prevWebQuestion"), q);
        renderRichMath(document.getElementById("prevWebExplanation"), exp);

        var optContainer = document.getElementById("prevWebOptions");
        optContainer.innerHTML = opts.map(function (o) {
          var badge = isTkp
            ? ' <span class="mono">(' + (scores[o.letter] || 1) + ' poin)</span>'
            : (o.letter === key ? ' <span class="status-text-ok">(Kunci)</span>' : "");
          return '<div style="margin:4px 0;"><strong>' + o.letter + ".</strong> " +
            formatInlineHtml(o.text) + badge + "</div>";
        }).join("");
        if (typeof window.renderMathInElement === "function") {
          window.renderMathInElement(optContainer, {
            delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
            throwOnError: false
          });
        }

        var webQImg = document.getElementById("prevWebQuestionImg");
        if (qImg) { webQImg.src = qImg; webQImg.style.display = "block"; }
        else { webQImg.style.display = "none"; }

        var webEImg = document.getElementById("prevWebExplanationImg");
        if (eImg) { webEImg.src = eImg; webEImg.style.display = "block"; }
        else { webEImg.style.display = "none"; }

        syncImagePreview("questionImageUrl", "questionImagePreview", "questionImageThumb");
        syncImagePreview("explanationImageUrl", "explanationImagePreview", "explanationImageThumb");
      }

      ["category", "question", "questionImageUrl", "option_a", "option_b", "option_c", "option_d", "option_e", "explanation", "explanationImageUrl"].forEach(function (id) {
        var el = document.getElementById(id);
        el.addEventListener("input", updateLivePreview);
        el.addEventListener("change", updateLivePreview);
      });
      window.addEventListener("load", updateLivePreview);
      updateLivePreview();

      // Convert PNG/JPG screenshots to compact WebP via Canvas before upload
      async function compressToWebpIfHelpful(file) {
        if (file.type === "image/gif" || file.type === "image/webp") return file;
        return new Promise(function (resolve) {
          var img = new Image();
          var objUrl = URL.createObjectURL(file);
          img.onload = function () {
            var maxW = 1600;
            var w = img.naturalWidth || img.width;
            var h = img.naturalHeight || img.height;
            if (w > maxW) {
              h = Math.round((h * maxW) / w);
              w = maxW;
            }
            var canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext("2d");
            if (!ctx) {
              URL.revokeObjectURL(objUrl);
              resolve(file);
              return;
            }
            ctx.drawImage(img, 0, 0, w, h);
            canvas.toBlob(function (blob) {
              URL.revokeObjectURL(objUrl);
              if (blob && blob.size < file.size) {
                resolve(new File([blob], (file.name || "image").replace(/\\.[^.]+$/, "") + ".webp", { type: "image/webp" }));
              } else {
                resolve(file);
              }
            }, "image/webp", 0.85);
          };
          img.onerror = function () {
            URL.revokeObjectURL(objUrl);
            resolve(file);
          };
          img.src = objUrl;
        });
      }

      async function uploadImageFile(rawFile, urlInputId, statusBoxId) {
        if (!rawFile) return;
        var secret = getSecret();
        var statusBox = document.getElementById(statusBoxId);
        if (!secret) {
          statusBox.className = "status-box err";
          statusBox.textContent = "Isi ADMIN_SECRET di kanan atas sebelum mengunggah gambar.";
          return;
        }
        statusBox.className = "status-box ok";
        statusBox.textContent = "Mengompres & mengunggah gambar...";

        try {
          var file = await compressToWebpIfHelpful(rawFile);
          if (file.size > 750 * 1024) {
            throw new Error("Ukuran gambar setelah kompresi masih di atas 750 KB.");
          }
          var formData = new FormData();
          formData.append("file", file);
          var res = await fetch("/api/media", {
            method: "POST",
            headers: { "x-admin-secret": secret },
            body: formData
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || "Gagal mengunggah gambar.");
          document.getElementById(urlInputId).value = data.url;
          statusBox.className = "status-box ok";
          statusBox.textContent = "Gambar berhasil diunggah (" + Math.round(file.size / 1024) + " KB WebP).";
          updateLivePreview();
        } catch (err) {
          statusBox.className = "status-box err";
          statusBox.textContent = err instanceof Error ? err.message : String(err);
        }
      }

      function wireDropzone(dropzoneId, fileInputId, urlInputId) {
        var dz = document.getElementById(dropzoneId);
        var fi = document.getElementById(fileInputId);

        dz.addEventListener("click", function () { fi.click(); });
        dz.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fi.click();
          }
        });
        fi.addEventListener("change", function () {
          if (fi.files && fi.files[0]) uploadImageFile(fi.files[0], urlInputId, "formStatus");
          fi.value = "";
        });
        dz.addEventListener("dragover", function (e) {
          e.preventDefault();
          dz.classList.add("is-dragover");
        });
        dz.addEventListener("dragleave", function () {
          dz.classList.remove("is-dragover");
        });
        dz.addEventListener("drop", function (e) {
          e.preventDefault();
          dz.classList.remove("is-dragover");
          var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (file) uploadImageFile(file, urlInputId, "formStatus");
        });
        dz.addEventListener("paste", function (e) {
          var items = e.clipboardData && e.clipboardData.items;
          if (!items) return;
          for (var i = 0; i < items.length; i++) {
            if (items[i].type.indexOf("image/") === 0) {
              e.preventDefault();
              uploadImageFile(items[i].getAsFile(), urlInputId, "formStatus");
              break;
            }
          }
        });
      }

      wireDropzone("questionDropzone", "questionImageFile", "questionImageUrl");
      wireDropzone("explanationDropzone", "explanationImageFile", "explanationImageUrl");

      document.getElementById("clearQuestionImage").addEventListener("click", function () {
        document.getElementById("questionImageUrl").value = "";
        updateLivePreview();
      });
      document.getElementById("clearExplanationImage").addEventListener("click", function () {
        document.getElementById("explanationImageUrl").value = "";
        updateLivePreview();
      });

      var mentionSelect = document.getElementById("mentionSelect");
      var mentionRoleIdWrap = document.getElementById("mentionRoleIdWrap");
      var mentionRoleIdInput = document.getElementById("mentionRoleId");
      var savedMention = localStorage.getItem("quiz_mention") || "none";
      var savedRoleId = localStorage.getItem("quiz_mention_role") || "";
      if (["none", "everyone", "here", "role"].indexOf(savedMention) !== -1) {
        mentionSelect.value = savedMention;
      }
      if (savedRoleId) mentionRoleIdInput.value = savedRoleId;

      function syncMentionUi() {
        var val = mentionSelect.value;
        mentionRoleIdWrap.classList.toggle("panel-hidden", val !== "role");
        localStorage.setItem("quiz_mention", val);
        var pingEl = document.getElementById("prevDiscPing");
        if (val === "everyone") {
          pingEl.textContent = "@everyone Soal latihan baru sudah tersedia!";
          pingEl.classList.remove("panel-hidden");
        } else if (val === "here") {
          pingEl.textContent = "@here Soal latihan baru sudah tersedia!";
          pingEl.classList.remove("panel-hidden");
        } else if (val === "role") {
          var rid = mentionRoleIdInput.value.trim();
          pingEl.textContent = (rid ? "@Role(" + rid + ")" : "@Role") + " Soal latihan baru sudah tersedia!";
          pingEl.classList.remove("panel-hidden");
        } else {
          pingEl.classList.add("panel-hidden");
        }
      }
      mentionSelect.addEventListener("change", syncMentionUi);
      mentionRoleIdInput.addEventListener("input", function () {
        localStorage.setItem("quiz_mention_role", mentionRoleIdInput.value.trim());
        syncMentionUi();
      });
      syncMentionUi();

      var editingQuestionId = null;
      var cachedQuestionsById = {};
      var editModeBanner = document.getElementById("editModeBanner");
      var editModeText = document.getElementById("editModeText");
      var editorHeading = document.getElementById("editorHeading");

      function resetEditorFields() {
        ["question", "questionImageUrl", "option_a", "option_b", "option_c", "option_d", "option_e", "explanation", "explanationImageUrl"].forEach(function (id) {
          document.getElementById(id).value = "";
        });
        setCorrectOption("A");
        var defaultScores = { A: "5", B: "4", C: "3", D: "2", E: "1" };
        document.querySelectorAll(".score-pick-select").forEach(function (sel) {
          sel.value = defaultScores[sel.getAttribute("data-score-opt")] || "1";
        });
        syncScoringMode();
      }

      function exitEditMode(clearFields) {
        editingQuestionId = null;
        editModeBanner.classList.add("panel-hidden");
        editorHeading.textContent = "Editor Soal Baru";
        document.getElementById("submitBtn").textContent = "Simpan & Kirim ke Discord";
        durationKeepOpt.classList.add("panel-hidden");
        if (durationSelect.value === "keep") durationSelect.value = "";
        mentionSelect.disabled = false;
        if (clearFields) resetEditorFields();
        updateLivePreview();
      }

      function startEditQuestion(q) {
        editingQuestionId = q.id;
        editModeBanner.classList.remove("panel-hidden");
        editModeText.textContent = "Sedang mengedit Soal #" + q.id + " (perubahan akan langsung update di Discord & web)";
        editorHeading.textContent = "Edit Soal #" + q.id;
        document.getElementById("submitBtn").textContent = "Simpan Perubahan Soal #" + q.id;

        categoryInput.value = q.category || "";
        syncCatChips();
        questionTypeSelect.value = q.question_type === "tkp" ? "tkp" : "standard";

        document.getElementById("question").value = q.question || "";
        document.getElementById("questionImageUrl").value = q.question_image_url || "";
        document.getElementById("option_a").value = q.option_a || "";
        document.getElementById("option_b").value = q.option_b || "";
        document.getElementById("option_c").value = q.option_c || "";
        document.getElementById("option_d").value = q.option_d || "";
        document.getElementById("option_e").value = q.option_e || "";
        document.getElementById("explanation").value = q.explanation || "";
        document.getElementById("explanationImageUrl").value = q.explanation_image_url || "";

        var scoreMap = { A: q.score_a, B: q.score_b, C: q.score_c, D: q.score_d, E: q.score_e };
        document.querySelectorAll(".score-pick-select").forEach(function (sel) {
          var l = sel.getAttribute("data-score-opt");
          var v = Number(scoreMap[l]);
          sel.value = (v >= 1 && v <= 5) ? String(v) : "1";
        });
        setCorrectOption(q.correct_option || "A");
        syncScoringMode();

        durationKeepOpt.classList.remove("panel-hidden");
        durationSelect.value = q.closes_at ? "keep" : "";
        mentionSelect.disabled = true;

        if (q.question_image_url) document.getElementById("questionUrlDisclosure").open = true;
        if (q.explanation_image_url) document.getElementById("explanationUrlDisclosure").open = true;

        switchMainTab("create");
        updateLivePreview();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      document.getElementById("cancelEditBtn").addEventListener("click", function () {
        exitEditMode(true);
      });

      // Publish or Update question
      document.getElementById("quizForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        var statusBox = document.getElementById("formStatus");
        var submitBtn = document.getElementById("submitBtn");
        var secret = getSecret();
        if (!secret) {
          statusBox.className = "status-box err";
          statusBox.textContent = "ADMIN_SECRET wajib diisi di bagian kanan atas.";
          secretInput.focus();
          return;
        }

        var isEditing = editingQuestionId !== null;
        statusBox.className = "status-box";
        statusBox.textContent = "";
        submitBtn.disabled = true;
        submitBtn.textContent = isEditing ? "Menyimpan perubahan..." : "Mengirim ke Discord...";

        var isTkp = questionTypeSelect.value === "tkp";
        var durVal = durationSelect.value;
        var payload = {
          category: categoryInput.value.trim() || null,
          question_type: isTkp ? "tkp" : "standard",
          question: document.getElementById("question").value.trim(),
          question_image_url: document.getElementById("questionImageUrl").value.trim() || null,
          option_a: document.getElementById("option_a").value.trim(),
          option_b: document.getElementById("option_b").value.trim(),
          option_c: document.getElementById("option_c").value.trim(),
          option_d: document.getElementById("option_d").value.trim(),
          option_e: document.getElementById("option_e").value.trim() || null,
          correct_option: hiddenCorrect.value || "A",
          scores: isTkp ? getTkpScores() : undefined,
          explanation: document.getElementById("explanation").value.trim(),
          explanation_image_url: document.getElementById("explanationImageUrl").value.trim() || null,
          mention: isEditing ? "none" : (mentionSelect.value || "none"),
          mention_role_id: (!isEditing && mentionSelect.value === "role") ? (mentionRoleIdInput.value.trim() || null) : null
        };
        if (durVal !== "keep") {
          payload.duration_hours = durVal ? Number(durVal) : null;
        }

        try {
          var endpoint = isEditing ? "/api/questions/" + editingQuestionId : "/api/questions";
          var res = await fetch(endpoint, {
            method: isEditing ? "PUT" : "POST",
            headers: {
              "Content-Type": "application/json",
              "x-admin-secret": secret
            },
            body: JSON.stringify(payload)
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || "Gagal menyimpan soal.");

          if (isEditing) {
            var upd = data.question;
            statusBox.className = "status-box ok";
            statusBox.innerHTML = upd && upd.slug
              ? 'Perubahan Soal #' + upd.id + ' tersimpan & Discord diperbarui. <a href="/q/' + upd.slug + '" target="_blank" rel="noopener">Lihat halaman pembahasan</a>'
              : "Perubahan soal berhasil disimpan.";
            exitEditMode(true);
          } else {
            var created = data.questions && data.questions[0];
            statusBox.className = "status-box ok";
            statusBox.innerHTML = created && created.slug
              ? 'Soal berhasil diposting ke Discord. <a href="/q/' + created.slug + '" target="_blank" rel="noopener">Lihat halaman pembahasan</a>'
              : "Soal berhasil diposting ke Discord.";
            resetEditorFields();
            updateLivePreview();
          }
        } catch (err) {
          statusBox.className = "status-box err";
          statusBox.textContent = err instanceof Error ? err.message : String(err);
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = editingQuestionId !== null
            ? "Simpan Perubahan Soal #" + editingQuestionId
            : "Simpan & Kirim ke Discord";
        }
      });

      // Batch JSON import
      document.getElementById("batchSubmitBtn").addEventListener("click", async function () {
        var secret = getSecret();
        var statusBox = document.getElementById("batchStatus");
        var raw = document.getElementById("batchJson").value.trim();
        if (!secret) {
          statusBox.className = "status-box err";
          statusBox.textContent = "Isi ADMIN_SECRET terlebih dahulu.";
          return;
        }
        if (!raw) {
          statusBox.className = "status-box err";
          statusBox.textContent = "Paste JSON soal terlebih dahulu.";
          return;
        }
        this.disabled = true;
        statusBox.className = "status-box ok";
        statusBox.textContent = "Mengunggah batch soal...";
        try {
          var parsed = JSON.parse(raw);
          var res = await fetch("/api/questions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-admin-secret": secret
            },
            body: JSON.stringify(parsed)
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || "Gagal upload batch.");
          statusBox.className = "status-box ok";
          statusBox.textContent = "Berhasil mempublikasikan " + (data.count || 0) + " soal ke Discord.";
          document.getElementById("batchJson").value = "";
        } catch (err) {
          statusBox.className = "status-box err";
          statusBox.textContent = err instanceof Error ? err.message : String(err);
        } finally {
          this.disabled = false;
        }
      });

      // Manage & participants inspector
      var manageState = document.getElementById("manageState");
      var questionsTableWrap = document.getElementById("questionsTableWrap");
      var questionsTbody = document.getElementById("questionsTbody");
      var votesDrawer = document.getElementById("votesDrawer");
      var votesState = document.getElementById("votesState");
      var votesTableWrap = document.getElementById("votesTableWrap");
      var votesTbody = document.getElementById("votesTbody");

      function showManageState(msg, showRetry) {
        questionsTableWrap.classList.add("panel-hidden");
        manageState.classList.remove("panel-hidden");
        manageState.innerHTML = "<p>" + escapeHtml(msg) + "</p>" + (showRetry ? '<button id="retryLoadBtn" class="btn btn-primary" type="button">Muat Ulang</button>' : "");
        var retryBtn = document.getElementById("retryLoadBtn");
        if (retryBtn) retryBtn.addEventListener("click", loadQuestions);
      }

      async function loadQuestions() {
        var secret = getSecret();
        if (!secret) {
          showManageState("ADMIN_SECRET belum diisi. Masukkan secret di kanan atas lalu coba lagi.", true);
          return;
        }
        showManageState("Memuat daftar soal dari D1...", false);
        try {
          var res = await fetch("/api/questions", {
            headers: { "x-admin-secret": secret }
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || "Gagal memuat soal.");
          var items = data.questions || [];
          if (items.length === 0) {
            manageState.classList.remove("panel-hidden");
            questionsTableWrap.classList.add("panel-hidden");
            manageState.innerHTML = '<p>Belum ada soal yang dipublikasikan.</p><button id="goCreateBtn" class="btn btn-primary" type="button">Buat Soal Pertama</button>';
            document.getElementById("goCreateBtn").addEventListener("click", function () { switchMainTab("create"); });
            return;
          }

          manageState.classList.add("panel-hidden");
          questionsTableWrap.classList.remove("panel-hidden");
          var usersSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
          var editSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
          var extSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
          var lockSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
          var unlockSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>';
          var trashSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';

          cachedQuestionsById = {};
          questionsTbody.innerHTML = items.map(function (q) {
            cachedQuestionsById[String(q.id)] = q;
            var total = q.total_votes || 0;
            var correct = q.correct_votes || 0;
            var totalPts = q.total_points || 0;
            var isTkp = q.question_type === "tkp";
            var pct = total > 0 ? Math.round((correct / total) * 100) : 0;
            var avg = total > 0 ? (Math.round((totalPts / total) * 10) / 10) : 0;
            var excerpt = q.question.length > 90 ? q.question.slice(0, 90) + "..." : q.question;
            var isClosed = q.is_closed === 1;
            var catColor = getCategoryHexColor(q.category);
            var lockLabel = isClosed ? "Buka Kuis Kembali" : "Tutup Kuis";
            var statsSub = isTkp
              ? "Rata-rata " + avg + "/5 (Skor 5: " + pct + "%)"
              : "Benar " + pct + "% (" + correct + "/" + total + ")";
            var deadlineNote = (!isClosed && q.closes_at)
              ? '<div class="mono">Tutup: ' + escapeHtml(q.closes_at) + " UTC</div>"
              : "";
            return "<tr>" +
              "<td><strong>#" + q.id + "</strong>" + (isTkp ? ' <span class="mono">[TKP 1-5]</span>' : "") + "<div style=\\"margin-top:4px;\\">" + escapeHtml(excerpt) + "</div></td>" +
              '<td><span style="display:inline-flex;align-items:center;gap:6px;"><span class="cat-dot" style="background:' + catColor + ';"></span>' + escapeHtml(q.category || "Umum") + "</span></td>" +
              "<td><strong>" + total + '</strong> peserta<div class="mono">' + statsSub + "</div></td>" +
              "<td>" + (isClosed ? '<span class="status-text-err">Ditutup</span>' : '<span class="status-text-ok">Terbuka</span>') + deadlineNote + "</td>" +
              '<td><div class="row-actions">' +
                '<button class="btn btn-count" type="button" data-action="votes" data-id="' + q.id + '" title="Lihat Peserta (' + total + ')" aria-label="Lihat Peserta (' + total + ')">' + usersSvg + "<span>" + total + "</span></button>" +
                '<button class="btn btn-icon" type="button" data-action="edit" data-id="' + q.id + '" title="Edit Soal & Pembahasan" aria-label="Edit Soal & Pembahasan">' + editSvg + "</button>" +
                (q.slug ? '<a class="btn btn-icon" href="/q/' + encodeURIComponent(q.slug) + '" target="_blank" rel="noopener" title="Buka Pembahasan" aria-label="Buka Pembahasan">' + extSvg + "</a>" : "") +
                '<button class="btn btn-icon" type="button" data-action="toggle-lock" data-id="' + q.id + '" data-closed="' + (isClosed ? "1" : "0") + '" title="' + lockLabel + '" aria-label="' + lockLabel + '">' + (isClosed ? unlockSvg : lockSvg) + "</button>" +
                '<button class="btn btn-icon btn-danger" type="button" data-action="delete" data-id="' + q.id + '" title="Hapus Soal" aria-label="Hapus Soal">' + trashSvg + "</button>" +
              "</div></td>" +
            "</tr>";
          }).join("");
        } catch (err) {
          showManageState(err instanceof Error ? err.message : String(err), true);
        }
      }

      async function openVotesDrawer(questionId) {
        var secret = getSecret();
        if (!secret) return;
        votesDrawer.classList.remove("panel-hidden");
        document.getElementById("votesTitle").textContent = "Peserta Soal #" + questionId;
        document.getElementById("votesSub").textContent = "Memuat daftar jawaban...";
        document.getElementById("votesDist").innerHTML = "";
        votesTableWrap.classList.add("panel-hidden");
        votesState.classList.remove("panel-hidden");
        votesState.innerHTML = "<p>Memuat data peserta...</p>";
        votesDrawer.focus();

        try {
          var res = await fetch("/api/questions/" + questionId + "/votes", {
            headers: { "x-admin-secret": secret }
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || "Gagal memuat peserta.");

          var votes = data.votes || [];
          var q = data.question;
          document.getElementById("votesSub").textContent =
            "Kunci: Opsi " + q.correct_option + " · Total " + votes.length + " peserta";

          var counts = { A: 0, B: 0, C: 0, D: 0, E: 0 };
          votes.forEach(function (v) {
            if (counts[v.selected_option] !== undefined) counts[v.selected_option]++;
          });
          var letters = ["A", "B", "C", "D"];
          if (q.option_e) letters.push("E");
          document.getElementById("votesDist").innerHTML = letters.map(function (l) {
            return '<span class="dist-chip">Opsi ' + l + (l === q.correct_option ? " (Kunci)" : "") + ": " + counts[l] + "</span>";
          }).join("");

          if (votes.length === 0) {
            votesState.innerHTML = "<p>Belum ada peserta Discord yang menjawab soal ini.</p>";
            return;
          }

          votesState.classList.add("panel-hidden");
          votesTableWrap.classList.remove("panel-hidden");
          votesTbody.innerHTML = votes.map(function (v) {
            var label = v.username ? escapeHtml(v.username) : "Pengguna Discord";
            var statusHtml = q.question_type === "tkp"
              ? '<span class="' + (v.points >= 5 ? "status-text-ok" : "") + '">' + (v.points || 0) + '/5 poin</span>'
              : (v.is_correct === 1 ? '<span class="status-text-ok">Benar (+' + (v.points || 5) + ')</span>' : '<span class="status-text-err">Salah (0)</span>');
            return "<tr>" +
              "<td><div><strong>" + label + '</strong></div><div class="mono">ID: ' + escapeHtml(v.user_id) + "</div></td>" +
              '<td><strong class="mono">' + escapeHtml(v.selected_option) + "</strong></td>" +
              "<td>" + statusHtml + "</td>" +
              '<td class="mono">' + escapeHtml(v.created_at) + "</td>" +
            "</tr>";
          }).join("");
        } catch (err) {
          votesState.innerHTML = "<p>" + escapeHtml(err instanceof Error ? err.message : String(err)) + "</p>";
        }
      }

      document.getElementById("closeVotesBtn").addEventListener("click", function () {
        votesDrawer.classList.add("panel-hidden");
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !votesDrawer.classList.contains("panel-hidden")) {
          votesDrawer.classList.add("panel-hidden");
        }
      });

      questionsTbody.addEventListener("click", async function (e) {
        var btn = e.target.closest("button[data-action]");
        if (!btn) return;
        var action = btn.getAttribute("data-action");
        var id = btn.getAttribute("data-id");
        var secret = getSecret();

        if (action === "votes") {
          openVotesDrawer(id);
          return;
        }

        if (action === "edit") {
          var qObj = cachedQuestionsById[String(id)];
          if (qObj) startEditQuestion(qObj);
          return;
        }

        if (action === "toggle-lock") {
          var currentlyClosed = btn.getAttribute("data-closed") === "1";
          btn.disabled = true;
          try {
            var res = await fetch("/api/questions/" + id + "/lock", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-admin-secret": secret
              },
              body: JSON.stringify({ is_closed: !currentlyClosed })
            });
            var data = await res.json();
            if (!res.ok) throw new Error(data.error || "Gagal mengubah status kuis.");
            await loadQuestions();
          } catch (err) {
            alert(err instanceof Error ? err.message : String(err));
            btn.disabled = false;
          }
          return;
        }

        if (action === "delete") {
          if (!confirm("Hapus soal #" + id + " dari database dan pesan Discord?")) return;
          btn.disabled = true;
          try {
            var resDel = await fetch("/api/questions/" + id, {
              method: "DELETE",
              headers: { "x-admin-secret": secret }
            });
            var dataDel = await resDel.json();
            if (!resDel.ok) throw new Error(dataDel.error || "Gagal menghapus soal.");
            votesDrawer.classList.add("panel-hidden");
            await loadQuestions();
          } catch (err) {
            alert(err instanceof Error ? err.message : String(err));
            btn.disabled = false;
          }
        }
      });

      document.getElementById("refreshQuestionsBtn").addEventListener("click", loadQuestions);
      document.getElementById("loadQuestionsCta").addEventListener("click", loadQuestions);

      document.getElementById("resetAllBtn").addEventListener("click", async function () {
        var secret = getSecret();
        if (!secret) {
          showManageState("ADMIN_SECRET belum diisi. Masukkan secret di kanan atas terlebih dahulu.", true);
          return;
        }
        if (!confirm("Hapus SEMUA soal, seluruh pesan soal di Discord, gambar media, dan reset leaderboard ke 0? Tindakan ini tidak bisa dibatalkan.")) {
          return;
        }
        var btn = this;
        var origHtml = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = "Menghapus semua...";
        try {
          var res = await fetch("/api/questions", {
            method: "DELETE",
            headers: { "x-admin-secret": secret }
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || "Gagal mereset semua soal.");
          votesDrawer.classList.add("panel-hidden");
          if (editingQuestionId !== null) exitEditMode(true);
          await loadQuestions();
          alert("Berhasil menghapus " + (data.deleted_questions || 0) + " soal dan " + (data.deleted_discord_messages || 0) + " pesan di Discord. Leaderboard sudah direset.");
        } catch (err) {
          alert(err instanceof Error ? err.message : String(err));
        } finally {
          btn.disabled = false;
          btn.innerHTML = origHtml;
        }
      });

      // Leaderboard & Slash Command Registration
      var leaderboardState = document.getElementById("leaderboardState");
      var leaderboardTableWrap = document.getElementById("leaderboardTableWrap");
      var leaderboardTbody = document.getElementById("leaderboardTbody");
      var leaderboardPeriod = document.getElementById("leaderboardPeriod");

      function showLeaderboardState(msg, showRetry) {
        leaderboardTableWrap.classList.add("panel-hidden");
        leaderboardState.classList.remove("panel-hidden");
        leaderboardState.innerHTML = "<p>" + escapeHtml(msg) + "</p>" + (showRetry ? '<button id="retryLbBtn" class="btn btn-primary" type="button">Muat Ulang</button>' : "");
        var retryBtn = document.getElementById("retryLbBtn");
        if (retryBtn) retryBtn.addEventListener("click", loadLeaderboard);
      }

      async function loadLeaderboard() {
        var secret = getSecret();
        if (!secret) {
          showLeaderboardState("ADMIN_SECRET belum diisi. Masukkan secret di kanan atas lalu coba lagi.", true);
          return;
        }
        showLeaderboardState("Memuat klasemen leaderboard...", false);
        try {
          var period = leaderboardPeriod.value || "semua";
          var res = await fetch("/api/leaderboard?period=" + encodeURIComponent(period), {
            headers: { "x-admin-secret": secret }
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || "Gagal memuat leaderboard.");
          var rows = data.leaderboard || [];
          if (rows.length === 0) {
            showLeaderboardState("Belum ada peserta yang menjawab pada periode ini.", false);
            return;
          }
          leaderboardState.classList.add("panel-hidden");
          leaderboardTableWrap.classList.remove("panel-hidden");
          leaderboardTbody.innerHTML = rows.map(function (r, idx) {
            var label = r.username ? escapeHtml(r.username) : "Pengguna Discord";
            return "<tr>" +
              "<td><strong>#" + (idx + 1) + "</strong></td>" +
              "<td><div><strong>" + label + '</strong></div><div class="mono">ID: ' + escapeHtml(r.user_id) + "</div></td>" +
              "<td><strong>" + (r.total_points || 0) + " poin</strong></td>" +
              "<td>" + (r.correct_count || 0) + "</td>" +
              "<td>" + (r.answered_count || 0) + " soal</td>" +
            "</tr>";
          }).join("");
        } catch (err) {
          showLeaderboardState(err instanceof Error ? err.message : String(err), true);
        }
      }

      document.getElementById("refreshLeaderboardBtn").addEventListener("click", loadLeaderboard);
      document.getElementById("loadLeaderboardCta").addEventListener("click", loadLeaderboard);
      leaderboardPeriod.addEventListener("change", loadLeaderboard);

      document.getElementById("registerCommandsBtn").addEventListener("click", async function () {
        var secret = getSecret();
        var box = document.getElementById("registerCommandsStatus");
        if (!secret) {
          box.className = "status-box err";
          box.textContent = "Isi ADMIN_SECRET terlebih dahulu.";
          return;
        }
        this.disabled = true;
        box.className = "status-box ok";
        box.textContent = "Mendaftarkan slash commands ke Discord...";
        try {
          var res = await fetch("/api/discord/register-commands", {
            method: "POST",
            headers: { "x-admin-secret": secret }
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || "Gagal mendaftarkan commands.");
          box.className = "status-box ok";
          box.textContent = "Berhasil! Perintah /leaderboard dan /skor kini aktif di Discord (mungkin butuh beberapa menit untuk sinkron global).";
        } catch (err) {
          box.className = "status-box err";
          box.textContent = err instanceof Error ? err.message : String(err);
        } finally {
          this.disabled = false;
        }
      });
    });
  </script>
</body>
</html>`;
}
