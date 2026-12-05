import type { JSONContent } from "@tiptap/core";

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function inlineStorageToHtml(raw: string): string {
  const tokens: string[] = [];

  let text = raw.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_m, blockTex, inlineTex) => {
    const tex = typeof blockTex === "string" ? blockTex.trim() : String(inlineTex ?? "").trim();
    const idx = tokens.length;
    tokens.push(`<span data-inline-math="true" data-tex="${escapeHtmlAttr(tex)}"></span>`);
    return `@@M_${idx}@@`;
  });

  const codeTokens: string[] = [];
  text = text.replace(/`([^`\n]+)`/g, (_m, code: string) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${escapeHtmlText(code)}</code>`);
    return `@@C_${idx}@@`;
  });

  const uTokens: string[] = [];
  text = text.replace(/<u>([\s\S]*?)<\/u>/gi, (_m, inner: string) => {
    const idx = uTokens.length;
    uTokens.push(`<u>${inlineStorageToHtml(inner)}</u>`);
    return `@@U_${idx}@@`;
  });

  let out = escapeHtmlText(text);
  out = out.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*\n]+?)\*/g, "<em>$1</em>");
  out = out.replace(/@@U_(\d+)@@/g, (_m, i: string) => uTokens[Number(i)] ?? "");
  out = out.replace(/@@C_(\d+)@@/g, (_m, i: string) => codeTokens[Number(i)] ?? "");
  out = out.replace(/@@M_(\d+)@@/g, (_m, i: string) => tokens[Number(i)] ?? "");
  return out;
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());
}

function isPlainPipeRow(line: string): boolean {
  const t = line.trim();
  return t.startsWith("|") && t.endsWith("|") && t.length >= 3 && !isTableSeparator(t);
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function isHeaderlessTableStart(lines: string[], idx: number): boolean {
  if (!isPlainPipeRow(lines[idx])) return false;
  if (idx + 1 < lines.length && isPlainPipeRow(lines[idx + 1])) return true;
  return splitTableCells(lines[idx]).length >= 2;
}

export function storageTextToEditorHtml(source: string): string {
  if (!source || !source.trim()) return "<p></p>";

  const blocks: string[] = [];
  let text = source.replace(/\[langkah\]([\s\S]*?)\[\/langkah\]/gi, (_m, inner: string) => {
    const rows = inner
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const idx = blocks.length;
    blocks.push(
      `<div data-steps-block="true" data-lines="${escapeHtmlAttr(JSON.stringify(rows))}"></div>`,
    );
    return `\n\n@@B_${idx}@@\n\n`;
  });

  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, tex: string) => {
    const idx = blocks.length;
    blocks.push(
      `<p><span data-inline-math="true" data-tex="${escapeHtmlAttr(tex.trim())}" data-display="true"></span></p>`,
    );
    return `\n\n@@B_${idx}@@\n\n`;
  });

  const lines = text.split(/\r?\n/);
  const htmlParts: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const bMatch = /^@@B_(\d+)@@$/.exec(trimmed);
    if (bMatch) {
      htmlParts.push(blocks[Number(bMatch[1])] ?? "");
      i += 1;
      continue;
    }

    if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableCells(lines[i]);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && !isTableSeparator(lines[i])) {
        bodyRows.push(splitTableCells(lines[i]));
        i += 1;
      }
      const headHtml = `<tr>${headers.map((h) => `<th><p>${inlineStorageToHtml(h)}</p></th>`).join("")}</tr>`;
      const bodyHtml = bodyRows
        .map((row) => `<tr>${row.map((c) => `<td><p>${inlineStorageToHtml(c)}</p></td>`).join("")}</tr>`)
        .join("");
      htmlParts.push(`<table><tbody>${headHtml}${bodyHtml}</tbody></table>`);
      continue;
    }

    if (isHeaderlessTableStart(lines, i)) {
      const plainRows: string[][] = [];
      while (i < lines.length && isPlainPipeRow(lines[i])) {
        plainRows.push(splitTableCells(lines[i]));
        i += 1;
      }
      const bodyHtml = plainRows
        .map((row) => `<tr>${row.map((c) => `<td><p>${inlineStorageToHtml(c)}</p></td>`).join("")}</tr>`)
        .join("");
      htmlParts.push(`<table><tbody>${bodyHtml}</tbody></table>`);
      continue;
    }

    if (trimmed.startsWith(">")) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(inlineStorageToHtml(lines[i].trim().replace(/^>\s?/, "")));
        i += 1;
      }
      htmlParts.push(`<blockquote><p>${qLines.join("<br />")}</p></blockquote>`);
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(
          `<li><p>${inlineStorageToHtml(lines[i].trim().replace(/^[-*•]\s+/, ""))}</p></li>`,
        );
        i += 1;
      }
      htmlParts.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(
          `<li><p>${inlineStorageToHtml(lines[i].trim().replace(/^\d+\.\s+/, ""))}</p></li>`,
        );
        i += 1;
      }
      htmlParts.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^@@B_\d+@@$/.test(next) ||
        next.startsWith(">") ||
        /^[-*•]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        (next.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) ||
        isHeaderlessTableStart(lines, i)
      ) {
        break;
      }
      paraLines.push(inlineStorageToHtml(lines[i]));
      i += 1;
    }
    htmlParts.push(`<p>${paraLines.join("<br />")}</p>`);
  }

  return htmlParts.length > 0 ? htmlParts.join("") : "<p></p>";
}

