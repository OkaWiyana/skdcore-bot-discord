import { MentionTarget, OptionLetter, QuestionRow, StatsSummary } from "./types";

const DISCORD_API_BASE = "https://discord.com/api/v10";

export function buildMentionPayload(
  mention: MentionTarget = "none",
  roleId?: string | null
): { content?: string; allowed_mentions: Record<string, unknown> } {
  if (mention === "everyone") {
    return {
      content: "@everyone Soal latihan baru sudah tersedia!",
      allowed_mentions: { parse: ["everyone"] },
    };
  }
  if (mention === "here") {
    return {
      content: "@here Soal latihan baru sudah tersedia!",
      allowed_mentions: { parse: ["everyone"] },
    };
  }
  if (mention === "role") {
    const cleanRoleId = (roleId ?? "").trim();
    if (!/^\d{15,25}$/.test(cleanRoleId)) {
      throw new Error(
        "ID Role Discord tidak valid. Isi Role ID berupa angka (atau set secret DISCORD_PING_ROLE_ID)."
      );
    }
    return {
      content: `<@&${cleanRoleId}> Soal latihan baru sudah tersedia!`,
      allowed_mentions: { roles: [cleanRoleId] },
    };
  }
  return {
    allowed_mentions: { parse: [] },
  };
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  n: "ⁿ",
  "-": "⁻",
  "+": "⁺",
};

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, Math.max(0, maxLength - 3)) + "...";
}

