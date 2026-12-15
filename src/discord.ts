import {
  CategoryStatEntry,
  LeaderboardEntry,
  MentionTarget,
  OptionLetter,
  QuestionRow,
  StatsSummary,
} from "./types";

const DISCORD_API_BASE = "https://discord.com/api/v10";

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
  i: "ⁱ",
  "-": "⁻",
  "+": "⁺",
  "=": "⁼",
  "(": "⁽",
  ")": "⁾",
};

const SUBSCRIPT_MAP: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
  a: "ₐ",
  e: "ₑ",
  o: "ₒ",
  x: "ₓ",
  n: "ₙ",
  i: "ᵢ",
  "-": "₋",
  "+": "₊",
  "=": "₌",
  "(": "₍",
  ")": "₎",
};

export const SLASH_COMMANDS_DEFINITION = [
  {
    name: "leaderboard",
    description: "Lihat peringkat skor teratas peserta latihan soal CPNS",
    options: [
      {
        name: "periode",
        description: "Rentang waktu klasemen",
        type: 3, // STRING
        required: false,
        choices: [
          { name: "Semua Waktu", value: "semua" },
          { name: "30 Hari Terakhir", value: "bulan" },
          { name: "7 Hari Terakhir", value: "minggu" },
        ],
      },
    ],
  },
  {
    name: "skor",
    description: "Lihat total poin, akurasi, dan rincian skormu per kategori",
  },
];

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
  if (isClosed) return 0x64748b;
  const norm = (category ?? "").toLowerCase();
  if (
    /\b(tiu|numerik|aritmatika|aljabar|matematika|logika|silogisme|figural)\b/.test(
      norm
    ) ||
    norm.includes("deret")
  ) {
    return 0x2563eb;
  }
  if (
    /\b(twk|wawasan|kebangsaan|pancasila|uud|sejarah|nkri|bhinneka|nasionalisme)\b/.test(
      norm
    )
  ) {
    return 0x16a34a;
  }
  if (/\b(tkp|kepribadian|pelayanan|jejaring|sosial|profesionalisme)\b/.test(norm)) {
    return 0xeab308;
  }
  return 0x0891b2;
}

export function computeStats(
  total: number,
  correctCount: number,
  totalPoints = 0
): StatsSummary {
  if (total <= 0) {
    return { total: 0, correctCount: 0, correctPct: 0, wrongPct: 0, avgScore: 0 };
  }
  const correctPct = Math.round((correctCount / total) * 100);
  const avgScore = Math.round((totalPoints / total) * 10) / 10;
  return {
    total,
    correctCount,
    correctPct,
    wrongPct: 100 - correctPct,
    avgScore,
  };
}

export function formatStatsFooter(
  stats: StatsSummary,
  questionType: "standard" | "tkp" = "standard"
): string {
  if (questionType === "tkp") {
    return `📊 Rata-rata Skor: ${stats.avgScore}/5 | Skor 5: ${stats.correctPct}% (${stats.total} peserta)`;
  }
  return `📊 Benar: ${stats.correctPct}% | Salah: ${stats.wrongPct}% (${stats.total} peserta)`;
}

function buildProgressBar(pct: number): string {
  const filled = Math.round(pct / 10);
  return "▰".repeat(filled) + "▱".repeat(10 - filled);
}

export function getOptionScore(q: QuestionRow, letter: OptionLetter): number {
  if (q.question_type === "tkp") {
    const map: Record<OptionLetter, number> = {
      A: q.score_a,
      B: q.score_b,
      C: q.score_c,
      D: q.score_d,
      E: q.score_e,
    };
    return map[letter] ?? 0;
  }
  return letter === q.correct_option ? 5 : 0;
}

export function parseSqliteUtcToUnix(sqliteDt: string | null | undefined): number | null {
  if (!sqliteDt) return null;
  const normalized = sqliteDt.includes("T")
    ? sqliteDt
    : sqliteDt.replace(" ", "T") + "Z";
  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) return null;
  return Math.floor(ms / 1000);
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

function mapUnicodeChars(raw: string, map: Record<string, string>): string | null {
  let out = "";
  for (const ch of raw) {
    const mapped = map[ch];
    if (!mapped) return null;
    out += mapped;
  }
  return out;
}

