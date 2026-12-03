import {
  InteractionResponseFlags,
  InteractionResponseType,
  InteractionType,
  verifyKey,
} from "discord-interactions";
import {
  buildEphemeralFeedbackData,
  buildLeaderboardEmbed,
  buildMentionPayload,
  buildPersonalStatsEmbed,
  buildQuestionComponents,
  buildQuestionEmbeds,
  buildRecapEmbedPayload,
  computeStats,
  discordRequest,
  getAvailableOptions,
  getOptionScore,
  parseSqliteUtcToUnix,
  SLASH_COMMANDS_DEFINITION,
} from "./discord";
import {
  CategoryStatEntry,
  DiscordInteraction,
  Env,
  LeaderboardEntry,
  MentionTarget,
  OptionLetter,
  OptionScores,
  QuestionInput,
  QuestionRow,
  QuestionType,
  QuestionWithStats,
  VoteRow,
} from "./types";

const VALID_OPTIONS: readonly OptionLetter[] = ["A", "B", "C", "D", "E"];
const VALID_MENTIONS: readonly MentionTarget[] = ["none", "everyone", "here", "role"];
const VALID_TYPES: readonly QuestionType[] = ["standard", "tkp"];
const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGE_BYTES = 750 * 1024;

function getDb(env: Env): D1Database {
  const db = env.quiz_db ?? env.DB;
  if (!db) {
    throw new Error(
      "Binding D1 tidak ditemukan. Pastikan wrangler.toml memiliki binding `quiz_db` atau `DB`."
    );
  }
  return db;
}

function generateRandomSlug(byteLength = 10): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function computeClosesAt(hours: number | null | undefined): string | null {
  if (!hours || hours <= 0) return null;
  return new Date(Date.now() + hours * 3600_000)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
}

function normalizeScheduledAt(raw: unknown, index: number): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "string") {
    throw new Error(`Item #${index + 1}: "scheduled_at" harus berupa string tanggal/waktu.`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Treat plain "YYYY-MM-DD HH:MM(:SS)" as UTC unless timezone offset is specified
  const normalizedInput = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(trimmed)
    ? `${trimmed.replace(" ", "T")}Z`
    : trimmed;

  const parsed = new Date(normalizedInput);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(
      `Item #${index + 1}: format "scheduled_at" tidak valid ("${trimmed}"). Gunakan ISO-8601 atau YYYY-MM-DD HH:MM.`
    );
  }

  return parsed.toISOString().slice(0, 19).replace("T", " ");
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  const viewA = new Uint8Array(hashA);
  const viewB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < viewA.length; i++) {
    diff |= viewA[i] ^ viewB[i];
  }
  return diff === 0;
}

async function isAuthorizedAdmin(request: Request, env: Env): Promise<boolean> {
  if (!env.ADMIN_SECRET || env.ADMIN_SECRET.length === 0) return false;

  const headerSecret = request.headers.get("x-admin-secret");
  if (headerSecret && (await timingSafeEqual(headerSecret, env.ADMIN_SECRET))) {
    return true;
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && (await timingSafeEqual(token, env.ADMIN_SECRET))) {
      return true;
    }
  }

  return false;
}

function sanitizeImageUrl(raw: unknown, fieldName: string): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "string") {
    throw new Error(`Field "${fieldName}" harus berupa string URL.`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/media/")) {
    return trimmed;
  }
  throw new Error(
    `Field "${fieldName}" harus diawali http://, https://, atau /media/.`
  );
}

interface NormalizedQuestionPayload {
  category: string | null;
  question_type: QuestionType;
  question: string;
  question_image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_e: string | null;
  scores: OptionScores;
  correct_option: OptionLetter;
  explanation: string;
  explanation_image_url: string | null;
  duration_hours?: number | null;
  scheduled_at?: string | null;
  mention: MentionTarget;
  mention_role_id: string | null;
}

