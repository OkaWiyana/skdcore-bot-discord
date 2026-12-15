import { useMemo } from "react";
import katex from "katex";
import { cn } from "@/lib/utils";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderKatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      output: "htmlAndMathml",
    });
  } catch {
    return escapeHtml(tex);
  }
}

function renderInlineFormatting(raw: string): string {
  const normalizedTags = raw
    .replace(/<\/?(?:strong|b)>/gi, "**")
    .replace(/<\/?(?:em|i)>/gi, "*");

  const mathTokens: string[] = [];
  let text = normalizedTags.replace(
    /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g,
    (_match, blockTex, inlineTex) => {
      const idx = mathTokens.length;
      if (typeof blockTex === "string") {
        mathTokens.push(`<span class="block my-2 overflow-x-auto">${renderKatex(blockTex, true)}</span>`);
      } else {
        mathTokens.push(renderKatex(String(inlineTex ?? ""), false));
      }
      return `@@MATH_${idx}@@`;
    },
  );

  // Also support bare \frac{A}{B} and frac(A, B) outside $...$ (as used in skdcore)
  text = text
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_m, num: string, den: string) => {
      const idx = mathTokens.length;
      mathTokens.push(renderKatex(`\\frac{${num}}{${den}}`, false));
      return `@@MATH_${idx}@@`;
    })
    .replace(/frac\(([^,()]+),\s*([^()]+)\)/g, (_m, num: string, den: string) => {
      const idx = mathTokens.length;
      mathTokens.push(renderKatex(`\\frac{${num.trim()}}{${den.trim()}}`, false));
      return `@@MATH_${idx}@@`;
    });

  const codeTokens: string[] = [];
  text = text.replace(/`([^`\n]+)`/g, (_m, code: string) => {
    const idx = codeTokens.length;
    codeTokens.push(
      `<code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.875em] text-foreground">${escapeHtml(code)}</code>`,
    );
    return `@@CODE_${idx}@@`;
  });

  // Preserve safe <u>...</u> underline tags across escaping
  const underlineTokens: string[] = [];
  text = text.replace(/<u>([\s\S]*?)<\/u>/gi, (_m, inner: string) => {
    const idx = underlineTokens.length;
    underlineTokens.push(`<u class="underline decoration-2 underline-offset-2">${renderInlineFormatting(inner)}</u>`);
    return `@@UNDER_${idx}@@`;
  });

  // Normalize arrows and algebraic * before italic parsing so 2*x isn't treated as italic
  const boldTokens: string[] = [];
  text = text.replace(/\*\*([^*\n]+?)\*\*/g, (_m, inner: string) => {
    const idx = boldTokens.length;
    boldTokens.push(inner);
    return `@@BOLD_${idx}@@`;
  });

  text = text
    .replace(/(?<=[0-9)])\s*\*\s*(?=[0-9a-zA-Z(])/g, " × ")
    .replace(/(?<=\b[a-zA-Z]\b)\s*\*\s*(?=[0-9([]|\b[a-zA-Z]\b)/g, " × ")
    .replace(/(?:<==>|<=>|<->)/g, " ↔ ")
    .replace(/(?:==>|=>)/g, " ⇒ ")
    .replace(/(?:<--|<-)/g, " ← ")
    .replace(/(?:-->|->)/g, " → ")
    .replace(/[ \t]*([↔⇒←→])[ \t]*/g, " $1 ")
    .replace(/^ ([↔⇒←→]) /gm, "$1 ");

  text = text.replace(/@@BOLD_(\d+)@@/g, (_m, i: string) => `**${boldTokens[Number(i)] ?? ""}**`);

  let escaped = escapeHtml(text);

  // Markdown links [label](https://...)
  escaped = escaped.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_m, label: string, url: string) =>
      `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-primary underline underline-offset-2 hover:opacity-80">${label}</a>`,
  );

  // Bold & italic
  escaped = escaped.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
  escaped = escaped.replace(/\*([^*\n]+?)\*/g, "<em>$1</em>");

  // Superscripts outside math mode: x^{2n}, x^(2), or 10^5
  escaped = escaped.replace(
    /([A-Za-z0-9)\]\u0370-\u03FF]+)\^\{([^{}\n]+)\}/g,
    "$1<sup>$2</sup>",
  );
  escaped = escaped.replace(
    /([A-Za-z0-9)\]\u0370-\u03FF]+)\^\(([^()\n]+)\)/g,
    "$1<sup>$2</sup>",
  );
  escaped = escaped.replace(
    /([A-Za-z0-9)\]\u0370-\u03FF]+)\^([A-Za-z0-9+-]+)/g,
    "$1<sup>$2</sup>",
  );

  // Subscripts outside math mode: x_{n-1}, x_1, H_2O
  escaped = escaped.replace(
    /(?<![A-Za-z0-9_/:])([A-Za-z0-9)\u0370-\u03FF]+)_\{([^{}\n]+)\}/g,
    "$1<sub>$2</sub>",
  );
  escaped = escaped.replace(
    /(?<![A-Za-z0-9_/:])([A-Za-z0-9)\u0370-\u03FF]+)_([0-9]{1,3}|[a-z])/g,
    "$1<sub>$2</sub>",
  );

  escaped = escaped.replace(/@@UNDER_(\d+)@@/g, (_m, i: string) => underlineTokens[Number(i)] ?? "");
  escaped = escaped.replace(/@@CODE_(\d+)@@/g, (_m, i: string) => codeTokens[Number(i)] ?? "");
  escaped = escaped.replace(/@@MATH_(\d+)@@/g, (_m, i: string) => mathTokens[Number(i)] ?? "");

  return escaped;
}