function toUnicodeSuperscriptsAndSubscripts(text: string): string {
  // Handle x^{...}, x^(...), x^2
  let res = text.replace(
    /([A-Za-z0-9)\]\u0370-\u03FF⁰¹²³⁴⁵⁶⁷⁸⁹]+)\s*\^\s*(\{[^}]+\}|\([^)]+\)|-?[A-Za-z0-9]+)/g,
    (_m, base: string, rawExp: string) => {
      const clean = rawExp.replace(/^[\{\(]|[\}\)]$/g, "").trim();
      const mapped = mapUnicodeChars(clean, SUPERSCRIPT_MAP);
      if (mapped) return `${base}${mapped}`;
      return `${base}^(${clean})`;
    }
  );

  // Handle x_{...}, x_(...), x_1, H_2O (skip URLs/markdown tokens)
  res = res.replace(
    /(?<![A-Za-z0-9_/:])([A-Za-z0-9)\u0370-\u03FF]+)_(\{[^}]+\}|\([^)]+\)|[0-9]{1,3}|[a-z])/g,
    (_m, base: string, rawSub: string) => {
      const clean = rawSub.replace(/^[\{\(]|[\}\)]$/g, "").trim();
      const mapped = mapUnicodeChars(clean, SUBSCRIPT_MAP);
      if (mapped) return `${base}${mapped}`;
      return `${base}_${clean}`;
    }
  );

  return res;
}

function splitAlignStepLine(line: string): { left: string; right: string } {
  const pipeIdx = line.indexOf("|");
  if (pipeIdx !== -1) {
    return {
      left: line.slice(0, pipeIdx).trim(),
      right: line.slice(pipeIdx + 1).trim(),
    };
  }
  const eqMatch = line.match(/^([^=≈≤≥:]*?)\s*([=≈≤≥:].*)$/);
  if (eqMatch) {
    return {
      left: eqMatch[1].trim(),
      right: eqMatch[2].trim(),
    };
  }
  return { left: line, right: "" };
}

function formatAlignRowsAsCodeBlock(rows: Array<{ left: string; right: string }>): string {
  if (rows.length === 0) return "";
  const maxLeft = rows.reduce((m, r) => Math.max(m, r.left.length), 0);
  const formattedLines = rows.map((r) => {
    if (!r.right) return r.left;
    const pad = " ".repeat(Math.max(0, maxLeft - r.left.length));
    return `${r.left}${pad}${maxLeft > 0 ? " " : ""}${r.right}`;
  });
  return "```\n" + formattedLines.join("\n") + "\n```";
}

function formatStepBlocksForDiscord(text: string): string {
  // Support both inline [langkah]a = b[/langkah] and multiline [langkah]...[/langkah]
  const withExplicitBlocks = text.replace(
    /\[langkah\]([\s\S]*?)(?:\[\/langkah\]|(?=\r?\n\r?\n)|$)/gi,
    (_, block: string) => {
      const rawLines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (rawLines.length === 0) return "";
      const parsed = rawLines.map(splitAlignStepLine);
      return "\n" + formatAlignRowsAsCodeBlock(parsed) + "\n";
    }
  );

  // Also detect standalone aligned lines like "Kecepatan awal | = 210 ÷ 3" outside code blocks
  const lines = withExplicitBlocks.split(/\r?\n/);
  const out: string[] = [];
  let inCodeFence = false;
  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("```")) {
      inCodeFence = !inCodeFence;
      out.push(lines[i]);
      i++;
      continue;
    }
    if (!inCodeFence && trimmed.includes("|") && !trimmed.startsWith("|")) {
      const alignRows: Array<{ left: string; right: string }> = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (!cur || !cur.includes("|") || cur.startsWith("|") || cur.startsWith("```")) break;
        const pipeIdx = cur.indexOf("|");
        alignRows.push({
          left: cur.slice(0, pipeIdx).trim(),
          right: cur.slice(pipeIdx + 1).trim(),
        });
        i++;
      }
      out.push(formatAlignRowsAsCodeBlock(alignRows));
      continue;
    }
    out.push(lines[i]);
    i++;
  }

  return out.join("\n");
}

