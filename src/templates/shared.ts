export const KATEX_HEAD_TAGS = `
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css" crossorigin="anonymous" />
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.js" crossorigin="anonymous"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/contrib/auto-render.min.js" crossorigin="anonymous"></script>
`;

// Shared CSS tokens: every pairing verified against WCAG AA (4.5:1 text, 3:1 control borders)
export const SHARED_THEME_CSS = `
:root {
  color-scheme: light;
  --bg: #F6F7F9;
  --surface: #FFFFFF;
  --surface-alt: #EEF1F5;
  --ink: #0F172A;
  --ink-muted: #475569;
  --border: #CBD5E1;
  --border-control: #8492A6;
  --accent: #1D4ED8;
  --accent-hover: #1E40AF;
  --accent-ink: #FFFFFF;
  --accent-soft: #EFF6FF;
  --ok: #15803D;
  --ok-bg: #ECFDF5;
  --ok-border: #15803D;
  --err: #B91C1C;
  --err-bg: #FEF2F2;
  --err-border: #B91C1C;
  --radius-sm: 8px;
  --radius-md: 14px;
  --shadow-card: 0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 20px rgba(15, 23, 42, 0.04);
}

html[data-theme="dark"] {
  color-scheme: dark;
  --bg: #0B1120;
  --surface: #131C31;
  --surface-alt: #1B2742;
  --ink: #F1F5F9;
  --ink-muted: #94A3B8;
  --border: #263554;
  --border-control: #64748B;
  --accent: #2563EB;
  --accent-hover: #1D4ED8;
  --accent-ink: #FFFFFF;
  --accent-soft: #172554;
  --ok: #4ADE80;
  --ok-bg: #052E16;
  --ok-border: #22C55E;
  --err: #FCA5A5;
  --err-bg: #450A0A;
  --err-border: #EF4444;
  --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.3), 0 8px 24px rgba(0, 0, 0, 0.22);
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

.rich-prose h3, .rich-prose h4 {
  margin: 1.1em 0 0.45em;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--ink);
}

.rich-prose p {
  margin: 0.55em 0;
}

.rich-prose ul, .rich-prose ol {
  margin: 0.55em 0;
  padding-left: 1.35em;
}

.rich-prose li {
  margin: 0.3em 0;
}

.rich-prose code {
  font-family: "IBM Plex Mono", ui-monospace, monospace;
  font-size: 0.9em;
  background: var(--surface-alt);
  padding: 0.12em 0.4em;
  border-radius: 4px;
}

.rich-prose blockquote.callout {
  margin: 1rem 0 0;
  padding: 0.85rem 1rem;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}

.rich-prose .step-box {
  margin: 0.85rem 0;
  padding: 0.85rem 1rem;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-family: "IBM Plex Mono", ui-monospace, monospace;
  font-size: 0.92rem;
  overflow-x: auto;
}

.rich-prose .step-grid {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 0.75rem;
  row-gap: 0.3rem;
  align-items: baseline;
}

.rich-prose .step-left {
  text-align: right;
  font-weight: 600;
  white-space: nowrap;
}

.rich-prose .step-right {
  white-space: nowrap;
}

.rich-prose .step-solo {
  grid-column: 1 / -1;
}

.rich-prose .table-scroll {
  margin: 0.85rem 0;
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}

.rich-prose table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.rich-prose th, .rich-prose td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--border);
  border-right: 1px solid var(--border);
  text-align: left;
}

.rich-prose th:last-child, .rich-prose td:last-child {
  border-right: none;
}

.rich-prose tr:last-child td {
  border-bottom: none;
}

.rich-prose th {
  background: var(--surface-alt);
  font-weight: 700;
}

.rich-prose .katex-display {
  margin: 0.85rem 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 0.25rem 0;
}
`;