function validateQuestionInput(
  raw: unknown,
  index: number
): NormalizedQuestionPayload {
  if (!raw || typeof raw !== "object") {
    throw new Error(`Item #${index + 1}: format soal harus berupa object JSON.`);
  }

  const obj = raw as Record<string, unknown>;
  const reqStr = (key: string): string => {
    const val = obj[key];
    if (typeof val !== "string" || val.trim().length === 0) {
      throw new Error(`Item #${index + 1}: field "${key}" wajib diisi.`);
    }
    return val.trim();
  };

  const optStr = (key: string): string | null => {
    const val = obj[key];
    if (val === undefined || val === null) return null;
    if (typeof val !== "string") {
      throw new Error(`Item #${index + 1}: field "${key}" harus berupa string.`);
    }
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  };

  const qTypeRaw = (optStr("question_type")?.toLowerCase() ?? "standard") as QuestionType;
  if (!VALID_TYPES.includes(qTypeRaw)) {
    throw new Error(`Item #${index + 1}: "question_type" harus standard atau tkp.`);
  }

  const optionE = optStr("option_e");
  let scores: OptionScores = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  let correctOption: OptionLetter = "A";

  if (qTypeRaw === "tkp") {
    const rawScores = (obj.scores && typeof obj.scores === "object"
      ? obj.scores
      : {}) as Record<string, unknown>;

    const readScore = (letter: OptionLetter, flatKey: string): number => {
      const val = rawScores[letter] ?? obj[flatKey];
      const num = Number(val);
      if (!Number.isInteger(num) || num < 1 || num > 5) {
        throw new Error(
          `Item #${index + 1}: skor TKP opsi ${letter} harus bilangan bulat 1 sampai 5.`
        );
      }
      return num;
    };

    scores.A = readScore("A", "score_a");
    scores.B = readScore("B", "score_b");
    scores.C = readScore("C", "score_c");
    scores.D = readScore("D", "score_d");
    scores.E = optionE ? readScore("E", "score_e") : 0;

    let bestLetter: OptionLetter = "A";
    let bestScore = scores.A;
    for (const l of VALID_OPTIONS) {
      if (l === "E" && !optionE) continue;
      if (scores[l] > bestScore) {
        bestScore = scores[l];
        bestLetter = l;
      }
    }
    correctOption = bestLetter;
  } else {
    const correctRaw = reqStr("correct_option").toUpperCase() as OptionLetter;
    if (!VALID_OPTIONS.includes(correctRaw)) {
      throw new Error(
        `Item #${index + 1}: "correct_option" harus salah satu dari A, B, C, D, atau E.`
      );
    }
    if (correctRaw === "E" && !optionE) {
      throw new Error(
        `Item #${index + 1}: "correct_option" adalah E, tetapi "option_e" kosong.`
      );
    }
    correctOption = correctRaw;
    scores[correctOption] = 5;
  }

  const mentionRaw = optStr("mention")?.toLowerCase() ?? "none";
  if (!VALID_MENTIONS.includes(mentionRaw as MentionTarget)) {
    throw new Error(
      `Item #${index + 1}: "mention" harus salah satu dari none, everyone, here, atau role.`
    );
  }

  let durationHours: number | null | undefined = undefined;
  if (obj.duration_hours !== undefined) {
    if (obj.duration_hours === null || obj.duration_hours === "") {
      durationHours = null;
    } else {
      const parsedHours = Number(obj.duration_hours);
      if (!Number.isFinite(parsedHours) || parsedHours <= 0 || parsedHours > 720) {
        throw new Error(
          `Item #${index + 1}: "duration_hours" harus antara 1 sampai 720 jam.`
        );
      }
      durationHours = parsedHours;
    }
  }

  return {
    category: optStr("category"),
    question_type: qTypeRaw,
    question: reqStr("question"),
    question_image_url: sanitizeImageUrl(
      obj.question_image_url,
      "question_image_url"
    ),
    option_a: reqStr("option_a"),
    option_b: reqStr("option_b"),
    option_c: reqStr("option_c"),
    option_d: reqStr("option_d"),
    option_e: optionE,
    scores,
    correct_option: correctOption,
    explanation: reqStr("explanation"),
    explanation_image_url: sanitizeImageUrl(
      obj.explanation_image_url,
      "explanation_image_url"
    ),
    duration_hours: durationHours,
    scheduled_at: normalizeScheduledAt(obj.scheduled_at ?? obj.publish_at, index),
    mention: mentionRaw as MentionTarget,
    mention_role_id: optStr("mention_role_id"),
  };
}

async function fetchQuestionStats(db: D1Database, questionId: number) {
  const row = await db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_count,
        COALESCE(SUM(points), 0) AS total_points
       FROM votes
       WHERE question_id = ?`
    )
    .bind(questionId)
    .first<{
      total: number;
      correct_count: number | null;
      total_points: number | null;
    }>();

  return computeStats(
    row?.total ?? 0,
    row?.correct_count ?? 0,
    row?.total_points ?? 0
  );
}

async function fetchVoteDistribution(
  db: D1Database,
  questionId: number
): Promise<Record<OptionLetter, number>> {
  const res = await db
    .prepare(
      "SELECT selected_option, COUNT(*) AS cnt FROM votes WHERE question_id = ? GROUP BY selected_option"
    )
    .bind(questionId)
    .all<{ selected_option: OptionLetter; cnt: number }>();

  const counts: Record<OptionLetter, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  for (const row of res.results) {
    if (row.selected_option in counts) {
      counts[row.selected_option] = row.cnt;
    }
  }
  return counts;
}

async function syncDiscordMessage(
  env: Env,
  question: QuestionRow,
  origin: string
): Promise<void> {
  if (!question.channel_id || !question.message_id) return;
  const db = getDb(env);
  const stats = await fetchQuestionStats(db, question.id);

  const res = await discordRequest(
    `/channels/${question.channel_id}/messages/${question.message_id}`,
    "PATCH",
    env.DISCORD_BOT_TOKEN,
    {
      embeds: buildQuestionEmbeds(question, stats, origin),
      components: buildQuestionComponents(question),
    }
  );

  if (!res.ok) {
    const errBody = await res.text();
    console.error(
      `Failed to PATCH Discord message ${question.message_id}: ${res.status} ${errBody}`
    );
  }
}

async function closeAndRecapQuestion(
  env: Env,
  questionId: number,
  fallbackOrigin?: string
): Promise<void> {
  const db = getDb(env);
  const closed = await db
    .prepare(
      "UPDATE questions SET is_closed = 1 WHERE id = ? AND is_closed = 0 RETURNING *"
    )
    .bind(questionId)
    .first<QuestionRow>();

  if (!closed) return;

  const origin =
    closed.public_origin || fallbackOrigin || env.PUBLIC_URL || "https://discord.com";

  await syncDiscordMessage(env, closed, origin);

  const targetChannel = closed.channel_id || env.DISCORD_CHANNEL_ID;
  if (!targetChannel) return;

  const [stats, counts] = await Promise.all([
    fetchQuestionStats(db, closed.id),
    fetchVoteDistribution(db, closed.id),
  ]);

  const recapPayload = buildRecapEmbedPayload({
    question: closed,
    stats,
    counts,
    origin,
  });

  const recapRes = await discordRequest(
    `/channels/${targetChannel}/messages`,
    "POST",
    env.DISCORD_BOT_TOKEN,
    recapPayload
  );

  if (!recapRes.ok) {
    const errBody = await recapRes.text();
    console.error(
      `Failed to send recap for question #${closed.id}: ${recapRes.status} ${errBody}`
    );
  }
}

