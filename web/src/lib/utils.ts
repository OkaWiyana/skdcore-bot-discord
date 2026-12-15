import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type OptionLetter = "A" | "B" | "C" | "D" | "E";
export type QuestionType = "standard" | "tkp";
export type MentionTarget = "none" | "everyone" | "here" | "role";

export interface QuestionItem {
  id: number;
  slug: string;
  category: string | null;
  question_type: QuestionType;
  question: string;
  question_image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_e: string | null;
  score_a: number;
  score_b: number;
  score_c: number;
  score_d: number;
  score_e: number;
  correct_option: OptionLetter;
  explanation: string;
  explanation_image_url: string | null;
  is_closed: number;
  closes_at: string | null;
  publish_at?: string | null;
  published_at?: string | null;
  duration_hours?: number | null;
  mention_target?: MentionTarget;
  mention_role_id?: string | null;
  total_votes?: number;
  correct_votes?: number;
  total_points?: number;
  created_at?: string;
}

export interface VoteItem {
  id: number;
  question_id: number;
  user_id: string;
  username: string | null;
  selected_option: OptionLetter;
  is_correct: number;
  points: number;
  created_at: string;
}

export interface LeaderboardItem {
  user_id: string;
  username: string | null;
  total_points: number;
  correct_count: number;
  answered_count: number;
}

export interface PublicStats {
  total: number;
  correctCount: number;
  correctPct: number;
  wrongPct: number;
  avgScore: number;
}

export const OPTION_LETTERS: OptionLetter[] = ["A", "B", "C", "D", "E"];

export function getCategoryHexColor(category: string | null | undefined): string {
  const norm = (category ?? "").toLowerCase();
  if (
    /\b(tiu|numerik|aritmatika|aljabar|matematika|logika|silogisme|figural)\b/.test(
      norm
    ) ||
    norm.includes("deret")
  ) {
    return "#2563EB";
  }
  if (
    /\b(twk|wawasan|kebangsaan|pancasila|uud|sejarah|nkri|bhinneka|nasionalisme)\b/.test(
      norm
    )
  ) {
    return "#16A34A";
  }
  if (/\b(tkp|kepribadian|pelayanan|jejaring|sosial|profesionalisme)\b/.test(norm)) {
    return "#EAB308";
  }
  return "#0891B2";
}