export function resolveAbsoluteUrl(
  rawUrl: string | null | undefined,
  origin: string
): string | null {
  if (!rawUrl || rawUrl.trim().length === 0) return null;
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${origin.replace(/\/+$/, "")}${trimmed}`;
  return null;
}

export function getCategoryEmbedColor(
  category: string | null | undefined,
  isClosed = false
): number {
  if (isClosed) return 0x64748b; // Slate abu-abu saat ditutup
  const norm = (category ?? "").toLowerCase();
  if (
    /\b(tiu|numerik|aritmatika|aljabar|matematika|logika|silogisme|figural)\b/.test(
      norm
    ) ||
    norm.includes("deret")
  ) {
    return 0x2563eb; // Biru untuk TIU / Deret Angka
  }
  if (
    /\b(twk|wawasan|kebangsaan|pancasila|uud|sejarah|nkri|bhinneka|nasionalisme)\b/.test(
      norm
    )
  ) {
    return 0x16a34a; // Hijau untuk TWK
  }
  if (/\b(tkp|kepribadian|pelayanan|jejaring|sosial|profesionalisme)\b/.test(norm)) {
    return 0xeab308; // Kuning untuk TKP
  }
  return 0x0891b2; // Teal netral untuk Umum / kategori lain
}

export function computeStats(total: number, correctCount: number): StatsSummary {
  if (total <= 0) {
    return { total: 0, correctCount: 0, correctPct: 0, wrongPct: 0 };
  }
  const correctPct = Math.round((correctCount / total) * 100);
  return {
    total,
    correctCount,
    correctPct,
    wrongPct: 100 - correctPct,
  };
}

export function formatStatsFooter(stats: StatsSummary): string {
  return `📊 Benar: ${stats.correctPct}% | Salah: ${stats.wrongPct}% (${stats.total} peserta)`;
}

function buildProgressBar(pct: number): string {
  const filled = Math.round(pct / 10);
  return "▰".repeat(filled) + "▱".repeat(10 - filled);
}

export function getAvailableOptions(
  q: Pick<QuestionRow, "option_a" | "option_b" | "option_c" | "option_d" | "option_e">
): Array<{ letter: OptionLetter; text: string }> {
  const options: Array<{ letter: OptionLetter; text: string }> = [
    { letter: "A", text: q.option_a },
    { letter: "B", text: q.option_b },
    { letter: "C", text: q.option_c },
    { letter: "D", text: q.option_d },
  ];
  if (q.option_e && q.option_e.trim().length > 0) {
    options.push({ letter: "E", text: q.option_e.trim() });
  }
  return options;
}

function toUnicodeSuperscripts(text: string): string {
  return text.replace(/\^(-?[0-9n+]+)/g, (_, exp: string) =>
    exp
      .split("")
      .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
      .join("")
  );
}

function formatStepBlocksForDiscord(text: string): string {
  // Support both [langkah]...[/langkah] and [langkah] until blank line
  return text.replace(
    /\[langkah\]\s*\r?\n([\s\S]*?)(?:\r?\n\s*\[\/langkah\]|(?=\r?\n\r?\n)|$)/gi,
    (_, block: string) => {
      const rawLines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (rawLines.length === 0) return "";

      const parsed = rawLines.map((line) => {
        const pipeIdx = line.indexOf("|");
        if (pipeIdx !== -1) {
          return {
            left: line.slice(0, pipeIdx).trim(),
            right: line.slice(pipeIdx + 1).trim(),
          };
        }
        const eqIdx = line.indexOf("=");
        if (eqIdx !== -1) {
          return {
            left: line.slice(0, eqIdx).trim(),
            right: line.slice(eqIdx).trim(),
          };
        }
        return { left: line, right: "" };
      });

      const maxLeft = parsed.reduce((m, r) => Math.max(m, r.left.length), 0);
      const formattedLines = parsed.map((r) => {
        if (!r.right) return r.left;
        const pad = " ".repeat(Math.max(0, maxLeft - r.left.length));
        return `${r.left}${pad}${maxLeft > 0 ? " " : ""}${r.right}`;
      });
      return "```\n" + formattedLines.join("\n") + "\n```";
    }
  );
}

function formatMarkdownTablesForDiscord(text: string): string {
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (
      line.startsWith("|") &&
      line.endsWith("|") &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
    ) {
      const tableLines: string[] = [];
      tableLines.push(line);
      i += 2; // skip header & separator row
      while (i < lines.length) {
        const row = lines[i].trim();
        if (!row.startsWith("|") || !row.endsWith("|")) break;
        tableLines.push(row);
        i++;
      }

      const rows = tableLines.map((r) =>
        r
          .slice(1, -1)
          .split("|")
          .map((c) => c.trim())
      );
      const colCount = rows.reduce((m, r) => Math.max(m, r.length), 0);
      const widths = Array.from({ length: colCount }, (_, col) =>
        rows.reduce((m, r) => Math.max(m, (r[col] ?? "").length), 0)
      );

      const formatted = rows.map((r, rowIdx) => {
        const lineStr = Array.from({ length: colCount }, (_, col) => {
          const val = r[col] ?? "";
          return val + " ".repeat(Math.max(0, widths[col] - val.length));
        }).join(" | ");
        if (rowIdx === 0) {
          const sep = widths.map((w) => "-".repeat(Math.max(1, w))).join("-+-");
          return `${lineStr}\n${sep}`;
        }
        return lineStr;
      });

      out.push("```\n" + formatted.join("\n") + "\n```");
      continue;
    }

    out.push(lines[i]);
    i++;
  }

  return out.join("\n");
}

// Convert LaTeX, superscripts, tables, and [langkah] blocks into clean Discord chat text.
export function toDiscordPlainText(text: string): string {
  const withTables = formatMarkdownTablesForDiscord(text);
  const withSteps = formatStepBlocksForDiscord(withTables);
  const cleaned = withSteps
    .replace(/<\/?u>/gi, "__")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\pm/g, "±")
    .replace(/\\cdot/g, "·")
    .replace(/\\neq/g, "≠")
    .replace(/\\leq/g, "≤")
    .replace(/\\geq/g, "≥")
    .replace(/\\approx/g, "≈")
    .replace(/\\pi/g, "π")
    .replace(/\\rightarrow/g, "→")
    .replace(/\\Rightarrow/g, "⇒")
    .replace(/\$\$([\s\S]*?)\$\$/g, "$1")
    .replace(/\$([^$\n]+)\$/g, "$1");

  return toUnicodeSuperscripts(cleaned);
}

export function buildQuestionEmbeds(
  q: QuestionRow,
  stats: StatsSummary,
  origin: string
): Array<Record<string, unknown>> {
  const options = getAvailableOptions(q);
  const optionsBlock = options
    .map((opt) => `**\`${opt.letter}\`**  ${toDiscordPlainText(opt.text)}`)
    .join("\n");

  const questionImage = resolveAbsoluteUrl(q.question_image_url, origin);
  const category = q.category?.trim();
  const titleText = category ? `Latihan Soal · ${category}` : "Latihan Soal";
  const resolvedTitle = truncate(
    q.is_closed === 1 ? `${titleText} (Ditutup)` : titleText,
    256
  );
  const color = getCategoryEmbedColor(q.category, q.is_closed === 1);
  const statsFields = [
    {
      name: "Statistik Jawaban",
      value: `${buildProgressBar(stats.correctPct)}\nBenar **${stats.correctPct}%** · Salah **${stats.wrongPct}%**`,
      inline: true,
    },
    {
      name: "Partisipasi",
      value: `**${stats.total}** peserta\nStatus: **${
        q.is_closed === 1 ? "Ditutup" : "Terbuka"
      }**`,
      inline: true,
    },
  ];
  const footer = {
    text: truncate(formatStatsFooter(stats), 2048),
  };

  // When a question image exists, split into 2 stacked embeds so the image
  // sits directly under the question and above the A-E options.
  if (questionImage) {
    return [
      {
        title: resolvedTitle,
        description: truncate(toDiscordPlainText(q.question), 4096),
        color,
        image: { url: questionImage },
      },
      {
        description: truncate(`**Pilihan Jawaban**\n${optionsBlock}`, 4096),
        color,
        fields: statsFields,
        footer,
      },
    ];
  }

  return [
    {
      title: resolvedTitle,
      description: truncate(
        `${toDiscordPlainText(q.question)}\n\n${optionsBlock}`,
        4096
      ),
      color,
      fields: statsFields,
      footer,
    },
  ];
}