async function postQuestionToDiscord(
  env: Env,
  row: QuestionRow,
  mention: MentionTarget,
  mentionRoleId: string | null | undefined,
  origin: string
): Promise<{ id: string; channel_id: string }> {
  const mentionData = buildMentionPayload(
    mention,
    mentionRoleId ?? env.DISCORD_PING_ROLE_ID
  );
  const initialStats = computeStats(0, 0, 0);
  const payload = {
    ...mentionData,
    embeds: buildQuestionEmbeds(row, initialStats, origin),
    components: buildQuestionComponents(row),
  };

  const discordRes = await discordRequest(
    `/channels/${env.DISCORD_CHANNEL_ID}/messages`,
    "POST",
    env.DISCORD_BOT_TOKEN,
    payload
  );

  if (!discordRes.ok) {
    const errText = await discordRes.text();
    throw new Error(
      `Gagal mengirim soal ke Discord (HTTP ${discordRes.status}): ${errText}`
    );
  }

  return (await discordRes.json()) as { id: string; channel_id: string };
}

async function publishQueuedRow(
  env: Env,
  row: QuestionRow,
  origin: string
): Promise<QuestionRow> {
  const messageData = await postQuestionToDiscord(
    env,
    row,
    row.mention_target ?? "none",
    row.mention_role_id,
    origin
  );
  const closesAt = computeClosesAt(row.duration_hours);
  const db = getDb(env);

  const updated = await db
    .prepare(
      `UPDATE questions
       SET published_at = datetime('now'),
           closes_at = COALESCE(?, closes_at),
           channel_id = ?,
           message_id = ?
       WHERE id = ?
       RETURNING *`
    )
    .bind(closesAt, messageData.channel_id, messageData.id, row.id)
    .first<QuestionRow>();

  return updated ?? row;
}

async function createAndPublishQuestion(
  input: NormalizedQuestionPayload,
  env: Env,
  origin: string
): Promise<{
  id: number;
  slug: string;
  status: "published" | "scheduled";
  publish_at: string | null;
  channel_id: string | null;
  message_id: string | null;
}> {
  const db = getDb(env);
  const slug = generateRandomSlug();
  const isScheduled = Boolean(input.scheduled_at);
  const closesAt = isScheduled ? null : computeClosesAt(input.duration_hours);

  const insertResult = await db
    .prepare(
      `INSERT INTO questions (
        slug, category, question_type, question, question_image_url,
        option_a, option_b, option_c, option_d, option_e,
        score_a, score_b, score_c, score_d, score_e,
        correct_option, explanation, explanation_image_url,
        closes_at, publish_at, published_at, duration_hours,
        mention_target, mention_role_id, public_origin
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        CASE WHEN ? IS NULL THEN datetime('now') ELSE NULL END,
        ?, ?, ?, ?
      )
      RETURNING *`
    )
    .bind(
      slug,
      input.category,
      input.question_type,
      input.question,
      input.question_image_url,
      input.option_a,
      input.option_b,
      input.option_c,
      input.option_d,
      input.option_e,
      input.scores.A,
      input.scores.B,
      input.scores.C,
      input.scores.D,
      input.scores.E,
      input.correct_option,
      input.explanation,
      input.explanation_image_url,
      closesAt,
      input.scheduled_at ?? null,
      input.scheduled_at ?? null,
      input.duration_hours ?? null,
      input.mention,
      input.mention_role_id,
      origin
    )
    .first<QuestionRow>();

  if (!insertResult) {
    throw new Error("Gagal menyimpan soal ke database D1.");
  }

  if (isScheduled) {
    return {
      id: insertResult.id,
      slug: insertResult.slug,
      status: "scheduled",
      publish_at: insertResult.publish_at,
      channel_id: null,
      message_id: null,
    };
  }

  let messageData: { id: string; channel_id: string };
  try {
    messageData = await postQuestionToDiscord(
      env,
      insertResult,
      input.mention,
      input.mention_role_id,
      origin
    );
  } catch (err) {
    await db.prepare("DELETE FROM questions WHERE id = ?").bind(insertResult.id).run();
    throw err;
  }

  await db
    .prepare("UPDATE questions SET channel_id = ?, message_id = ? WHERE id = ?")
    .bind(messageData.channel_id, messageData.id, insertResult.id)
    .run();

  return {
    id: insertResult.id,
    slug: insertResult.slug,
    status: "published",
    publish_at: null,
    channel_id: messageData.channel_id,
    message_id: messageData.id,
  };
}