export function formatDiscordPlain(text: string): string {
  const supMap: Record<string, string> = {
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
  const subMap: Record<string, string> = {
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

  const mapChars = (raw: string, map: Record<string, string>) => {
    let acc = "";
    for (const ch of raw) {
      if (!map[ch]) return null;
      acc += map[ch];
    }
    return acc;
  };

  const isSep = (line: string) => /^\|[\s:|-]+\|$/.test(line.trim());
  const isPipeRow = (line: string) => {
    const t = line.trim();
    return t.startsWith("|") && t.endsWith("|") && t.length >= 3 && !isSep(t);
  };
  const splitCells = (line: string) =>
    line.trim().slice(1, -1).split("|").map((c) => c.trim());

  const formatPipeRows = (tblLines: string[], withHeaderDivider: boolean) => {
    const rows = tblLines.map(splitCells);
    const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const widths = Array.from({ length: cols }, (_, c) =>
      rows.reduce((m, r) => Math.max(m, (r[c] ?? "").length), 0)
    );
    return rows
      .map((r, rIdx) => {
        const rowStr = widths
          .map((w, c) => {
            const val = r[c] ?? "";
            return val + " ".repeat(Math.max(0, w - val.length));
          })
          .join(" | ");
        if (withHeaderDivider && rIdx === 0) {
          return (
            rowStr +
            "\n" +
            widths.map((w) => "-".repeat(Math.max(1, w))).join("-+-")
          );
        }
        return rowStr;
      })
      .join("\n");
  };

  const formatFraction = (num: string, den: string) => {
    const n = num.trim();
    const d = den.trim();
    const simple = /^[A-Za-z0-9]+$/;
    return `${simple.test(n) ? n : `(${n})`}/${simple.test(d) ? d : `(${d})`}`;
  };

  const working = String(text || "")
    .replace(/<\/?(?:strong|b)>/gi, "**")
    .replace(/<\/?(?:em|i)>/gi, "*")
    .replace(/<\/?u>/gi, "__")
    .replace(/\[rumus\]([\s\S]*?)\[\/rumus\]/gi, (_m, inner: string) => {
      const lines = inner
        .trim()
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) return "";
      if (lines.length === 1) return `\nRumus: ${lines[0]}\n`;
      return `\nRumus:\n${lines.join("\n")}\n`;
    });

  const rawLinesAll = working.split(/\r?\n/);
  const tableOut: string[] = [];
  for (let i = 0; i < rawLinesAll.length; i++) {
    const tLine = rawLinesAll[i].trim();
    if (
      tLine.startsWith("|") &&
      tLine.endsWith("|") &&
      i + 1 < rawLinesAll.length &&
      isSep(rawLinesAll[i + 1])
    ) {
      const tblLines = [tLine];
      i += 2;
      while (i < rawLinesAll.length) {
        const r = rawLinesAll[i].trim();
        if (!r.startsWith("|") || !r.endsWith("|")) {
          i--;
          break;
        }
        tblLines.push(r);
        i++;
      }
      tableOut.push(formatPipeRows(tblLines, true));
      continue;
    }
    if (
      isPipeRow(tLine) &&
      ((i + 1 < rawLinesAll.length && isPipeRow(rawLinesAll[i + 1])) ||
        splitCells(tLine).length >= 2)
    ) {
      const tblLines = [tLine];
      while (i + 1 < rawLinesAll.length && isPipeRow(rawLinesAll[i + 1])) {
        i++;
        tblLines.push(rawLinesAll[i].trim());
      }
      tableOut.push(formatPipeRows(tblLines, false));
      continue;
    }
    if (tLine.includes("|") && !tLine.startsWith("|")) {
      const alignRows: Array<{ left: string; right: string }> = [];
      const collectLine = (l: string) => {
        const p = l.indexOf("|");
        alignRows.push({ left: l.slice(0, p).trim(), right: l.slice(p + 1).trim() });
      };
      collectLine(tLine);
      while (
        i + 1 < rawLinesAll.length &&
        rawLinesAll[i + 1].trim().includes("|") &&
        !rawLinesAll[i + 1].trim().startsWith("|")
      ) {
        i++;
        collectLine(rawLinesAll[i].trim());
      }
      const maxLeft = alignRows.reduce((m, r) => Math.max(m, r.left.length), 0);
      tableOut.push(
        alignRows
          .map((r) =>
            r.right
              ? `${r.left}${" ".repeat(Math.max(0, maxLeft - r.left.length))}${maxLeft > 0 ? " " : ""}${r.right}`
              : r.left,
          )
          .join("\n"),
      );
      continue;
    }
    tableOut.push(rawLinesAll[i]);
  }

  let out = tableOut.join("\n").replace(
    /\[langkah\]([\s\S]*?)(?:\[\/langkah\]|(?=\r?\n\r?\n)|$)/gi,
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
        const eqMatch = line.match(/^([^=≈≤≥:]*?)\s*([=≈≤≥:].*)$/);
        if (eqMatch) {
          return {
            left: eqMatch[1].trim(),
            right: eqMatch[2].trim(),
          };
        }
        return { left: line, right: "" };
      });
      const maxLeft = parsed.reduce((m, r) => Math.max(m, r.left.length), 0);
      return (
        "\n" +
        parsed
          .map((r) => {
            if (!r.right) return r.left;
            return (
              r.left +
              " ".repeat(Math.max(0, maxLeft - r.left.length)) +
              (maxLeft > 0 ? " " : "") +
              r.right
            );
          })
          .join("\n") +
        "\n"
      );
    }
  );

  out = out
    .replace(/(?<=[0-9)])\s*\*\s*(?=[0-9a-zA-Z(])/g, " × ")
    .replace(/(?<=\b[a-zA-Z]\b)\s*\*\s*(?=[0-9([]|\b[a-zA-Z]\b)/g, " × ")
    .replace(/(?:<==>|<=>|<->)/g, " ↔ ")
    .replace(/(?:==>|=>)/g, " ⇒ ")
    .replace(/(?:<--|<-)/g, " ← ")
    .replace(/(?:-->|->)/g, " → ")
    .replace(/[ \t]*([↔⇒←→])[ \t]*/g, " $1 ")
    .replace(/^ ([↔⇒←→]) /gm, "$1 ")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_m, a: string, b: string) =>
      formatFraction(a, b)
    )
    .replace(/frac\(([^,()]+),\s*([^()]+)\)/g, (_m, a: string, b: string) =>
      formatFraction(a, b)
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
    .replace(/\$([^$\n]+)\$/g, "$1");

  out = out.replace(
    /([A-Za-z0-9)\]\u0370-\u03FF⁰¹²³⁴⁵⁶⁷⁸⁹]+)\s*\^\s*(\{[^}]+\}|\([^)]+\)|-?[A-Za-z0-9]+)/g,
    (_m, base: string, rawExp: string) => {
      const clean = rawExp.replace(/^[\{\(]|[\}\)]$/g, "").trim();
      const mapped = mapChars(clean, supMap);
      return mapped ? `${base}${mapped}` : `${base}^(${clean})`;
    },
  );

  return out.replace(
    /(?<![A-Za-z0-9_/:])([A-Za-z0-9)\u0370-\u03FF]+)_(\{[^}]+\}|\([^)]+\)|[0-9]{1,3}|[a-z])/g,
    (_m, base: string, rawSub: string) => {
      const clean = rawSub.replace(/^[\{\(]|[\}\)]$/g, "").trim();
      const mapped = mapChars(clean, subMap);
      return mapped ? `${base}${mapped}` : `${base}_${clean}`;
    },
  );
}