function formatMarkdownTablesForDiscord(text: string): string {
  const isSep = (line: string) => /^\|[\s:|-]+\|$/.test(line.trim());
  const isPipeRow = (line: string) => {
    const t = line.trim();
    return t.startsWith("|") && t.endsWith("|") && t.length >= 3 && !isSep(t);
  };
  const splitCells = (line: string) =>
    line.trim().slice(1, -1).split("|").map((c) => c.trim());

  const formatRows = (tableLines: string[], withHeaderDivider: boolean) => {
    const rows = tableLines.map(splitCells);
    const colCount = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const widths = Array.from({ length: colCount }, (_, col) =>
      rows.reduce((m, r) => Math.max(m, (r[col] ?? "").length), 0)
    );

    const formatted = rows.map((r, rowIdx) => {
      const lineStr = Array.from({ length: colCount }, (_, col) => {
        const val = r[col] ?? "";
        return val + " ".repeat(Math.max(0, widths[col] - val.length));
      }).join(" | ");
      if (withHeaderDivider && rowIdx === 0) {
        const sep = widths.map((w) => "-".repeat(Math.max(1, w))).join("-+-");
        return `${lineStr}\n${sep}`;
      }
      return lineStr;
    });

    return "```\n" + formatted.join("\n") + "\n```";
  };

  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (
      line.startsWith("|") &&
      line.endsWith("|") &&
      i + 1 < lines.length &&
      isSep(lines[i + 1])
    ) {
      const tableLines: string[] = [line];
      i += 2;
      while (i < lines.length) {
        const row = lines[i].trim();
        if (!row.startsWith("|") || !row.endsWith("|")) break;
        tableLines.push(row);
        i++;
      }
      out.push(formatRows(tableLines, true));
      continue;
    }

    if (
      isPipeRow(line) &&
      ((i + 1 < lines.length && isPipeRow(lines[i + 1])) ||
        splitCells(line).length >= 2)
    ) {
      const tableLines: string[] = [line];
      i += 1;
      while (i < lines.length && isPipeRow(lines[i])) {
        tableLines.push(lines[i].trim());
        i++;
      }
      out.push(formatRows(tableLines, false));
      continue;
    }

    out.push(lines[i]);
    i++;
  }

  return out.join("\n");
}

function formatFractionForDiscord(num: string, den: string): string {
  const n = num.trim();
  const d = den.trim();
  const simple = /^[A-Za-z0-9]+$/;
  return `${simple.test(n) ? n : `(${n})`}/${simple.test(d) ? d : `(${d})`}`;
}