export function buildQuestionComponents(q: QuestionRow) {
  const options = getAvailableOptions(q);
  const isClosed = q.is_closed === 1;
  return [
    {
      type: 1,
      components: options.map((opt) => ({
        type: 2,
        style: 2,
        label: opt.letter,
        custom_id: `ans:${q.id}:${opt.letter}`,
        disabled: isClosed,
      })),
    },
  ];
}

export function buildEphemeralFeedbackData(params: {
  question: QuestionRow;
  origin: string;
  mode: "correct" | "wrong" | "locked" | "closed";
  selectedOption?: OptionLetter;
  previousOption?: OptionLetter;
  previousIsCorrect?: boolean;
}) {
  const { question, origin, mode, selectedOption, previousOption, previousIsCorrect } =
    params;

  let title = "Hasil Jawaban";
  let color = getCategoryEmbedColor(question.category, false);
  const headerLines: string[] = [];

  if (mode === "correct") {
    title = `Jawaban Benar (Opsi ${selectedOption})`;
    color = 0x16a34a;
    headerLines.push(`Pilihan kamu **${selectedOption}** tepat.`);
  } else if (mode === "wrong") {
    title = `Jawaban Belum Tepat (Opsi ${selectedOption})`;
    color = 0xdc2626;
    headerLines.push(
      `Pilihan kamu **${selectedOption}**. Kunci jawaban yang benar adalah **${question.correct_option}**.`
    );
  } else if (mode === "locked") {
    title = "Jawaban Sudah Terkunci";
    color = getCategoryEmbedColor(question.category, false);
    headerLines.push(
      `Kamu sudah menjawab soal ini sebelumnya dengan pilihan **${previousOption}** (${
        previousIsCorrect ? "Benar" : "Salah"
      }). Jawaban tidak dapat diubah.`,
      `Kunci jawaban: **${question.correct_option}**`
    );
  } else {
    title = "Kuis Sudah Ditutup";
    color = 0x64748b;
    headerLines.push(
      `Admin telah menutup soal ini. Kunci jawaban: **${question.correct_option}**`
    );
  }

  const plainExplanation = toDiscordPlainText(question.explanation);
  const description = truncate(
    `${headerLines.join("\n")}\n\n**Pembahasan:**\n${plainExplanation}`,
    3900
  );

  const explanationImage = resolveAbsoluteUrl(
    question.explanation_image_url,
    origin
  );

  const embed: Record<string, unknown> = {
    title,
    description,
    color,
    footer: {
      text: "Untuk tampilan pecahan, rumus KaTeX, dan gambar lebih lega, buka halaman pembahasan di bawah.",
    },
  };

  if (explanationImage) {
    embed.image = { url: explanationImage };
  }

  return {
    flags: 64,
    embeds: [embed],
    components: [
      {
        type: 1,
        components: [
          {
            type: 2,
            style: 5,
            label: "Buka Pembahasan & Rumus",
            url: `${origin.replace(/\/+$/, "")}/q/${question.slug}`,
          },
        ],
      },
    ],
  };
}

export async function discordRequest(
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  botToken: string,
  body?: unknown
): Promise<Response> {
  return fetch(`${DISCORD_API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}