export async function compressToWebpIfHelpful(file: File): Promise<File> {
  if (file.type === "image/gif" || file.type === "image/webp") return file;
  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      const maxW = 1600;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > maxW) {
        h = Math.round((h * maxW) / w);
        w = maxW;
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(objUrl);
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(objUrl);
          if (blob && blob.size < file.size) {
            resolve(
              new File([blob], (file.name || "image").replace(/\.[^.]+$/, "") + ".webp", {
                type: "image/webp",
              })
            );
          } else {
            resolve(file);
          }
        },
        "image/webp",
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(file);
    };
    img.src = objUrl;
  });
}

export function updateTkpScoresWithSwap(
  current: [number, number, number, number, number],
  changedIndex: number,
  nextScore: number,
): [number, number, number, number, number] {
  const next = [...current] as [number, number, number, number, number];
  const previousScore = next[changedIndex];
  if (previousScore === nextScore) return next;

  const conflictIndex = next.findIndex((val, i) => i !== changedIndex && val === nextScore);
  next[changedIndex] = nextScore;
  if (conflictIndex !== -1) {
    next[conflictIndex] = previousScore;
  }
  return next;
}

export interface SkdcoreSyncConfigState {
  enabled: boolean;
  source_url: string;
  timezone: string;
  schedule_times: string[];
  strategy: "rotate" | "any";
  duration_hours: number | null;
  mention: MentionTarget;
  mention_role_id: string | null;
  synced_slots: string[];
  last_sync_at: string | null;
  last_sync_status: "idle" | "ok" | "empty" | "error";
  last_sync_error: string | null;
  last_synced_count: number;
}

export function getBrowserTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      new Intl.DateTimeFormat("en-US", { timeZone: tz });
      return tz;
    }
  } catch {
    // Fallback below
  }
  return "Asia/Makassar";
}

export function getTimeZoneShortLabel(timeZone: string, date: Date = new Date()): string {
  const norm = timeZone.trim();
  if (norm === "Asia/Jakarta" || norm === "Asia/Pontianak") return "WIB";
  if (norm === "Asia/Makassar" || norm === "Asia/Ujung_Pandang") return "WITA";
  if (norm === "Asia/Jayapura") return "WIT";

  try {
    const parts = new Intl.DateTimeFormat("id-ID", {
      timeZone: norm,
      timeZoneName: "short",
    }).formatToParts(date);
    return parts.find((p) => p.type === "timeZoneName")?.value || norm;
  } catch {
    return norm;
  }
}

function getZonedWallClockMs(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(utcMs));
  const num = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return Date.UTC(
    num("year"),
    num("month") - 1,
    num("day"),
    num("hour"),
    num("minute"),
    num("second"),
  );
}