async function handleUploadQuestions(
  request: Request,
  env: Env,
  origin: string
): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Body harus berupa JSON yang valid." }, 400);
  }

  let rawItems: unknown[];
  if (Array.isArray(body)) {
    rawItems = body;
  } else if (
    body &&
    typeof body === "object" &&
    Array.isArray((body as Record<string, unknown>).questions)
  ) {
    rawItems = (body as { questions: unknown[] }).questions;
  } else {
    rawItems = [body];
  }

  if (rawItems.length === 0) {
    return jsonResponse({ error: "Daftar soal kosong." }, 400);
  }

  let validated: NormalizedQuestionPayload[];
  try {
    validated = rawItems.map((item, idx) => validateQuestionInput(item, idx));
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Validasi soal gagal." },
      400
    );
  }

  const created: Array<{
    id: number;
    slug: string;
    status: "published" | "scheduled";
    publish_at: string | null;
    channel_id: string | null;
    message_id: string | null;
  }> = [];
  for (const q of validated) {
    try {
      const res = await createAndPublishQuestion(q, env, origin);
      created.push(res);
    } catch (err) {
      return jsonResponse(
        {
          error: err instanceof Error ? err.message : "Gagal mempublikasikan soal.",
          published_count: created.length,
          published: created,
        },
        502
      );
    }
  }

  return jsonResponse({
    ok: true,
    count: created.length,
    questions: created,
  });
}

async function handleUpdateQuestion(
  request: Request,
  env: Env,
  questionId: number,
  origin: string
): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Body harus berupa JSON yang valid." }, 400);
  }

  let parsed: NormalizedQuestionPayload;
  try {
    parsed = validateQuestionInput(body, 0);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Validasi soal gagal." },
      400
    );
  }

  const db = getDb(env);
  const existing = await db
    .prepare("SELECT * FROM questions WHERE id = ?")
    .bind(questionId)
    .first<QuestionRow>();

  if (!existing) {
    return jsonResponse({ error: "Soal tidak ditemukan." }, 404);
  }

  const isAlreadyPublished = existing.published_at !== null || Boolean(existing.message_id);
  const nextPublishAt = isAlreadyPublished
    ? existing.publish_at
    : parsed.scheduled_at !== undefined
    ? parsed.scheduled_at
    : existing.publish_at;
  const nextDuration =
    parsed.duration_hours === undefined ? existing.duration_hours : parsed.duration_hours;
  const nextClosesAt = !isAlreadyPublished
    ? null
    : parsed.duration_hours === undefined
    ? existing.closes_at
    : computeClosesAt(parsed.duration_hours);

  const updated = await db
    .prepare(
      `UPDATE questions SET
        category = ?, question_type = ?, question = ?, question_image_url = ?,
        option_a = ?, option_b = ?, option_c = ?, option_d = ?, option_e = ?,
        score_a = ?, score_b = ?, score_c = ?, score_d = ?, score_e = ?,
        correct_option = ?, explanation = ?, explanation_image_url = ?,
        closes_at = ?, publish_at = ?, duration_hours = ?,
        mention_target = ?, mention_role_id = ?,
        public_origin = COALESCE(public_origin, ?)
       WHERE id = ?
       RETURNING *`
    )
    .bind(
      parsed.category,
      parsed.question_type,
      parsed.question,
      parsed.question_image_url,
      parsed.option_a,
      parsed.option_b,
      parsed.option_c,
      parsed.option_d,
      parsed.option_e,
      parsed.scores.A,
      parsed.scores.B,
      parsed.scores.C,
      parsed.scores.D,
      parsed.scores.E,
      parsed.correct_option,
      parsed.explanation,
      parsed.explanation_image_url,
      nextClosesAt,
      nextPublishAt,
      nextDuration,
      parsed.mention,
      parsed.mention_role_id,
      origin,
      questionId
    )
    .first<QuestionRow>();

  if (!updated) {
    return jsonResponse({ error: "Gagal memperbarui soal." }, 500);
  }

  // Re-score existing votes if answer key, question type, or TKP weights were edited
  const existingVotes = await db
    .prepare("SELECT id, selected_option FROM votes WHERE question_id = ?")
    .bind(questionId)
    .all<{ id: number; selected_option: OptionLetter }>();

  if (existingVotes.results.length > 0) {
    const stmts = existingVotes.results.map((v) => {
      const pts = getOptionScore(updated, v.selected_option);
      const ok =
        updated.question_type === "tkp"
          ? pts === 5
            ? 1
            : 0
          : v.selected_option === updated.correct_option
          ? 1
          : 0;
      return db
        .prepare("UPDATE votes SET is_correct = ?, points = ? WHERE id = ?")
        .bind(ok, pts, v.id);
    });
    await db.batch(stmts);
  }

  await syncDiscordMessage(env, updated, origin);

  return jsonResponse({ ok: true, question: updated });
}

async function handleUploadMedia(request: Request, env: Env): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ error: "Gunakan multipart/form-data untuk upload." }, 400);
  }

  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return jsonResponse({ error: "Field file gambar tidak ditemukan." }, 400);
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return jsonResponse(
      { error: "Format gambar harus PNG, JPG, WebP, atau GIF." },
      400
    );
  }

  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
    return jsonResponse(
      { error: "Ukuran gambar harus antara 1 byte hingga 750 KB." },
      400
    );
  }

  const db = getDb(env);
  const id = crypto.randomUUID();
  const buffer = await file.arrayBuffer();

  await db
    .prepare(
      "INSERT INTO media (id, content_type, filename, data, size_bytes) VALUES (?, ?, ?, ?, ?)"
    )
    .bind(id, file.type, file.name || "image", buffer, file.size)
    .run();

  return jsonResponse({ ok: true, id, url: `/media/${id}` });
}