// Client-side XSS-safe Markdown + [langkah] + KaTeX formatter shared by /q/:id and /admin live preview.
export const SHARED_CLIENT_HELPERS = `
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatCaretExponentsHtml(safe) {
  return safe.replace(/([A-Za-z0-9)\\]])\\^(-?[A-Za-z0-9+]+)/g, "$1<sup>$2</sup>");
}

function formatInlineHtml(raw) {
  let safe = escapeHtml(raw);
  safe = safe.replace(/&lt;u&gt;([\\s\\S]*?)&lt;\\/u&gt;/gi, "<u>$1</u>");
  safe = safe.replace(/\`([^\`]+)\`/g, "<code>$1</code>");
  safe = safe.replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>");
  safe = safe.replace(/\\*([^*]+)\\*/g, "<em>$1</em>");
  safe = formatCaretExponentsHtml(safe);
  return safe;
}

function renderRichMath(targetEl, rawText) {
  if (!targetEl) return;
  const text = String(rawText || "");
  if (!text.trim()) {
    targetEl.innerHTML = "";
    return;
  }

  // Protect LaTeX blocks ($...$ and $$...$$) before inline Markdown formatting
  const mathSlots = [];
  let tokenized = text.replace(/\\$\\$([\\s\\S]*?)\\$\\$/g, function (_, expr) {
    const idx = mathSlots.length;
    mathSlots.push("$$" + expr + "$$");
    return "@@MATH_" + idx + "@@";
  });
  tokenized = tokenized.replace(/\\$([^\\n$]+)\\$/g, function (_, expr) {
    const idx = mathSlots.length;
    mathSlots.push("$" + expr + "$");
    return "@@MATH_" + idx + "@@";
  });

  // Convert [langkah] blocks into aligned calculation grids
  const stepSlots = [];
  tokenized = tokenized.replace(
    /\\[langkah\\]\\s*\\r?\\n([\\s\\S]*?)(?:\\r?\\n\\s*\\[\\/langkah\\]|(?=\\r?\\n\\r?\\n)|$)/gi,
    function (_, block) {
      const rows = block.split(/\\r?\\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      const gridHtml = rows.map(function (line) {
        const pipeIdx = line.indexOf("|");
        if (pipeIdx !== -1) {
          return '<div class="step-left">' + formatInlineHtml(line.slice(0, pipeIdx).trim()) + '</div>' +
                 '<div class="step-right">' + formatInlineHtml(line.slice(pipeIdx + 1).trim()) + '</div>';
        }
        const eqIdx = line.indexOf("=");
        if (eqIdx !== -1) {
          return '<div class="step-left">' + formatInlineHtml(line.slice(0, eqIdx).trim()) + '</div>' +
                 '<div class="step-right">' + formatInlineHtml(line.slice(eqIdx).trim()) + '</div>';
        }
        return '<div class="step-solo">' + formatInlineHtml(line) + '</div>';
      }).join("");
      const idx = stepSlots.length;
      stepSlots.push('<div class="step-box"><div class="step-grid">' + gridHtml + '</div></div>');
      return "@@STEP_" + idx + "@@";
    }
  );

  const lines = tokenized.split(/\\r?\\n/);
  const html = [];
  let inUl = false;
  let inOl = false;
  let calloutBuf = [];

  function closeLists() {
    if (inUl) { html.push("</ul>"); inUl = false; }
    if (inOl) { html.push("</ol>"); inOl = false; }
  }

  function flushCallout() {
    if (calloutBuf.length > 0) {
      html.push('<blockquote class="callout">' + calloutBuf.map(formatInlineHtml).join("<br/>") + "</blockquote>");
      calloutBuf = [];
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (
      trimmed.startsWith("|") &&
      trimmed.endsWith("|") &&
      i + 1 < lines.length &&
      /^\\|[\\s:|-]+\\|$/.test(lines[i + 1].trim())
    ) {
      closeLists();
      flushCallout();
      const headerCells = trimmed.slice(1, -1).split("|").map(function (c) { return c.trim(); });
      i += 2;
      const bodyRows = [];
      while (i < lines.length) {
        const rowTrim = lines[i].trim();
        if (!rowTrim.startsWith("|") || !rowTrim.endsWith("|")) {
          i--;
          break;
        }
        bodyRows.push(rowTrim.slice(1, -1).split("|").map(function (c) { return c.trim(); }));
        i++;
      }
      const thead = "<thead><tr>" + headerCells.map(function (c) { return "<th>" + formatInlineHtml(c) + "</th>"; }).join("") + "</tr></thead>";
      const tbody = "<tbody>" + bodyRows.map(function (r) {
        return "<tr>" + headerCells.map(function (_, colIdx) {
          return "<td>" + formatInlineHtml(r[colIdx] || "") + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody>";
      html.push('<div class="table-scroll"><table>' + thead + tbody + "</table></div>");
      continue;
    }

    if (trimmed.startsWith("> ")) {
      closeLists();
      calloutBuf.push(trimmed.slice(2));
      continue;
    } else {
      flushCallout();
    }

    if (!trimmed) {
      closeLists();
      continue;
    }

    const stepMatch = /^@@STEP_(\\d+)@@$/.exec(trimmed);
    if (stepMatch) {
      closeLists();
      html.push(stepSlots[Number(stepMatch[1])] || "");
      continue;
    }

    if (trimmed.startsWith("### ")) {
      closeLists();
      html.push("<h4>" + formatInlineHtml(trimmed.slice(4)) + "</h4>");
    } else if (trimmed.startsWith("## ")) {
      closeLists();
      html.push("<h3>" + formatInlineHtml(trimmed.slice(3)) + "</h3>");
    } else if (/^[-*]\\s+/.test(trimmed)) {
      if (inOl) { html.push("</ol>"); inOl = false; }
      if (!inUl) { html.push("<ul>"); inUl = true; }
      html.push("<li>" + formatInlineHtml(trimmed.replace(/^[-*]\\s+/, "")) + "</li>");
    } else if (/^\\d+\\.\\s+/.test(trimmed)) {
      if (inUl) { html.push("</ul>"); inUl = false; }
      if (!inOl) { html.push("<ol>"); inOl = true; }
      html.push("<li>" + formatInlineHtml(trimmed.replace(/^\\d+\\.\\s+/, "")) + "</li>");
    } else {
      closeLists();
      html.push("<p>" + formatInlineHtml(trimmed) + "</p>");
    }
  }

  closeLists();
  flushCallout();

  let finalHtml = html.join("");
  finalHtml = finalHtml.replace(/@@MATH_(\\d+)@@/g, function (_, idx) {
    return escapeHtml(mathSlots[Number(idx)] || "");
  });

  targetEl.innerHTML = finalHtml;

  if (typeof window.renderMathInElement === "function") {
    window.renderMathInElement(targetEl, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }
}

function getCategoryHexColor(category) {
  const norm = String(category || "").toLowerCase();
  if (/\\b(tiu|numerik|aritmatika|aljabar|matematika|logika|silogisme|figural)\\b/.test(norm) || norm.indexOf("deret") !== -1) {
    return "#2563EB";
  }
  if (/\\b(twk|wawasan|kebangsaan|pancasila|uud|sejarah|nkri|bhinneka|nasionalisme)\\b/.test(norm)) {
    return "#16A34A";
  }
  if (/\\b(tkp|kepribadian|pelayanan|jejaring|sosial|profesionalisme)\\b/.test(norm)) {
    return "#EAB308";
  }
  return "#0891B2";
}

function formatDiscordPlainClient(text) {
  const supMap = { "0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹","n":"ⁿ","-":"⁻","+":"⁺" };
  const rawLinesAll = String(text || "").split(/\\r?\\n/);
  const tableOut = [];
  for (let ti = 0; ti < rawLinesAll.length; ti++) {
    const tLine = rawLinesAll[ti].trim();
    if (tLine.startsWith("|") && tLine.endsWith("|") && ti + 1 < rawLinesAll.length && /^\\|[\\s:|-]+\\|$/.test(rawLinesAll[ti + 1].trim())) {
      const tblLines = [tLine];
      ti += 2;
      while (ti < rawLinesAll.length) {
        const r = rawLinesAll[ti].trim();
        if (!r.startsWith("|") || !r.endsWith("|")) { ti--; break; }
        tblLines.push(r);
        ti++;
      }
      const rows = tblLines.map(function (r) { return r.slice(1, -1).split("|").map(function (c) { return c.trim(); }); });
      const cols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
      const widths = [];
      for (let c = 0; c < cols; c++) {
        widths.push(rows.reduce(function (m, r) { return Math.max(m, (r[c] || "").length); }, 0));
      }
      const formattedTbl = rows.map(function (r, rIdx) {
        const rowStr = widths.map(function (w, c) {
          const val = r[c] || "";
          return val + " ".repeat(Math.max(0, w - val.length));
        }).join(" | ");
        if (rIdx === 0) {
          return rowStr + "\\n" + widths.map(function (w) { return "-".repeat(Math.max(1, w)); }).join("-+-");
        }
        return rowStr;
      }).join("\\n");
      tableOut.push(formattedTbl);
      continue;
    }
    tableOut.push(rawLinesAll[ti]);
  }
  let out = tableOut.join("\\n").replace(
    /\\[langkah\\]\\s*\\r?\\n([\\s\\S]*?)(?:\\r?\\n\\s*\\[\\/langkah\\]|(?=\\r?\\n\\r?\\n)|$)/gi,
    function (_, block) {
      const rawLines = block.split(/\\r?\\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      if (rawLines.length === 0) return "";
      const parsed = rawLines.map(function (line) {
        const pipeIdx = line.indexOf("|");
        if (pipeIdx !== -1) return { left: line.slice(0, pipeIdx).trim(), right: line.slice(pipeIdx + 1).trim() };
        const eqIdx = line.indexOf("=");
        if (eqIdx !== -1) return { left: line.slice(0, eqIdx).trim(), right: line.slice(eqIdx).trim() };
        return { left: line, right: "" };
      });
      const maxLeft = parsed.reduce(function (m, r) { return Math.max(m, r.left.length); }, 0);
      return "\\n" + parsed.map(function (r) {
        if (!r.right) return r.left;
        return r.left + " ".repeat(Math.max(0, maxLeft - r.left.length)) + (maxLeft > 0 ? " " : "") + r.right;
      }).join("\\n") + "\\n";
    }
  );
  out = out
    .replace(/<\\/?u>/gi, "__")
    .replace(/\\\\frac\\{([^{}]+)\\}\\{([^{}]+)\\}/g, "($1)/($2)")
    .replace(/\\\\sqrt\\{([^{}]+)\\}/g, "√($1)")
    .replace(/\\\\times/g, "×")
    .replace(/\\\\div/g, "÷")
    .replace(/\\\\pm/g, "±")
    .replace(/\\\\cdot/g, "·")
    .replace(/\\\\neq/g, "≠")
    .replace(/\\\\leq/g, "≤")
    .replace(/\\\\geq/g, "≥")
    .replace(/\\\\approx/g, "≈")
    .replace(/\\\\pi/g, "π")
    .replace(/\\\\rightarrow/g, "→")
    .replace(/\\\\Rightarrow/g, "⇒")
    .replace(/\\$\\$([\\s\\S]*?)\\$\\$/g, "$1")
    .replace(/\\$([^\\n$]+)\\$/g, "$1");

  return out.replace(/\\^(-?[0-9n+]+)/g, function (_, exp) {
    return exp.split("").map(function (ch) { return supMap[ch] || ch; }).join("");
  });
}

function initThemeToggle(btnId) {
  const saved = localStorage.getItem("quiz_theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
  const btn = document.getElementById(btnId);
  const sunSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  const moonSvg = '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  function syncLabel() {
    if (!btn) return;
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const nextLabel = current === "dark" ? "Mode Terang" : "Mode Gelap";
    if (btn.getAttribute("data-icon-only") === "true") {
      btn.innerHTML = current === "dark" ? sunSvg : moonSvg;
      btn.setAttribute("title", nextLabel);
      btn.setAttribute("aria-label", nextLabel);
    } else {
      btn.textContent = nextLabel;
    }
    btn.setAttribute("aria-pressed", current === "dark" ? "true" : "false");
  }
  syncLabel();
  if (btn) {
    btn.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("quiz_theme", next);
      syncLabel();
    });
  }
}
`;