export function localDateTimeToIsoUtc(
  localStr: string,
  timeZone: string = getBrowserTimeZone(),
): string | null {
  const trimmed = localStr.trim();
  if (!trimmed) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (!match) {
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const [, y, m, d, hh, mm, ss] = match;
  const targetWallMs = Date.UTC(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(hh),
    Number(mm),
    Number(ss ?? 0),
  );
  try {
    const offset1 = getZonedWallClockMs(targetWallMs, timeZone) - targetWallMs;
    const approxUtc = targetWallMs - offset1;
    const offset2 = getZonedWallClockMs(approxUtc, timeZone) - approxUtc;
    return new Date(targetWallMs - offset2).toISOString();
  } catch {
    return new Date(targetWallMs - 8 * 3600_000).toISOString();
  }
}

export function utcStringToLocalInput(
  utcStr: string | null | undefined,
  timeZone: string = getBrowserTimeZone(),
): string {
  if (!utcStr) return "";
  const iso = utcStr.includes("T") ? utcStr : `${utcStr.replace(" ", "T")}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
    return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
  } catch {
    return d.toISOString().slice(0, 16);
  }
}

export function formatUtcInTimeZone(
  utcStr: string | null | undefined,
  timeZone: string = getBrowserTimeZone(),
): string {
  if (!utcStr) return "";
  const iso = utcStr.includes("T") ? utcStr : `${utcStr.replace(" ", "T")}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return utcStr;
  const label = getTimeZoneShortLabel(timeZone, d);
  try {
    const formatted = new Intl.DateTimeFormat("id-ID", {
      timeZone,
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(d);
    return `${formatted} ${label}`;
  } catch {
    return d.toISOString();
  }
}

export function getTomorrowDateInTimeZone(
  timeZone: string = getBrowserTimeZone(),
): string {
  const tomorrow = new Date(Date.now() + 86400_000);
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(tomorrow);
  } catch {
    return tomorrow.toISOString().slice(0, 10);
  }
}

export function wibDateTimeToIsoUtc(wibLocal: string): string | null {
  return localDateTimeToIsoUtc(wibLocal, "Asia/Jakarta");
}

export function utcStringToWibInput(utcStr: string | null | undefined): string {
  return utcStringToLocalInput(utcStr, "Asia/Jakarta");
}

export function formatUtcAsWib(utcStr: string | null | undefined): string {
  return formatUtcInTimeZone(utcStr, "Asia/Jakarta");
}

export function getDefaultStaggeredTimes(perDayCount: number): string[] {
  const n = Math.max(1, Math.min(20, Math.round(perDayCount)));
  const presets: Record<number, string[]> = {
    1: ["07:00"],
    2: ["07:00", "19:00"],
    3: ["07:00", "12:30", "19:00"],
    4: ["07:00", "11:00", "15:00", "19:00"],
    5: ["07:00", "10:00", "13:00", "16:30", "19:30"],
  };
  if (presets[n]) return presets[n];

  const startMin = 7 * 60;
  const endMin = 21 * 60;
  const step = Math.max(15, Math.floor((endMin - startMin) / (n - 1)));
  return Array.from({ length: n }, (_, idx) => {
    const mins = Math.min(23 * 60 + 50, startMin + idx * step);
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    return `${hh}:${mm}`;
  });
}

export function parseStaggeredTimesInput(raw: string, targetCount: number): string[] {
  const count = Math.max(1, Math.min(20, Math.round(targetCount)));
  const parsed: string[] = [];
  for (const part of raw.split(/[,;\n]+/)) {
    const m = /^(\d{1,2})[:.](\d{2})$/.exec(part.trim());
    if (!m) continue;
    const hh = Number(m[1]);
    const mm = Number(m[2]);
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      parsed.push(`${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`);
    }
  }

  if (parsed.length >= count) {
    return parsed.slice(0, count);
  }
  if (parsed.length === 0) {
    return getDefaultStaggeredTimes(count);
  }

  const defaults = getDefaultStaggeredTimes(count);
  const result = [...parsed];
  for (const fallbackTime of defaults) {
    if (result.length >= count) break;
    if (!result.includes(fallbackTime)) {
      result.push(fallbackTime);
    }
  }
  while (result.length < count) {
    const last = result[result.length - 1];
    const [lh, lm] = last.split(":").map(Number);
    const nextMins = Math.min(23 * 60 + 55, lh * 60 + lm + 45);
    const candidate = `${String(Math.floor(nextMins / 60)).padStart(2, "0")}:${String(nextMins % 60).padStart(2, "0")}`;
    result.push(candidate === last ? "23:55" : candidate);
  }
  return result.sort();
}

export interface BatchScheduleConfig {
  strategy: "custom" | "skd_mix";
  perDayCount: number;
  tiuPerDay: number;
  twkPerDay: number;
  tkpPerDay: number;
  timesRaw: string;
  startDateYmd: string;
  timeZone?: string;
  defaultMention?: MentionTarget;
  defaultMentionRoleId?: string;
  defaultDurationHours?: number | null;
  randomizeFallback?: boolean;
}

export interface BatchSchedulePlan<T> {
  items: T[];
  summary: {
    totalItems: number;
    scheduledNewCount: number;
    totalDays: number;
    dailyTarget: number;
    fullMixDays: number;
    fallbackSlotsCount: number;
    effectiveTimesWib: string[];
    firstRunWib: string;
    lastRunWib: string;
  };
}

type SkdBucket = "TIU" | "TWK" | "TKP" | "OTHER";

export function detectSkdBucket(item: Record<string, unknown>): SkdBucket {
  const cat = String(item.category ?? "").toLowerCase();
  const qType = String(item.question_type ?? "").toLowerCase();
  if (
    /\b(tiu|numerik|aritmatika|aljabar|matematika|logika|silogisme|figural)\b/.test(cat) ||
    cat.includes("deret")
  ) {
    return "TIU";
  }
  if (/\b(twk|wawasan|kebangsaan|pancasila|uud|sejarah|nkri|bhinneka|nasionalisme)\b/.test(cat)) {
    return "TWK";
  }
  if (/\b(tkp|kepribadian|pelayanan|jejaring|sosial|profesionalisme)\b/.test(cat) || qType === "tkp") {
    return "TKP";
  }
  return "OTHER";
}

function zonedSlotToUtcIso(
  yr: number,
  mo: number,
  dy: number,
  dayOffset: number,
  timeStr: string,
  timeZone: string,
): string {
  const shiftedDate = new Date(Date.UTC(yr, mo - 1, dy + dayOffset, 12, 0, 0));
  const ymd = shiftedDate.toISOString().slice(0, 10);
  const [hh, mm] = timeStr.split(":").map((n) => Number(n));
  const hhStr = String(Number.isFinite(hh) ? hh : 7).padStart(2, "0");
  const mmStr = String(Number.isFinite(mm) ? mm : 0).padStart(2, "0");
  return (
    localDateTimeToIsoUtc(`${ymd}T${hhStr}:${mmStr}`, timeZone) ??
    shiftedDate.toISOString()
  );
}

function applyBatchDefaults(
  raw: Record<string, unknown>,
  scheduledUtcIso: string,
  config: BatchScheduleConfig,
): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...raw, scheduled_at: scheduledUtcIso };
  if (!copy.mention && config.defaultMention && config.defaultMention !== "none") {
    copy.mention = config.defaultMention;
    if (config.defaultMention === "role" && config.defaultMentionRoleId) {
      copy.mention_role_id = config.defaultMentionRoleId;
    }
  }
  if (copy.duration_hours === undefined && config.defaultDurationHours) {
    copy.duration_hours = config.defaultDurationHours;
  }
  return copy;
}