export function toDiscordPlainText(text: string): string {
  if (!text) return "";

  // 1. Protect code blocks & inline formatting before transforming math symbols
  let working = text
    .replace(/<\/?strong>/gi, "**")
    .replace(/<\/?em>/gi, "*")
    .replace(/<\/?b>/gi, "**")
    .replace(/<\/?i>/gi, "*")
    .replace(/<\/?u>/gi, "__");

  // 2. Format [rumus]...[/rumus] as a neat Discord quote callout
  working = working.replace(/\[rumus\]([\s\S]*?)\[\/rumus\]/gi, (_m, inner: string) => {
    const lines = inner
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return "";
    if (lines.length === 1) return `\n> **Rumus:** ${lines[0]}\n`;
    return `\n> **Rumus:**\n${lines.map((l) => `> ${l}`).join("\n")}\n`;
  });

  // 3. Tables & [langkah] blocks
  const withTables = formatMarkdownTablesForDiscord(working);
  const withSteps = formatStepBlocksForDiscord(withTables);

  // 4. Clean LaTeX, fractions, arrows, algebraic multiplication (without breaking *italic* or **bold**)
  const mdTokens: string[] = [];
  let cleaned = withSteps
    .replace(/\*\*([^*\n]+?)\*\*/g, (m) => {
      const idx = mdTokens.length;
      mdTokens.push(m);
      return `@@MD_${idx}@@`;
    })
    .replace(/(?<![0-9A-Za-z*])\*([^\s*](?:[^*\n]*?[^\s*])?)\*(?!\*)/g, (m) => {
      const idx = mdTokens.length;
      mdTokens.push(m);
      return `@@MD_${idx}@@`;
    });

  cleaned = cleaned
    .replace(/(?<=[0-9)])\s*\*\s*(?=[0-9a-zA-Z(])/g, " × ")
    .replace(/(?<=\b[a-zA-Z]\b)\s*\*\s*(?=[0-9([]|\b[a-zA-Z]\b)/g, " × ")
    .replace(/@@MD_(\d+)@@/g, (_m, i: string) => mdTokens[Number(i)] ?? "")
    .replace(/(?:<==>|<=>|<->)/g, " ↔ ")
    .replace(/(?:==>|=>)/g, " ⇒ ")
    .replace(/(?:<--|<-)/g, " ← ")
    .replace(/(?:-->|->)/g, " → ")
    .replace(/[ \t]*([↔⇒←→])[ \t]*/g, " $1 ")
    .replace(/^ ([↔⇒←→]) /gm, "$1 ")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_m, a: string, b: string) =>
      formatFractionForDiscord(a, b)
    )
    .replace(/frac\(([^,()]+),\s*([^()]+)\)/g, (_m, a: string, b: string) =>
      formatFractionForDiscord(a, b)
    )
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
    .replace(/\$([^$\n]+)\$/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return toUnicodeSuperscriptsAndSubscripts(cleaned);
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
  const baseTitle = category ? `Latihan Soal · ${category}` : "Latihan Soal";
  const resolvedTitle = truncate(
    q.is_closed === 1 ? `${baseTitle} (Ditutup)` : baseTitle,
    256
  );
  const color = getCategoryEmbedColor(q.category, q.is_closed === 1);

  const isTkp = q.question_type === "tkp";
  const statsBar = isTkp
    ? `${buildProgressBar((stats.avgScore / 5) * 100)}\nRata-rata **${stats.avgScore}/5** · Poin 5: **${stats.correctPct}%**`
    : `${buildProgressBar(stats.correctPct)}\nBenar **${stats.correctPct}%** · Salah **${stats.wrongPct}%**`;

  const closeUnix = parseSqliteUtcToUnix(q.closes_at);
  const deadlineLine =
    q.is_closed === 0 && closeUnix ? `\nTutup <t:${closeUnix}:R>` : "";

  const statsFields = [
    {
      name: isTkp ? "Statistik Skor TKP" : "Statistik Jawaban",
      value: statsBar,
      inline: true,
    },
    {
      name: "Partisipasi",
      value: `**${stats.total}** peserta\nStatus: **${
        q.is_closed === 1 ? "Ditutup" : "Terbuka"
      }**${deadlineLine}`,
      inline: true,
    },
  ];
  const footer = {
    text: truncate(formatStatsFooter(stats, q.question_type), 2048),
  };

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
  mode: "correct" | "wrong" | "tkp_scored" | "locked" | "closed";
  selectedOption?: OptionLetter;
  awardedPoints?: number;
  previousOption?: OptionLetter;
  previousIsCorrect?: boolean;
  previousPoints?: number;
}) {
  const {
    question,
    origin,
    mode,
    selectedOption,
    awardedPoints,
    previousOption,
    previousIsCorrect,
    previousPoints,
  } = params;

  const isTkp = question.question_type === "tkp";
  let title = "Hasil Jawaban";
  let color = getCategoryEmbedColor(question.category, false);
  const headerLines: string[] = [];

  if (mode === "tkp_scored" && selectedOption) {
    const pts = awardedPoints ?? getOptionScore(question, selectedOption);
    title = `Skor TKP Kamu: ${pts}/5 (Opsi ${selectedOption})`;
    color = pts >= 5 ? 0x16a34a : pts >= 3 ? 0xeab308 : 0xdc2626;
    const scoreBreakdown = getAvailableOptions(question)
      .map((o) => `${o.letter}(${getOptionScore(question, o.letter)})`)
      .join(" · ");
    headerLines.push(
      `Pilihan kamu **${selectedOption}** bernilai **${pts} poin**.`,
      `Opsi poin tertinggi (5): **${question.correct_option}** · Rincian poin: ${scoreBreakdown}`
    );
  } else if (mode === "correct") {
    title = `Jawaban Benar · +5 Poin (Opsi ${selectedOption})`;
    color = 0x16a34a;
    headerLines.push(`Pilihan kamu **${selectedOption}** tepat (+5 poin SKD).`);
  } else if (mode === "wrong") {
    title = `Jawaban Belum Tepat · 0 Poin (Opsi ${selectedOption})`;
    color = 0xdc2626;
    headerLines.push(
      `Pilihan kamu **${selectedOption}**. Kunci jawaban yang benar adalah **${question.correct_option}**.`
    );
  } else if (mode === "locked") {
    title = "Jawaban Sudah Terkunci";
    color = getCategoryEmbedColor(question.category, false);
    if (isTkp) {
      headerLines.push(
        `Kamu sudah menjawab soal ini dengan pilihan **${previousOption}** (**${
          previousPoints ?? 0
        }/5 poin**). Jawaban tidak dapat diubah.`,
        `Opsi poin tertinggi: **${question.correct_option}**`
      );
    } else {
      headerLines.push(
        `Kamu sudah menjawab soal ini dengan pilihan **${previousOption}** (${
          previousIsCorrect ? "Benar · +5 poin" : "Salah · 0 poin"
        }). Jawaban tidak dapat diubah.`,
        `Kunci jawaban: **${question.correct_option}**`
      );
    }
  } else {
    title = "Kuis Sudah Ditutup";
    color = 0x64748b;
    headerLines.push(
      isTkp
        ? `Admin telah menutup soal ini. Opsi poin tertinggi (5): **${question.correct_option}**`
        : `Admin telah menutup soal ini. Kunci jawaban: **${question.correct_option}**`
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

export function buildRecapEmbedPayload(params: {
  question: QuestionRow;
  stats: StatsSummary;
  counts: Record<OptionLetter, number>;
  origin: string;
}) {
  const { question, stats, counts, origin } = params;
  const options = getAvailableOptions(question);
  const isTkp = question.question_type === "tkp";

  const distLine = options
    .map((o) => {
      const n = counts[o.letter] ?? 0;
      const pts = isTkp ? ` [${getOptionScore(question, o.letter)}p]` : "";
      return `**${o.letter}**${pts}: ${n}`;
    })
    .join(" · ");

  const answerLine = isTkp
    ? `Opsi poin tertinggi (5): **${question.correct_option}**`
    : `Kunci Jawaban: **${question.correct_option}**`;

  const summaryLine = isTkp
    ? `Rata-rata skor: **${stats.avgScore}/5** (${stats.total} peserta)`
    : `Benar: **${stats.correctPct}%** · Salah: **${stats.wrongPct}%** (${stats.total} peserta)`;

  const category = question.category?.trim();
  const title = category
    ? `Rekap Kuis Ditutup · ${category}`
    : "Rekap Kuis Ditutup";

  const payload: Record<string, unknown> = {
    embeds: [
      {
        title: truncate(title, 256),
        description: truncate(
          `${answerLine}\n${summaryLine}\n\n**Distribusi Pilihan:**\n${distLine}`,
          4096
        ),
        color: getCategoryEmbedColor(question.category, false),
        footer: {
          text: "Kuis otomatis ditutup sesuai jadwal. Pembahasan lengkap tersedia di tombol di bawah.",
        },
      },
    ],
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

  if (question.message_id) {
    payload.message_reference = {
      message_id: question.message_id,
      fail_if_not_exists: false,
    };
  }

  return payload;
}

export function buildLeaderboardEmbed(
  entries: LeaderboardEntry[],
  period: "semua" | "bulan" | "minggu"
) {
  const periodLabel =
    period === "minggu"
      ? "7 Hari Terakhir"
      : period === "bulan"
      ? "30 Hari Terakhir"
      : "Semua Waktu";

  const lines =
    entries.length === 0
      ? ["Belum ada peserta yang menjawab soal pada periode ini."]
      : entries.map((e, idx) => {
          const medal =
            idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `**#${idx + 1}**`;
          const name = `<@${e.user_id}>`;
          return `${medal} ${name} · **${e.total_points} poin** (${e.correct_count}/${e.answered_count} tepat)`;
        });

  return {
    embeds: [
      {
        title: `Leaderboard Latihan CPNS · ${periodLabel}`,
        description: lines.join("\n"),
        color: 0x2563eb,
        footer: {
          text: "TIU/TWK benar = +5 poin · TKP = 1–5 poin sesuai opsi.",
        },
      },
    ],
    allowed_mentions: { parse: [] },
  };
}

export function buildPersonalStatsEmbed(
  userId: string,
  summary: { total_points: number; correct_count: number; answered_count: number },
  byCategory: CategoryStatEntry[]
) {
  const accuracy =
    summary.answered_count > 0
      ? Math.round((summary.correct_count / summary.answered_count) * 100)
      : 0;

  const catLines =
    byCategory.length === 0
      ? "Belum ada soal yang kamu jawab."
      : byCategory
          .map((c) => {
            const catAcc =
              c.answered_count > 0
                ? Math.round((c.correct_count / c.answered_count) * 100)
                : 0;
            return `• **${c.category}**: **${c.total_points} poin** (${c.correct_count}/${c.answered_count}, ${catAcc}%)`;
          })
          .join("\n");

  return {
    flags: 64,
    embeds: [
      {
        title: "Statistik Latihan CPNS Kamu",
        description: `<@${userId}>\n\n**Total Poin:** ${summary.total_points}\n**Soal Dijawab:** ${summary.answered_count}\n**Tepat / Skor 5:** ${summary.correct_count} (${accuracy}%)\n\n**Rincian per Kategori:**\n${catLines}`,
        color: 0x16a34a,
      },
    ],
    allowed_mentions: { parse: [] },
  };
}

export async function discordRequest(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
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