async function handleServeMedia(mediaId: string, env: Env): Promise<Response> {
  const db = getDb(env);
  const row = await db
    .prepare("SELECT content_type, data FROM media WHERE id = ?")
    .bind(mediaId)
    .first<{ content_type: string; data: ArrayBuffer | number[] }>();

  if (!row) {
    return new Response("Not Found", { status: 404 });
  }

  const bytes =
    row.data instanceof ArrayBuffer
      ? new Uint8Array(row.data)
      : new Uint8Array(row.data);

  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": row.content_type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function handleListQuestions(request: Request, env: Env): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  const db = getDb(env);
  const result = await db
    .prepare(
      `SELECT
        q.*,
        COUNT(v.id) AS total_votes,
        COALESCE(SUM(CASE WHEN v.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_votes,
        COALESCE(SUM(v.points), 0) AS total_points
       FROM questions q
       LEFT JOIN votes v ON v.question_id = q.id
       GROUP BY q.id
       ORDER BY q.id DESC`
    )
    .all<QuestionWithStats>();

  return jsonResponse({ ok: true, questions: result.results });
}

async function handleListVotes(
  request: Request,
  env: Env,
  questionId: number
): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  const db = getDb(env);
  const question = await db
    .prepare("SELECT * FROM questions WHERE id = ?")
    .bind(questionId)
    .first<QuestionRow>();

  if (!question) {
    return jsonResponse({ error: "Soal tidak ditemukan." }, 404);
  }

  const votes = await db
    .prepare(
      "SELECT id, question_id, user_id, username, selected_option, is_correct, points, created_at FROM votes WHERE question_id = ? ORDER BY id DESC"
    )
    .bind(questionId)
    .all<VoteRow>();

  return jsonResponse({ ok: true, question, votes: votes.results });
}

async function handleLockQuestion(
  request: Request,
  env: Env,
  questionId: number,
  origin: string
): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  let body: { is_closed?: boolean };
  try {
    body = (await request.json()) as { is_closed?: boolean };
  } catch {
    return jsonResponse({ error: "Body JSON tidak valid." }, 400);
  }

  const isClosed = body.is_closed ? 1 : 0;
  const db = getDb(env);
  const updated = await db
    .prepare("UPDATE questions SET is_closed = ? WHERE id = ? RETURNING *")
    .bind(isClosed, questionId)
    .first<QuestionRow>();

  if (!updated) {
    return jsonResponse({ error: "Soal tidak ditemukan." }, 404);
  }

  await syncDiscordMessage(env, updated, origin);
  return jsonResponse({ ok: true, is_closed: updated.is_closed });
}

async function handlePublishQuestionNow(
  request: Request,
  env: Env,
  questionId: number,
  origin: string
): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  const db = getDb(env);
  const existing = await db
    .prepare("SELECT * FROM questions WHERE id = ?")
    .bind(questionId)
    .first<QuestionRow>();

  if (!existing) {
    return jsonResponse({ error: "Soal tidak ditemukan." }, 404);
  }

  if (existing.published_at !== null && existing.message_id) {
    return jsonResponse({ error: "Soal ini sudah diposting ke Discord." }, 400);
  }

  try {
    const published = await publishQueuedRow(env, existing, existing.public_origin || origin);
    return jsonResponse({ ok: true, question: published });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Gagal memposting soal terjadwal." },
      502
    );
  }
}

async function handleDeleteQuestion(
  request: Request,
  env: Env,
  questionId: number
): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  const db = getDb(env);
  const existing = await db
    .prepare("SELECT id, channel_id, message_id FROM questions WHERE id = ?")
    .bind(questionId)
    .first<Pick<QuestionRow, "id" | "channel_id" | "message_id">>();

  if (!existing) {
    return jsonResponse({ error: "Soal tidak ditemukan." }, 404);
  }

  if (existing.channel_id && existing.message_id) {
    await discordRequest(
      `/channels/${existing.channel_id}/messages/${existing.message_id}`,
      "DELETE",
      env.DISCORD_BOT_TOKEN
    ).catch(() => undefined);
  }

  await db.prepare("DELETE FROM questions WHERE id = ?").bind(questionId).run();
  return jsonResponse({ ok: true });
}

async function handleResetAllQuestions(
  request: Request,
  env: Env
): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  const db = getDb(env);
  const all = await db
    .prepare("SELECT id, channel_id, message_id FROM questions")
    .all<Pick<QuestionRow, "id" | "channel_id" | "message_id">>();

  let deletedDiscordMessages = 0;
  for (const row of all.results) {
    if (!row.channel_id || !row.message_id) continue;
    const res = await discordRequest(
      `/channels/${row.channel_id}/messages/${row.message_id}`,
      "DELETE",
      env.DISCORD_BOT_TOKEN
    ).catch(() => null);
    if (res && (res.ok || res.status === 404)) {
      deletedDiscordMessages++;
    }
  }

  await db.batch([
    db.prepare("DELETE FROM votes"),
    db.prepare("DELETE FROM questions"),
    db.prepare("DELETE FROM media"),
    db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('questions', 'votes')"),
  ]);

  return jsonResponse({
    ok: true,
    deleted_questions: all.results.length,
    deleted_discord_messages: deletedDiscordMessages,
  });
}