export function buildStaggeredBatchPlan<T extends Record<string, unknown>>(
  items: T[],
  config: BatchScheduleConfig,
): BatchSchedulePlan<T> {
  const dailyTarget =
    config.strategy === "skd_mix"
      ? Math.max(1, config.tiuPerDay + config.twkPerDay + config.tkpPerDay)
      : Math.max(1, Math.min(20, Math.round(config.perDayCount)));

  const effectiveTimesWib = parseStaggeredTimesInput(config.timesRaw, dailyTarget);
  const activeTimeZone = config.timeZone || getBrowserTimeZone();
  const [yr, mo, dy] = config.startDateYmd.split("-").map((n) => Number(n));
  if (!yr || !mo || !dy || items.length === 0) {
    return {
      items,
      summary: {
        totalItems: items.length,
        scheduledNewCount: 0,
        totalDays: 0,
        dailyTarget,
        fullMixDays: 0,
        fallbackSlotsCount: 0,
        effectiveTimesWib,
        firstRunWib: "",
        lastRunWib: "",
      },
    };
  }

  const alreadyScheduled: T[] = [];
  const toSchedule: T[] = [];

  for (const item of items) {
    if (item.scheduled_at || item.publish_at) {
      alreadyScheduled.push(item);
    } else {
      toSchedule.push(item);
    }
  }

  const scheduledItems: T[] = [];
  let totalDays = 0;
  let fullMixDays = 0;
  let fallbackSlotsCount = 0;

  if (config.strategy === "custom") {
    for (let i = 0; i < toSchedule.length; i++) {
      const dayOffset = Math.floor(i / dailyTarget);
      const slotStr = effectiveTimesWib[i % dailyTarget];
      totalDays = Math.max(totalDays, dayOffset + 1);
      const isoUtc = zonedSlotToUtcIso(yr, mo, dy, dayOffset, slotStr, activeTimeZone);
      scheduledItems.push(applyBatchDefaults(toSchedule[i], isoUtc, config) as T);
    }
  } else {
    const pools: Record<SkdBucket, T[]> = { TIU: [], TWK: [], TKP: [], OTHER: [] };
    for (const item of toSchedule) {
      pools[detectSkdBucket(item)].push(item);
    }

    const leftoverCount = () =>
      pools.TIU.length + pools.TWK.length + pools.TKP.length + pools.OTHER.length;

    const takeRandomLeftover = (): T | undefined => {
      const availableBuckets = (["TIU", "TWK", "TKP", "OTHER"] as const).filter(
        (b) => pools[b].length > 0,
      );
      if (availableBuckets.length === 0) return undefined;
      if (!config.randomizeFallback) {
        return pools[availableBuckets[0]].shift();
      }
      const total = leftoverCount();
      let pick = Math.floor(Math.random() * total);
      for (const b of availableBuckets) {
        if (pick < pools[b].length) {
          return pools[b].splice(pick, 1)[0];
        }
        pick -= pools[b].length;
      }
      return pools[availableBuckets[0]].shift();
    };

    let dayOffset = 0;
    while (leftoverCount() > 0) {
      const dayQueue: T[] = [];
      let metFullQuota = true;

      const quotaList: Array<[SkdBucket, number]> = [
        ["TIU", config.tiuPerDay],
        ["TWK", config.twkPerDay],
        ["TKP", config.tkpPerDay],
      ];

      for (const [bucket, quota] of quotaList) {
        for (let k = 0; k < quota; k++) {
          const picked = pools[bucket].shift();
          if (picked) {
            dayQueue.push(picked);
          } else {
            metFullQuota = false;
          }
        }
      }

      while (dayQueue.length < dailyTarget && leftoverCount() > 0) {
        const fallbackItem = takeRandomLeftover();
        if (!fallbackItem) break;
        dayQueue.push(fallbackItem);
        fallbackSlotsCount += 1;
        metFullQuota = false;
      }

      if (dayQueue.length === 0) break;
      if (metFullQuota) fullMixDays += 1;
      totalDays = dayOffset + 1;

      dayQueue.forEach((item, slotIdx) => {
        const slotStr = effectiveTimesWib[slotIdx % effectiveTimesWib.length];
        const isoUtc = zonedSlotToUtcIso(yr, mo, dy, dayOffset, slotStr, activeTimeZone);
        scheduledItems.push(applyBatchDefaults(item, isoUtc, config) as T);
      });

      dayOffset += 1;
    }
  }

  const combined = [...alreadyScheduled, ...scheduledItems];
  const firstIso = (scheduledItems[0] as Record<string, unknown> | undefined)?.scheduled_at as
    | string
    | undefined;
  const lastIso = (scheduledItems[scheduledItems.length - 1] as Record<string, unknown> | undefined)
    ?.scheduled_at as string | undefined;

  return {
    items: combined,
    summary: {
      totalItems: combined.length,
      scheduledNewCount: scheduledItems.length,
      totalDays,
      dailyTarget,
      fullMixDays,
      fallbackSlotsCount,
      effectiveTimesWib,
      firstRunWib: firstIso ? formatUtcInTimeZone(firstIso, activeTimeZone) : "",
      lastRunWib: lastIso ? formatUtcInTimeZone(lastIso, activeTimeZone) : "",
    },
  };
}