function serializeInlineNodes(nodes: JSONContent[] | undefined): string {
  if (!nodes || nodes.length === 0) return "";
  return nodes
    .map((node) => {
      if (node.type === "hardBreak") return "\n";
      if (node.type === "inlineMath") {
        const tex = String(node.attrs?.tex ?? "").trim();
        const display = Boolean(node.attrs?.display);
        if (!tex) return "";
        return display ? `\n$$\n${tex}\n$$\n` : `$${tex}$`;
      }
      if (node.type === "text") {
        let txt = node.text ?? "";
        const marks = node.marks ?? [];
        const hasCode = marks.some((m) => m.type === "code");
        const hasBold = marks.some((m) => m.type === "bold");
        const hasItalic = marks.some((m) => m.type === "italic");
        const hasUnderline = marks.some((m) => m.type === "underline");

        if (hasCode) txt = `\`${txt}\``;
        if (hasBold) txt = `**${txt}**`;
        if (hasItalic) txt = `*${txt}*`;
        if (hasUnderline) txt = `<u>${txt}</u>`;
        return txt;
      }
      return serializeInlineNodes(node.content);
    })
    .join("");
}

function serializeTableNode(tableNode: JSONContent): string {
  const rows = tableNode.content ?? [];
  if (rows.length === 0) return "";

  const hasHeader = (rows[0]?.content ?? []).some((cell) => cell.type === "tableHeader");

  const matrix: string[][] = rows.map((row) =>
    (row.content ?? []).map((cell) => {
      const cellText = (cell.content ?? [])
        .map((p) => serializeInlineNodes(p.content))
        .join(" ")
        .replace(/\n+/g, " ")
        .replace(/\|/g, "/")
        .trim();
      return cellText;
    }),
  );

  const colCount = Math.max(...matrix.map((r) => r.length), 1);
  const padRow = (r: string[]) =>
    Array.from({ length: colCount }, (_, i) => r[i] ?? "");

  if (!hasHeader) {
    return matrix.map((r) => `| ${padRow(r).join(" | ")} |`).join("\n");
  }

  const header = `| ${padRow(matrix[0]).join(" | ")} |`;
  const sep = `| ${Array.from({ length: colCount }, () => ":---").join(" | ")} |`;
  const body = matrix
    .slice(1)
    .map((r) => `| ${padRow(r).join(" | ")} |`)
    .join("\n");

  return body ? `${header}\n${sep}\n${body}` : `${header}\n${sep}`;
}

export function tiptapJsonToStorageText(doc: JSONContent): string {
  const blocks = doc.content ?? [];
  const parts: string[] = [];

  for (const node of blocks) {
    if (node.type === "paragraph") {
      const line = serializeInlineNodes(node.content);
      parts.push(line);
      continue;
    }

    if (node.type === "heading") {
      const level = Number(node.attrs?.level ?? 2);
      const prefix = "#".repeat(Math.min(3, Math.max(1, level)));
      parts.push(`${prefix} ${serializeInlineNodes(node.content)}`);
      continue;
    }

    if (node.type === "blockquote") {
      const innerLines = (node.content ?? [])
        .map((p) => serializeInlineNodes(p.content))
        .join("\n")
        .split(/\r?\n/)
        .map((l) => `> ${l}`);
      parts.push(innerLines.join("\n"));
      continue;
    }

    if (node.type === "bulletList") {
      const items = (node.content ?? []).map((li) => {
        const txt = (li.content ?? []).map((c) => serializeInlineNodes(c.content)).join(" ").trim();
        return `- ${txt}`;
      });
      parts.push(items.join("\n"));
      continue;
    }

    if (node.type === "orderedList") {
      const items = (node.content ?? []).map((li, idx) => {
        const txt = (li.content ?? []).map((c) => serializeInlineNodes(c.content)).join(" ").trim();
        return `${idx + 1}. ${txt}`;
      });
      parts.push(items.join("\n"));
      continue;
    }

    if (node.type === "table") {
      const mdTable = serializeTableNode(node);
      if (mdTable) parts.push(mdTable);
      continue;
    }

    if (node.type === "stepsBlock") {
      const lines = Array.isArray(node.attrs?.lines)
        ? (node.attrs.lines as string[]).map((l) => l.trim()).filter(Boolean)
        : [];
      if (lines.length > 0) {
        parts.push(`[langkah]\n${lines.join("\n")}\n[/langkah]`);
      }
      continue;
    }
  }

  return parts.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