async function fetchLeaderboard(
  db: D1Database,
  period: "semua" | "bulan" | "minggu"
): Promise<LeaderboardEntry[]> {
  const whereClause =
    period === "minggu"
      ? "WHERE v.created_at >= datetime('now', '-7 days')"
      : period === "bulan"
      ? "WHERE v.created_at >= datetime('now', '-30 days')"
      : "";

  const res = await db
    .prepare(
      `SELECT
        v.user_id AS user_id,
        MAX(v.username) AS username,
        COALESCE(SUM(v.points), 0) AS total_points,
        COALESCE(SUM(v.is_correct), 0) AS correct_count,
        COUNT(*) AS answered_count
       FROM votes v
       ${whereClause}
       GROUP BY v.user_id
       ORDER BY total_points DESC, correct_count DESC, answered_count ASC
       LIMIT 10`
    )
    .all<LeaderboardEntry>();

  return res.results;
}

async function fetchPersonalStats(db: D1Database, userId: string) {
  const summaryRow = await db
    .prepare(
      `SELECT
        COALESCE(SUM(points), 0) AS total_points,
        COALESCE(SUM(is_correct), 0) AS correct_count,
        COUNT(*) AS answered_count
       FROM votes
       WHERE user_id = ?`
    )
    .bind(userId)
    .first<{
      total_points: number | null;
      correct_count: number | null;
      answered_count: number | null;
    }>();

  const catRes = await db
    .prepare(
      `SELECT
        COALESCE(NULLIF(TRIM(q.category), ''), 'Umum') AS category,
        COUNT(*) AS answered_count,
        COALESCE(SUM(v.is_correct), 0) AS correct_count,
        COALESCE(SUM(v.points), 0) AS total_points
       FROM votes v
       JOIN questions q ON q.id = v.question_id
       WHERE v.user_id = ?
       GROUP BY COALESCE(NULLIF(TRIM(q.category), ''), 'Umum')
       ORDER BY total_points DESC`
    )
    .bind(userId)
    .all<CategoryStatEntry>();

  return {
    summary: {
      total_points: summaryRow?.total_points ?? 0,
      correct_count: summaryRow?.correct_count ?? 0,
      answered_count: summaryRow?.answered_count ?? 0,
    },
    byCategory: catRes.results,
  };
}

async function handleGetLeaderboard(request: Request, env: Env): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }
  const url = new URL(request.url);
  const rawPeriod = url.searchParams.get("period") ?? "semua";
  const period =
    rawPeriod === "minggu" || rawPeriod === "bulan" ? rawPeriod : "semua";
  const db = getDb(env);
  const entries = await fetchLeaderboard(db, period);
  return jsonResponse({ ok: true, period, leaderboard: entries });
}

async function handleRegisterSlashCommands(
  request: Request,
  env: Env
): Promise<Response> {
  if (!(await isAuthorizedAdmin(request, env))) {
    return jsonResponse({ error: "Unauthorized: ADMIN_SECRET tidak valid." }, 401);
  }

  let appId = env.DISCORD_APPLICATION_ID?.trim();
  if (!appId) {
    const appRes = await discordRequest(
      "/oauth2/applications/@me",
      "GET",
      env.DISCORD_BOT_TOKEN
    );
    if (!appRes.ok) {
      const txt = await appRes.text();
      return jsonResponse(
        { error: `Gagal mengambil Application ID Discord: ${txt}` },
        502
      );
    }
    const appJson = (await appRes.json()) as { id: string };
    appId = appJson.id;
  }

  const regRes = await discordRequest(
    `/applications/${appId}/commands`,
    "PUT",
    env.DISCORD_BOT_TOKEN,
    SLASH_COMMANDS_DEFINITION
  );

  if (!regRes.ok) {
    const txt = await regRes.text();
    return jsonResponse(
      { error: `Gagal mendaftarkan slash commands: ${txt}` },
      502
    );
  }

  const commands = await regRes.json();
  return jsonResponse({ ok: true, application_id: appId, commands });
}

async function handlePublicQuestion(slug: string, env: Env): Promise<Response> {
  const db = getDb(env);
  const question = await db
    .prepare(
      `SELECT
        id, slug, category, question_type, question, question_image_url,
        option_a, option_b, option_c, option_d, option_e,
        score_a, score_b, score_c, score_d, score_e,
        correct_option, explanation, explanation_image_url,
        is_closed, closes_at
       FROM questions
       WHERE slug = ?`
    )
    .bind(slug)
    .first<QuestionRow>();

  if (!question) {
    return jsonResponse({ error: "Pembahasan tidak ditemukan." }, 404);
  }

  const stats = await fetchQuestionStats(db, question.id);
  return jsonResponse({
    ok: true,
    question: {
      slug: question.slug,
      category: question.category,
      question_type: question.question_type,
      question: question.question,
      question_image_url: question.question_image_url,
      option_a: question.option_a,
      option_b: question.option_b,
      option_c: question.option_c,
      option_d: question.option_d,
      option_e: question.option_e,
      score_a: question.score_a,
      score_b: question.score_b,
      score_c: question.score_c,
      score_d: question.score_d,
      score_e: question.score_e,
      correct_option: question.correct_option,
      explanation: question.explanation,
      explanation_image_url: question.explanation_image_url,
      is_closed: question.is_closed,
      closes_at: question.closes_at,
    },
    stats,
  });
}