function renderStepsBlock(inner: string): string {
  const lines = inner
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return "";

  const rows = lines.map((line) => {
    const pipeIdx = line.indexOf("|");
    if (pipeIdx > -1) {
      const lhs = line.slice(0, pipeIdx).trim();
      const rest = line.slice(pipeIdx + 1).trim();
      const opMatch = /^([=≈≤≥:])\s*(.*)$/.exec(rest);
      const eq = opMatch ? opMatch[1] : "";
      const rhs = opMatch ? opMatch[2] : rest;
      return `<div class="step-row">
        <div class="step-lhs">${lhs ? renderInlineFormatting(lhs) : ""}</div>
        <div class="step-eq">${eq}</div>
        <div class="step-rhs">${renderInlineFormatting(rhs)}</div>
      </div>`;
    }

    const eqMatch = /^([^=≈≤≥:]*?)\s*([=≈≤≥:])\s*(.*)$/.exec(line);
    if (eqMatch) {
      const lhs = eqMatch[1].trim();
      const eq = eqMatch[2];
      const rhs = eqMatch[3].trim();
      return `<div class="step-row">
        <div class="step-lhs">${lhs ? renderInlineFormatting(lhs) : ""}</div>
        <div class="step-eq">${eq}</div>
        <div class="step-rhs">${renderInlineFormatting(rhs)}</div>
      </div>`;
    }
    return `<div class="step-row">
      <div class="step-lhs"></div>
      <div class="step-eq"></div>
      <div class="step-rhs">${renderInlineFormatting(line)}</div>
    </div>`;
  });

  return `<div class="math-steps">${rows.join("")}</div>`;
}

function isMarkdownTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(trimmed);
}

function isPlainPipeTableRow(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length >= 3 && !isMarkdownTableSeparator(trimmed);
}

function splitTableRow(line: string): string[] {
  const stripped = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return stripped.split("|").map((cell) => cell.trim());
}

function isHeaderlessTableStart(lines: string[], idx: number): boolean {
  if (!isPlainPipeTableRow(lines[idx])) return false;
  if (idx + 1 < lines.length && isPlainPipeTableRow(lines[idx + 1])) return true;
  return splitTableRow(lines[idx]).length >= 2;
}

