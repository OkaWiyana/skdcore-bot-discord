import {
  getAvailableOptions,
  getOptionScore,
  resolveAbsoluteUrl,
} from "../discord";
import { QuestionRow, StatsSummary } from "../types";
import {
  KATEX_HEAD_TAGS,
  SHARED_CLIENT_HELPERS,
  SHARED_THEME_CSS,
} from "./shared";

function escapeHtmlServer(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderExplanationPage(params: {
  question: QuestionRow;
  stats: StatsSummary;
  origin: string;
}): string {
  const { question, stats, origin } = params;
  const options = getAvailableOptions(question);
  const questionImage = resolveAbsoluteUrl(question.question_image_url, origin);
  const explanationImage = resolveAbsoluteUrl(
    question.explanation_image_url,
    origin
  );

  const safePayload = JSON.stringify({
    question: question.question,
    explanation: question.explanation,
    options,
  }).replace(/</g, "\\u003c");

  const metaParts: string[] = [];
  if (question.category?.trim()) {
    metaParts.push(escapeHtmlServer(question.category.trim()));
  }
  const isTkp = question.question_type === "tkp";
  metaParts.push(question.is_closed === 1 ? "Status: Ditutup" : "Status: Terbuka");
  metaParts.push(
    isTkp
      ? `Statistik: Rata-rata ${stats.avgScore}/5, Skor 5: ${stats.correctPct}% (${stats.total} peserta)`
      : `Statistik: Benar ${stats.correctPct}%, Salah ${stats.wrongPct}% (${stats.total} peserta)`
  );

  const headingText = question.category?.trim()
    ? `Pembahasan Soal · ${escapeHtmlServer(question.category.trim())}`
    : "Pembahasan Soal";

  return `<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${headingText}</title>
  ${KATEX_HEAD_TAGS}
  <style>
    ${SHARED_THEME_CSS}

    .reader-shell {
      max-width: 780px;
      margin: 0 auto;
      padding: clamp(16px, 3vw, 32px) 16px 56px;
    }

    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 16px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--border);
    }

    .brand-label {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--ink-muted);
    }

    .theme-btn {
      min-height: 44px;
      padding: 0 14px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-control);
      background: var(--surface);
      color: var(--ink);
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
    }

    .theme-btn:hover {
      background: var(--surface-alt);
    }

    .sheet {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: clamp(18px, 3.5vw, 32px);
      box-shadow: var(--shadow-card);
    }

    h1 {
      margin: 0 0 8px;
      font-size: clamp(1.35rem, 2.5vw, 1.75rem);
      line-height: 1.25;
      color: var(--ink);
    }

    .meta-line {
      margin: 0 0 20px;
      font-size: 0.9rem;
      color: var(--ink-muted);
    }

    .section-label {
      margin: 24px 0 10px;
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--ink-muted);
    }

    .figure-box {
      margin: 14px 0 18px;
      padding: 10px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
    }

    .figure-box img {
      display: block;
      max-width: 100%;
      height: auto;
      margin: 0 auto;
      border-radius: 4px;
    }

    .options-list {
      list-style: none;
      margin: 14px 0 0;
      padding: 0;
      display: grid;
      gap: 10px;
    }

    .option-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 13px 16px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
    }

    .option-item.is-key {
      border-color: var(--ok-border);
      background: var(--ok-bg);
    }

    .option-key {
      flex-shrink: 0;
      width: 30px;
      height: 30px;
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-weight: 700;
      font-size: 0.88rem;
      border-radius: 7px;
      background: var(--surface-alt);
      color: var(--ink);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .option-item.is-key .option-key {
      background: var(--ok);
      color: #ffffff;
    }

    .option-body {
      min-width: 0;
      flex: 1;
    }

    .option-body p:first-child {
      margin-top: 0;
    }

    .option-body p:last-child {
      margin-bottom: 0;
    }

    .key-tag {
      display: inline-block;
      margin-top: 6px;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--ok);
    }

    .explanation-box {
      margin-top: 26px;
      padding-top: 22px;
      border-top: 1px solid var(--border);
    }

    .explanation-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }

    .explanation-header h2 {
      margin: 0;
      font-size: 1.15rem;
      color: var(--ink);
    }

    .answer-summary {
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--ok);
    }
  </style>
</head>
<body>
  <div class="reader-shell">
    <header class="topbar">
      <span class="brand-label">Pembahasan Soal Latihan</span>
      <button id="themeToggle" class="theme-btn" type="button">Mode Gelap</button>
    </header>

    <main class="sheet">
      <h1>${headingText}</h1>
      <p class="meta-line">${metaParts.join(" · ")}</p>

      <div class="section-label">Pertanyaan</div>
      <div id="questionContent" class="rich-prose"></div>
      ${
        questionImage
          ? `<figure class="figure-box"><img src="${escapeHtmlServer(
              questionImage
            )}" alt="Gambar soal" loading="lazy" /></figure>`
          : ""
      }

      <div class="section-label">Pilihan Jawaban</div>
      <ul class="options-list">
        ${options
          .map((opt) => {
            const pts = getOptionScore(question, opt.letter);
            const isKey = isTkp ? pts === 5 : opt.letter === question.correct_option;
            const tag = isTkp
              ? `<span class="key-tag" style="${
                  isKey ? "" : "color:var(--ink-muted);font-weight:600;"
                }">${pts} poin${isKey ? " (Tertinggi)" : ""}</span>`
              : isKey
              ? '<span class="key-tag">Kunci Jawaban</span>'
              : "";
            return `<li class="option-item${isKey ? " is-key" : ""}">
              <span class="option-key">${opt.letter}</span>
              <div class="option-body">
                <div id="opt-${opt.letter}" class="rich-prose"></div>
                ${tag}
              </div>
            </li>`;
          })
          .join("")}
      </ul>

      <section class="explanation-box" aria-labelledby="pembahasanHeading">
        <div class="explanation-header">
          <h2 id="pembahasanHeading">Pembahasan Lengkap</h2>
          <span class="answer-summary">${
            isTkp
              ? `Poin Tertinggi (5): Opsi ${question.correct_option}`
              : `Kunci: Opsi ${question.correct_option}`
          }</span>
        </div>
        <div id="explanationContent" class="rich-prose"></div>
        ${
          explanationImage
            ? `<figure class="figure-box"><img src="${escapeHtmlServer(
                explanationImage
              )}" alt="Gambar pembahasan" loading="lazy" /></figure>`
            : ""
        }
      </section>
    </main>
  </div>

  <script id="quizPayload" type="application/json">${safePayload}</script>
  <script>
    ${SHARED_CLIENT_HELPERS}

    document.addEventListener("DOMContentLoaded", function () {
      initThemeToggle("themeToggle");
      var payloadEl = document.getElementById("quizPayload");
      if (!payloadEl) return;
      var data = JSON.parse(payloadEl.textContent || "{}");

      function renderAll() {
        renderRichMath(document.getElementById("questionContent"), data.question || "");
        (data.options || []).forEach(function (opt) {
          renderRichMath(document.getElementById("opt-" + opt.letter), opt.text || "");
        });
        renderRichMath(document.getElementById("explanationContent"), data.explanation || "");
      }

      renderAll();
      // KaTeX auto-render loads deferred; re-run once scripts finish loading.
      window.addEventListener("load", renderAll);
    });
  </script>
</body>
</html>`;
}

export function renderNotFoundExplanationPage(): string {
  return `<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pembahasan Tidak Ditemukan</title>
  <style>
    ${SHARED_THEME_CSS}
    .box {
      max-width: 540px;
      margin: 64px auto;
      padding: 24px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
    }
    h1 { margin: 0 0 8px; font-size: 1.3rem; }
    p { margin: 0; color: var(--ink-muted); }
  </style>
</head>
<body>
  <main class="box">
    <h1>Pembahasan tidak ditemukan</h1>
    <p>Tautan pembahasan tidak valid atau soal sudah dihapus oleh admin.</p>
  </main>
</body>
</html>`;
}