async function handleInteractions(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  origin: string
): Promise<Response> {
  const signature = request.headers.get("X-Signature-Ed25519");
  const timestamp = request.headers.get("X-Signature-Timestamp");
  if (!signature || !timestamp) {
    return new Response("Missing signature headers", { status: 401 });
  }

  const rawBody = await request.text();
  const isValid = await verifyKey(
    rawBody,
    signature,
    timestamp,
    env.DISCORD_PUBLIC_KEY
  );
  if (!isValid) {
    return new Response("Invalid request signature", { status: 401 });
  }

  const interaction = JSON.parse(rawBody) as DiscordInteraction;

  if (interaction.type === InteractionType.PING) {
    return jsonResponse({ type: InteractionResponseType.PONG });
  }

  try {
    return await processVerifiedInteraction(interaction, env, ctx, origin);
  } catch (err) {
    console.error("Interaction error:", err);
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content:
          "Terjadi gangguan sementara saat memproses interaksi. Silakan coba lagi.",
        flags: InteractionResponseFlags.EPHEMERAL,
      },
    });
  }
}

async function processVerifiedInteraction(
  interaction: DiscordInteraction,
  env: Env,
  ctx: ExecutionContext,
  origin: string
): Promise<Response> {
  const actor = interaction.member?.user ?? interaction.user;
  const userId = actor?.id;
  const username =
    interaction.member?.nick ??
    actor?.global_name ??
    actor?.username ??
    null;

  // Handle Slash Commands: /leaderboard and /skor
  if (interaction.type === InteractionType.APPLICATION_COMMAND) {
    const cmdName = interaction.data?.name;
    const db = getDb(env);

    if (cmdName === "leaderboard") {
      const optPeriod = interaction.data?.options?.find(
        (o) => o.name === "periode"
      )?.value;
      const period =
        optPeriod === "minggu" || optPeriod === "bulan" ? optPeriod : "semua";
      const entries = await fetchLeaderboard(db, period);
      return jsonResponse({
        type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        data: buildLeaderboardEmbed(entries, period),
      });
    }

    if (cmdName === "skor") {
      if (!userId) {
        return jsonResponse({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: {
            content: "Gagal mengidentifikasi pengguna Discord.",
            flags: InteractionResponseFlags.EPHEMERAL,
          },
        });
      }
      const stats = await fetchPersonalStats(db, userId);
      return jsonResponse({
        type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        data: buildPersonalStatsEmbed(userId, stats.summary, stats.byCategory),
      });
    }

    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content: "Perintah tidak dikenali.",
        flags: InteractionResponseFlags.EPHEMERAL,
      },
    });
  }

  if (interaction.type !== InteractionType.MESSAGE_COMPONENT) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content: "Tipe interaksi tidak didukung.",
        flags: InteractionResponseFlags.EPHEMERAL,
      },
    });
  }

  const customId = interaction.data?.custom_id ?? "";
  const match = /^ans:(\d+):([A-E])$/.exec(customId);
  if (!match) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content: "Tombol interaksi tidak dikenali.",
        flags: InteractionResponseFlags.EPHEMERAL,
      },
    });
  }

  const questionId = Number(match[1]);
  const selectedOption = match[2] as OptionLetter;

  if (!userId) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content: "Gagal mengidentifikasi pengguna Discord.",
        flags: InteractionResponseFlags.EPHEMERAL,
      },
    });
  }

  const db = getDb(env);
  const joined = await db
    .prepare(
      `SELECT
        q.*,
        v.selected_option AS prev_selected_option,
        v.is_correct AS prev_is_correct,
        v.points AS prev_points
       FROM questions q
       LEFT JOIN votes v ON v.question_id = q.id AND v.user_id = ?
       WHERE q.id = ?`
    )
    .bind(userId, questionId)
    .first<
      QuestionRow & {
        prev_selected_option: OptionLetter | null;
        prev_is_correct: number | null;
        prev_points: number | null;
      }
    >();

  if (!joined) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content: "Soal tidak ditemukan di database.",
        flags: InteractionResponseFlags.EPHEMERAL,
      },
    });
  }

  const question: QuestionRow = joined;

  const validOption = getAvailableOptions(question).some(
    (opt) => opt.letter === selectedOption
  );
  if (!validOption) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content: "Pilihan opsi tidak valid untuk soal ini.",
        flags: InteractionResponseFlags.EPHEMERAL,
      },
    });
  }

  if (joined.prev_selected_option !== null) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: buildEphemeralFeedbackData({
        question,
        origin,
        mode: "locked",
        previousOption: joined.prev_selected_option,
        previousIsCorrect: joined.prev_is_correct === 1,
        previousPoints: joined.prev_points ?? 0,
      }),
    });
  }

  const closeUnix = parseSqliteUtcToUnix(question.closes_at);
  const isExpired =
    closeUnix !== null && Math.floor(Date.now() / 1000) >= closeUnix;

  if (question.is_closed === 1 || isExpired) {
    if (question.is_closed === 0 && isExpired) {
      ctx.waitUntil(closeAndRecapQuestion(env, question.id, origin));
    }
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: buildEphemeralFeedbackData({
        question,
        origin,
        mode: "closed",
      }),
    });
  }

  const awardedPoints = getOptionScore(question, selectedOption);
  const isCorrect =
    question.question_type === "tkp"
      ? awardedPoints === 5
        ? 1
        : 0
      : selectedOption === question.correct_option
      ? 1
      : 0;

  try {
    await db
      .prepare(
        "INSERT INTO votes (question_id, user_id, username, selected_option, is_correct, points) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .bind(questionId, userId, username, selectedOption, isCorrect, awardedPoints)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      const raceVote = await db
        .prepare(
          "SELECT selected_option, is_correct, points FROM votes WHERE question_id = ? AND user_id = ?"
        )
        .bind(questionId, userId)
        .first<Pick<VoteRow, "selected_option" | "is_correct" | "points">>();

      if (raceVote) {
        return jsonResponse({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: buildEphemeralFeedbackData({
            question,
            origin,
            mode: "locked",
            previousOption: raceVote.selected_option,
            previousIsCorrect: raceVote.is_correct === 1,
            previousPoints: raceVote.points,
          }),
        });
      }
    }
    throw err;
  }

  const targetChannelId =
    question.channel_id ??
    interaction.message?.channel_id ??
    interaction.channel_id ??
    env.DISCORD_CHANNEL_ID;
  const targetMessageId = question.message_id ?? interaction.message?.id;

  if (targetChannelId && targetMessageId) {
    const questionForSync: QuestionRow = {
      ...question,
      channel_id: targetChannelId,
      message_id: targetMessageId,
    };
    ctx.waitUntil(syncDiscordMessage(env, questionForSync, origin));
  }

  const feedbackMode =
    question.question_type === "tkp"
      ? "tkp_scored"
      : isCorrect === 1
      ? "correct"
      : "wrong";

  return jsonResponse({
    type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
    data: buildEphemeralFeedbackData({
      question,
      origin,
      mode: feedbackMode,
      selectedOption,
      awardedPoints,
    }),
  });
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const { pathname, origin } = url;

    if (request.method === "GET" && pathname === "/api/health") {
      return jsonResponse({ ok: true, service: "discord-quiz-bot", version: 5 });
    }

    const publicQMatch = /^\/api\/public\/questions\/([a-z0-9_-]{8,64})$/i.exec(
      pathname
    );
    if (request.method === "GET" && publicQMatch) {
      return handlePublicQuestion(publicQMatch[1], env);
    }

    const mediaMatch = /^\/media\/([a-f0-9-]+)$/i.exec(pathname);
    if (request.method === "GET" && mediaMatch) {
      return handleServeMedia(mediaMatch[1], env);
    }

    if (request.method === "POST" && pathname === "/api/media") {
      return handleUploadMedia(request, env);
    }

    if (request.method === "GET" && pathname === "/api/leaderboard") {
      return handleGetLeaderboard(request, env);
    }

    if (
      request.method === "POST" &&
      pathname === "/api/discord/register-commands"
    ) {
      return handleRegisterSlashCommands(request, env);
    }

    if (request.method === "GET" && pathname === "/api/questions") {
      return handleListQuestions(request, env);
    }

    if (request.method === "DELETE" && pathname === "/api/questions") {
      return handleResetAllQuestions(request, env);
    }

    if (
      request.method === "POST" &&
      (pathname === "/api/questions" || pathname === "/admin")
    ) {
      return handleUploadQuestions(request, env, origin);
    }

    const updateMatch = /^\/api\/questions\/(\d+)$/.exec(pathname);
    if (request.method === "PUT" && updateMatch) {
      return handleUpdateQuestion(request, env, Number(updateMatch[1]), origin);
    }

    const votesMatch = /^\/api\/questions\/(\d+)\/votes$/.exec(pathname);
    if (request.method === "GET" && votesMatch) {
      return handleListVotes(request, env, Number(votesMatch[1]));
    }

    const lockMatch = /^\/api\/questions\/(\d+)\/lock$/.exec(pathname);
    if (request.method === "POST" && lockMatch) {
      return handleLockQuestion(request, env, Number(lockMatch[1]), origin);
    }

    const publishMatch = /^\/api\/questions\/(\d+)\/publish$/.exec(pathname);
    if (request.method === "POST" && publishMatch) {
      return handlePublishQuestionNow(request, env, Number(publishMatch[1]), origin);
    }

    const deleteMatch = /^\/api\/questions\/(\d+)$/.exec(pathname);
    if (request.method === "DELETE" && deleteMatch) {
      return handleDeleteQuestion(request, env, Number(deleteMatch[1]));
    }

    if (request.method === "POST" && pathname === "/interactions") {
      return handleInteractions(request, env, ctx, origin);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  },

  async scheduled(
    _event: ScheduledEvent,
    env: Env,
    _ctx: ExecutionContext
  ): Promise<void> {
    const db = getDb(env);

    // 1. Publish due scheduled feed items
    const dueScheduled = await db
      .prepare(
        `SELECT * FROM questions
         WHERE published_at IS NULL
           AND publish_at IS NOT NULL
           AND publish_at <= datetime('now')
         ORDER BY publish_at ASC, id ASC
         LIMIT 15`
      )
      .all<QuestionRow>();

    for (let i = 0; i < dueScheduled.results.length; i++) {
      const queued = dueScheduled.results[i];
      try {
        const origin =
          queued.public_origin ||
          env.PUBLIC_URL ||
          "https://discord-quiz-bot.iglow.workers.dev";
        await publishQueuedRow(env, queued, origin);
        if (i + 1 < dueScheduled.results.length) {
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      } catch (err) {
        console.error(
          `Failed to publish scheduled question #${queued.id}:`,
          err instanceof Error ? err.message : err
        );
      }
    }

    // 2. Auto-close and recap expired published questions
    const expired = await db
      .prepare(
        `SELECT id FROM questions
         WHERE is_closed = 0
           AND published_at IS NOT NULL
           AND closes_at IS NOT NULL
           AND closes_at <= datetime('now')
         LIMIT 20`
      )
      .all<{ id: number }>();

    for (const row of expired.results) {
      await closeAndRecapQuestion(env, row.id);
    }
  },
};