export function renderRichTextToHtml(source: string): string {
  if (!source || !source.trim()) return "";

  // Extract [langkah]...[/langkah], [rumus]...[/rumus], and $$...$$ multi-line blocks first
  const blockTokens: string[] = [];
  let text = source.replace(/\[langkah\]([\s\S]*?)\[\/langkah\]/gi, (_m, inner: string) => {
    const idx = blockTokens.length;
    blockTokens.push(renderStepsBlock(inner));
    return `\n\n@@BLOCK_${idx}@@\n\n`;
  });

  text = text.replace(/\[rumus\]([\s\S]*?)\[\/rumus\]/gi, (_m, inner: string) => {
    const idx = blockTokens.length;
    const htmlLines = inner
      .trim()
      .split(/\r?\n/)
      .map((l) => renderInlineFormatting(l.trim()))
      .filter(Boolean)
      .join("<br/>");
    blockTokens.push(
      `<div class="my-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-sm font-semibold text-foreground">${htmlLines}</div>`,
    );
    return `\n\n@@BLOCK_${idx}@@\n\n`;
  });

  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, tex: string) => {
    const idx = blockTokens.length;
    blockTokens.push(`<div class="my-3 overflow-x-auto py-1">${renderKatex(tex, true)}</div>`);
    return `\n\n@@BLOCK_${idx}@@\n\n`;
  });

  const lines = text.split(/\r?\n/);
  const output: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const blockMatch = /^@@BLOCK_(\d+)@@$/.exec(trimmed);
    if (blockMatch) {
      output.push(blockTokens[Number(blockMatch[1])] ?? "");
      i += 1;
      continue;
    }

    // Markdown table (with header)
    if (trimmed.includes("|") && i + 1 < lines.length && isMarkdownTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(lines[i]);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && !isMarkdownTableSeparator(lines[i])) {
        bodyRows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const headHtml = `<thead><tr>${headers.map((cell) => `<th>${cell ? renderInlineFormatting(cell) : "&nbsp;"}</th>`).join("")}</tr></thead>`;
      const bodyHtml = bodyRows.length
        ? `<tbody>${bodyRows
            .map((row) => `<tr>${row.map((cell) => `<td>${cell ? renderInlineFormatting(cell) : "&nbsp;"}</td>`).join("")}</tr>`)
            .join("")}</tbody>`
        : "";
      output.push(`<div class="table-scroll"><table>${headHtml}${bodyHtml}</table></div>`);
      continue;
    }

    // Standalone aligned math lines e.g. "Kecepatan awal | = 210 ÷ 3"
    if (trimmed.includes("|") && !trimmed.startsWith("|") && !isMarkdownTableSeparator(trimmed)) {
      const stepLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim().includes("|") &&
        !lines[i].trim().startsWith("|") &&
        !isMarkdownTableSeparator(lines[i])
      ) {
        stepLines.push(lines[i].trim());
        i += 1;
      }
      output.push(renderStepsBlock(stepLines.join("\n")));
      continue;
    }

    // Headerless table (all cells normal, no header background)
    if (isHeaderlessTableStart(lines, i)) {
      const plainRows: string[][] = [];
      while (i < lines.length && isPlainPipeTableRow(lines[i])) {
        plainRows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const bodyHtml = `<tbody>${plainRows
        .map((row) => `<tr>${row.map((cell) => `<td>${cell ? renderInlineFormatting(cell) : "&nbsp;"}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
      output.push(`<div class="table-scroll"><table>${bodyHtml}</table></div>`);
      continue;
    }

    // Callout / blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      output.push(`<blockquote>${quoteLines.map((q) => renderInlineFormatting(q)).join("<br/>")}</blockquote>`);
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const tag = level === 1 ? "h3" : level === 2 ? "h4" : "h5";
      output.push(`<${tag} class="font-semibold text-foreground mt-4 mb-1.5">${renderInlineFormatting(headingMatch[2])}</${tag}>`);
      i += 1;
      continue;
    }

    // Bullet list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineFormatting(lines[i].trim().replace(/^[-*•]\s+/, ""))}</li>`);
        i += 1;
      }
      output.push(`<ul class="list-disc pl-5 space-y-1">${items.join("")}</ul>`);
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineFormatting(lines[i].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        i += 1;
      }
      output.push(`<ol class="list-decimal pl-5 space-y-1">${items.join("")}</ol>`);
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const nextTrimmed = lines[i].trim();
      if (
        !nextTrimmed ||
        /^@@BLOCK_\d+@@$/.test(nextTrimmed) ||
        nextTrimmed.startsWith(">") ||
        /^#{1,3}\s+/.test(nextTrimmed) ||
        /^[-*•]\s+/.test(nextTrimmed) ||
        /^\d+\.\s+/.test(nextTrimmed) ||
        (nextTrimmed.includes("|") && i + 1 < lines.length && isMarkdownTableSeparator(lines[i + 1])) ||
        isHeaderlessTableStart(lines, i)
      ) {
        break;
      }
      paraLines.push(renderInlineFormatting(lines[i]));
      i += 1;
    }
    output.push(`<p>${paraLines.join("<br/>")}</p>`);
  }

  return output.join("");
}

export interface RichMathProps {
  text: string;
  className?: string;
  inline?: boolean;
}

export function RichMath({ text, className, inline = false }: RichMathProps) {
  const html = useMemo(() => {
    if (inline) {
      return renderInlineFormatting(text);
    }
    return renderRichTextToHtml(text);
  }, [text, inline]);

  if (inline) {
    return <span className={cn("rich-prose inline", className)} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  return <div className={cn("rich-prose", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
