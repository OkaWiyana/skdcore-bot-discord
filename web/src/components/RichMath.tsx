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
  const mathTokens: string[] = [];
  let text = raw.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_match, blockTex, inlineTex) => {
    const idx = mathTokens.length;
    if (typeof blockTex === "string") {
      mathTokens.push(`<span class="block my-2 overflow-x-auto">${renderKatex(blockTex, true)}</span>`);
    } else {
      mathTokens.push(renderKatex(String(inlineTex ?? ""), false));
    }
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

  // Simple superscripts outside math mode: x^(2) or 10^5
  escaped = escaped.replace(
    /([A-Za-z0-9)\]])\^\(([^()\n]+)\)/g,
    "$1<sup>$2</sup>",
  );
  escaped = escaped.replace(
    /([A-Za-z0-9)\]])\^([A-Za-z0-9+-]+)/g,
    "$1<sup>$2</sup>",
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
    const eqIndex = line.indexOf("=");
    if (eqIndex > -1) {
      const lhs = line.slice(0, eqIndex).trim();
      const rhs = line.slice(eqIndex + 1).trim();
      return `<div class="step-row">
        <div class="step-lhs">${renderInlineFormatting(lhs)}</div>
        <div class="step-eq">=</div>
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

  // Extract [langkah]...[/langkah] and $$...$$ multi-line blocks first
  const blockTokens: string[] = [];
  let text = source.replace(/\[langkah\]([\s\S]*?)\[\/langkah\]/gi, (_m, inner: string) => {
    const idx = blockTokens.length;
    blockTokens.push(renderStepsBlock(inner));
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