export function assignDailyScheduleSlots<T extends Record<string, unknown>>(
  items: T[],
  startDateYmd: string,
  slotTimesWib: string[],
  defaultMention?: MentionTarget,
  defaultMentionRoleId?: string,
  defaultDurationHours?: number | null,
): T[] {
  return buildStaggeredBatchPlan(items, {
    strategy: "custom",
    perDayCount: Math.max(1, slotTimesWib.length),
    tiuPerDay: 1,
    twkPerDay: 1,
    tkpPerDay: 1,
    timesRaw: slotTimesWib.join(", "),
    startDateYmd,
    defaultMention,
    defaultMentionRoleId,
    defaultDurationHours,
  }).items;
}

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      category: "TIU Numerik",
      question_type: "standard",
      question: "Jika $\\frac{3}{4}x = 18$, berapakah nilai $2x - 8$?",
      option_a: "40",
      option_b: "36",
      option_c: "32",
      option_d: "44",
      option_e: "48",
      correct_option: "A",
      explanation: "[langkah]\n3/4 x = 18\nx = 24\n2x - 8 = 48 - 8 = 40\n[/langkah]",
      duration_hours: 24,
      mention: "none",
      scheduled_at: null,
    },
    {
      category: "TKP Pelayanan Publik",
      question_type: "tkp",
      question:
        "Antrean loket pelayanan sedang panjang dan seorang warga lanjut usia tampak kelelahan berdiri. Sikap Anda adalah...",
      option_a: "Menyediakan kursi prioritas dan mengarahkan ke jalur layanan lansia sesuai SOP.",
      option_b: "Meminta rekan lain menggantikan sebentar sambil menenangkan antrean.",
      option_c: "Mengutamakan warga tersebut langsung tanpa menjelaskan ke antrean lain.",
      option_d: "Meminta warga tersebut bersabar menunggu giliran seperti biasa.",
      option_e: "Menyarankan datang kembali besok pagi agar tidak penuh.",
      scores: { A: 5, B: 4, C: 3, D: 2, E: 1 },
      explanation:
        "Pelayanan publik berorientasi empati tetap harus mengikuti prosedur antrean prioritas agar adil dan tertib.",
      duration_hours: 24,
      mention: "none",
      scheduled_at: null,
    },
  ],
  null,
  2,
);

