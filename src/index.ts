import {
  InteractionResponseFlags,
  InteractionResponseType,
  InteractionType,
  verifyKey,
} from "discord-interactions";
import {
  buildEphemeralFeedbackData,
  buildMentionPayload,
  buildQuestionComponents,
  buildQuestionEmbeds,
  computeStats,
  discordRequest,
  getAvailableOptions,
} from "./discord";
import { renderAdminPage } from "./templates/admin";
import {
  renderExplanationPage,
  renderNotFoundExplanationPage,
} from "./templates/explanation";
import {
  DiscordInteraction,
  Env,
  MentionTarget,
  OptionLetter,
  QuestionInput,
  QuestionRow,
  QuestionWithStats,
  VoteRow,
} from "./types";

const VALID_OPTIONS: readonly OptionLetter[] = ["A", "B", "C", "D", "E"];
const VALID_MENTIONS: readonly MentionTarget[] = ["none", "everyone", "here", "role"];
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

const HTML_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; font-src 'self' https://cdn.jsdelivr.net https://fonts.gstatic.com; img-src 'self' https: http: data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self';";

function generateRandomSlug(byteLength = 10): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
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

function htmlResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-store",
      "Content-Security-Policy": HTML_CSP,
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

function validateQuestionInput(raw: unknown, index: number): QuestionInput {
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

  const correctRaw = reqStr("correct_option").toUpperCase() as OptionLetter;
  if (!VALID_OPTIONS.includes(correctRaw)) {
    throw new Error(
      `Item #${index + 1}: "correct_option" harus salah satu dari A, B, C, D, atau E.`
    );
  }

  const optionE = optStr("option_e");
  if (correctRaw === "E" && !optionE) {
    throw new Error(
      `Item #${index + 1}: "correct_option" adalah E, tetapi "option_e" kosong.`
    );
  }

  const mentionRaw = optStr("mention")?.toLowerCase() ?? "none";
  if (!VALID_MENTIONS.includes(mentionRaw as MentionTarget)) {
    throw new Error(
      `Item #${index + 1}: "mention" harus salah satu dari none, everyone, here, atau role.`
    );
  }

  return {
    category: optStr("category"),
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
    correct_option: correctRaw,
    explanation: reqStr("explanation"),
    explanation_image_url: sanitizeImageUrl(
      obj.explanation_image_url,
      "explanation_image_url"
    ),
    mention: mentionRaw as MentionTarget,
    mention_role_id: optStr("mention_role_id"),
  };
}

async function fetchQuestionStats(db: D1Database, questionId: number) {
  const row = await db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_count
       FROM votes
       WHERE question_id = ?`
    )
    .bind(questionId)
    .first<{ total: number; correct_count: number | null }>();

  return computeStats(row?.total ?? 0, row?.correct_count ?? 0);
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

async function createAndPublishQuestion(
  input: QuestionInput,
  env: Env,
  origin: string
): Promise<{ id: number; slug: string; channel_id: string; message_id: string }> {
  const mentionData = buildMentionPayload(
    input.mention ?? "none",
    input.mention_role_id ?? env.DISCORD_PING_ROLE_ID
  );
  const db = getDb(env);
  const slug = generateRandomSlug();
  const insertResult = await db
    .prepare(
      `INSERT INTO questions (
        slug, category, question, question_image_url, option_a, option_b, option_c, option_d, option_e,
        correct_option, explanation, explanation_image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING *`
    )
    .bind(
      slug,
      input.category ?? null,
      input.question,
      input.question_image_url ?? null,
      input.option_a,
      input.option_b,
      input.option_c,
      input.option_d,
      input.option_e ?? null,
      input.correct_option,
      input.explanation,
      input.explanation_image_url ?? null
    )
    .first<QuestionRow>();

  if (!insertResult) {
    throw new Error("Gagal menyimpan soal ke database D1.");
  }

  const initialStats = computeStats(0, 0);
  const payload = {
    ...mentionData,
    embeds: buildQuestionEmbeds(insertResult, initialStats, origin),
    components: buildQuestionComponents(insertResult),
  };

  const discordRes = await discordRequest(
    `/channels/${env.DISCORD_CHANNEL_ID}/messages`,
    "POST",
    env.DISCORD_BOT_TOKEN,
    payload
  );

  if (!discordRes.ok) {
    const errText = await discordRes.text();
    await db
      .prepare("DELETE FROM questions WHERE id = ?")
      .bind(insertResult.id)
      .run();
    throw new Error(
      `Gagal mengirim soal ke Discord (HTTP ${discordRes.status}): ${errText}`
    );
  }

  const messageData = (await discordRes.json()) as {
    id: string;
    channel_id: string;
  };

  await db
    .prepare("UPDATE questions SET channel_id = ?, message_id = ? WHERE id = ?")
    .bind(messageData.channel_id, messageData.id, insertResult.id)
    .run();

  return {
    id: insertResult.id,
    slug: insertResult.slug,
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

  let validated: QuestionInput[];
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
    channel_id: string;
    message_id: string;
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
        COALESCE(SUM(CASE WHEN v.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_votes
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
      "SELECT id, question_id, user_id, username, selected_option, is_correct, created_at FROM votes WHERE question_id = ? ORDER BY id DESC"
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

async function handleExplanationPage(
  slug: string,
  env: Env,
  origin: string
): Promise<Response> {
  const db = getDb(env);
  const question = await db
    .prepare("SELECT * FROM questions WHERE slug = ?")
    .bind(slug)
    .first<QuestionRow>();

  if (!question) {
    return htmlResponse(renderNotFoundExplanationPage(), 404);
  }

  const stats = await fetchQuestionStats(db, question.id);
  return htmlResponse(renderExplanationPage({ question, stats, origin }));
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
  const actor = interaction.member?.user ?? interaction.user;
  const userId = actor?.id;
  const username =
    interaction.member?.nick ??
    actor?.global_name ??
    actor?.username ??
    null;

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
  const question = await db
    .prepare("SELECT * FROM questions WHERE id = ?")
    .bind(questionId)
    .first<QuestionRow>();

  if (!question) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content: "Soal tidak ditemukan di database.",
        flags: InteractionResponseFlags.EPHEMERAL,
      },
    });
  }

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

  const existingVote = await db
    .prepare(
      "SELECT selected_option, is_correct FROM votes WHERE question_id = ? AND user_id = ?"
    )
    .bind(questionId, userId)
    .first<Pick<VoteRow, "selected_option" | "is_correct">>();

  if (existingVote) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: buildEphemeralFeedbackData({
        question,
        origin,
        mode: "locked",
        previousOption: existingVote.selected_option,
        previousIsCorrect: existingVote.is_correct === 1,
      }),
    });
  }

  if (question.is_closed === 1) {
    return jsonResponse({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: buildEphemeralFeedbackData({
        question,
        origin,
        mode: "closed",
      }),
    });
  }

  const isCorrect = selectedOption === question.correct_option ? 1 : 0;

  try {
    await db
      .prepare(
        "INSERT INTO votes (question_id, user_id, username, selected_option, is_correct) VALUES (?, ?, ?, ?, ?)"
      )
      .bind(questionId, userId, username, selectedOption, isCorrect)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      const raceVote = await db
        .prepare(
          "SELECT selected_option, is_correct FROM votes WHERE question_id = ? AND user_id = ?"
        )
        .bind(questionId, userId)
        .first<Pick<VoteRow, "selected_option" | "is_correct">>();

      if (raceVote) {
        return jsonResponse({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: buildEphemeralFeedbackData({
            question,
            origin,
            mode: "locked",
            previousOption: raceVote.selected_option,
            previousIsCorrect: raceVote.is_correct === 1,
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

  return jsonResponse({
    type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
    data: buildEphemeralFeedbackData({
      question,
      origin,
      mode: isCorrect === 1 ? "correct" : "wrong",
      selectedOption,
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

    if (request.method === "GET" && pathname === "/") {
      return jsonResponse({ ok: true, service: "discord-quiz-bot", version: 2 });
    }

    if (request.method === "GET" && pathname === "/admin") {
      return htmlResponse(renderAdminPage());
    }

    const qPageMatch = /^\/q\/([a-z0-9_-]{8,64})$/i.exec(pathname);
    if (request.method === "GET" && qPageMatch) {
      return handleExplanationPage(qPageMatch[1], env, origin);
    }

    const mediaMatch = /^\/media\/([a-f0-9-]+)$/i.exec(pathname);
    if (request.method === "GET" && mediaMatch) {
      return handleServeMedia(mediaMatch[1], env);
    }

    if (request.method === "POST" && pathname === "/api/media") {
      return handleUploadMedia(request, env);
    }

    if (request.method === "GET" && pathname === "/api/questions") {
      return handleListQuestions(request, env);
    }

    if (
      request.method === "POST" &&
      (pathname === "/api/questions" || pathname === "/admin")
    ) {
      return handleUploadQuestions(request, env, origin);
    }

    const votesMatch = /^\/api\/questions\/(\d+)\/votes$/.exec(pathname);
    if (request.method === "GET" && votesMatch) {
      return handleListVotes(request, env, Number(votesMatch[1]));
    }

    const lockMatch = /^\/api\/questions\/(\d+)\/lock$/.exec(pathname);
    if (request.method === "POST" && lockMatch) {
      return handleLockQuestion(request, env, Number(lockMatch[1]), origin);
    }

    const deleteMatch = /^\/api\/questions\/(\d+)$/.exec(pathname);
    if (request.method === "DELETE" && deleteMatch) {
      return handleDeleteQuestion(request, env, Number(deleteMatch[1]));
    }

    if (request.method === "POST" && pathname === "/interactions") {
      return handleInteractions(request, env, ctx, origin);
    }

    return new Response("Not Found", { status: 404 });
  },
};