export const SAMPLE_CSV_TEMPLATE = [
  "category,question_type,question,option_a,option_b,option_c,option_d,option_e,correct_option,score_a,score_b,score_c,score_d,score_e,explanation,duration_hours,mention,scheduled_at",
  '"TIU Numerik","standard","Jika 3/4 x = 18, berapakah nilai 2x - 8?","40","36","32","44","48","A","","","","","","x = 24 maka 2x - 8 = 40","24","everyone",""',
  '"TKP Pelayanan","tkp","Warga lansia kelelahan mengantre di loket pelayanan. Sikap Anda...","Arahkan ke kursi & loket prioritas SOP","Minta bantuan rekan menenangkan antrean","Langsung mendahulukan tanpa pemberitahuan","Meminta tetap menunggu biasa","Menyarankan pulang dan datang besok","","5","4","3","2","1","Prioritas tetap sesuai SOP agar adil dan nyaman.","24","none",""',
].join("\n");

function splitCsvLines(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && text[i + 1] === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

export function parseCsvToQuestions(csvText: string): Record<string, unknown>[] {
  const cleaned = csvText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) {
    throw new Error("Isi CSV masih kosong.");
  }

  const firstLine = cleaned.split(/\r?\n/, 1)[0] ?? "";
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ";" : ",";

  const rows = splitCsvLines(cleaned, delimiter);
  if (rows.length < 2) {
    throw new Error("CSV harus memiliki minimal 1 baris header dan 1 baris data soal.");
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const requiredCols = ["question", "option_a", "option_b", "option_c", "option_d", "explanation"];
  for (const req of requiredCols) {
    if (!headers.includes(req)) {
      throw new Error(`Kolom wajib "${req}" tidak ditemukan pada header CSV.`);
    }
  }

  const items: Record<string, unknown>[] = [];
  for (let r = 1; r < rows.length; r++) {
    const rawRow = rows[r];
    const obj: Record<string, unknown> = {};
    headers.forEach((col, cIdx) => {
      const val = (rawRow[cIdx] ?? "").trim();
      if (val !== "") {
        obj[col] = val;
      }
    });

    const qType = String(obj.question_type ?? "standard").toLowerCase();
    obj.question_type = qType === "tkp" ? "tkp" : "standard";

    if (obj.question_type === "tkp") {
      obj.scores = {
        A: Number(obj.score_a ?? 5),
        B: Number(obj.score_b ?? 4),
        C: Number(obj.score_c ?? 3),
        D: Number(obj.score_d ?? 2),
        E: obj.option_e ? Number(obj.score_e ?? 1) : 0,
      };
    }

    if (obj.duration_hours !== undefined) {
      obj.duration_hours = Number(obj.duration_hours);
    }

    items.push(obj);
  }

  return items;
}
