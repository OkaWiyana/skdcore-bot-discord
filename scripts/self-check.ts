import assert from "node:assert/strict";
import {
  buildEphemeralFeedbackData,
  buildLeaderboardEmbed,
  buildMentionPayload,
  buildPersonalStatsEmbed,
  buildQuestionComponents,
  buildQuestionEmbeds,
  buildRecapEmbedPayload,
  computeStats,
  formatStatsFooter,
  getCategoryEmbedColor,
  getOptionScore,
  toDiscordPlainText,
} from "../src/discord";
import { QuestionRow } from "../src/types";

const sampleQuestion: QuestionRow = {
  id: 2,
  slug: "a1b2c3d4e5f6a7b8c9d0",
  category: "TIU - Deret Angka",
  question_type: "standard",
  question: "Jika 36 \\div 3 \\times 2^3 - 4^2 = ...",
  question_image_url: "/media/abc-123",
  option_a: "32",
  option_b: "48",
  option_c: "64",
  option_d: "80",
  option_e: "96",
  score_a: 0,
  score_b: 0,
  score_c: 0,
  score_d: 5,
  score_e: 0,
  correct_option: "D",
  explanation: "[langkah]\n36 ÷ 3 × 2^3 - 4^2 = 36 ÷ 3 × 8 - 16\n= 96 - 16\n= 80\n[/langkah]",
  explanation_image_url: null,
  is_closed: 0,
  closes_at: "2026-12-03 10:00:00",
  publish_at: null,
  published_at: "2026-11-27 10:00:00",
  duration_hours: 24,
  mention_target: "none",
  mention_role_id: null,
  public_origin: "https://quiz.example.workers.dev",
  channel_id: "111",
  message_id: "222",
  created_at: "2026-11-27 10:00:00",
};

const tkpQuestion: QuestionRow = {
  ...sampleQuestion,
  id: 3,
  category: "TKP",
  question_type: "tkp",
  score_a: 5,
  score_b: 4,
  score_c: 3,
  score_d: 2,
  score_e: 1,
  correct_option: "A",
};

assert.equal(getCategoryEmbedColor("Deret Angka"), 0x2563eb);
assert.equal(getCategoryEmbedColor("TWK"), 0x16a34a);
assert.equal(getCategoryEmbedColor("TKP"), 0xeab308);
assert.equal(getCategoryEmbedColor("Umum"), 0x0891b2);
assert.equal(getCategoryEmbedColor("TIU", true), 0x64748b);

assert.equal(getOptionScore(sampleQuestion, "D"), 5);
assert.equal(getOptionScore(sampleQuestion, "A"), 0);
assert.equal(getOptionScore(tkpQuestion, "A"), 5);
assert.equal(getOptionScore(tkpQuestion, "C"), 3);
assert.equal(getOptionScore(tkpQuestion, "E"), 1);

const stats = computeStats(3, 2, 10);
assert.equal(stats.correctPct, 67);
assert.equal(stats.wrongPct, 33);
assert.equal(formatStatsFooter(stats), "📊 Benar: 67% | Salah: 33% (3 peserta)");

const tkpStats = computeStats(2, 1, 9);
assert.equal(tkpStats.avgScore, 4.5);
assert.equal(formatStatsFooter(tkpStats, "tkp"), "📊 Rata-rata Skor: 4.5/5 | Skor 5: 50% (2 peserta)");

assert.equal(
  toDiscordPlainText("Nilai $\\frac{3}{4}$ dan 2^3"),
  "Nilai (3)/(4) dan 2³"
);

const tableFormatted = toDiscordPlainText("| X | Y |\n| --- | --- |\n| 10 | 20 |");
assert.ok(tableFormatted.includes("X  | Y"));
assert.ok(tableFormatted.includes("---+---"));
assert.ok(tableFormatted.includes("10 | 20"));

const plainTableFormatted = toDiscordPlainText("| 2 | 4 |\n| 3 | 9 |");
assert.ok(plainTableFormatted.includes("2 | 4\n3 | 9"));
assert.ok(!plainTableFormatted.includes("---+---"));

const embedsWithImg = buildQuestionEmbeds(sampleQuestion, stats, "https://quiz.example.workers.dev");
assert.equal(embedsWithImg.length, 2);
assert.equal(embedsWithImg[0].title, "Latihan Soal · TIU - Deret Angka");
assert.equal(embedsWithImg[0].color, 0x2563eb);
assert.deepEqual(embedsWithImg[0].image, { url: "https://quiz.example.workers.dev/media/abc-123" });

const openComponents = buildQuestionComponents(sampleQuestion);
assert.equal(openComponents[0].components.length, 5);
assert.equal(openComponents[0].components[0].disabled, false);

const closedComponents = buildQuestionComponents({ ...sampleQuestion, is_closed: 1 });
assert.equal(closedComponents[0].components[0].disabled, true);

const tkpFeedback = buildEphemeralFeedbackData({
  question: tkpQuestion,
  origin: "https://quiz.example.workers.dev",
  mode: "tkp_scored",
  selectedOption: "B",
  awardedPoints: 4,
});
assert.equal(tkpFeedback.flags, 64);
assert.ok(String(tkpFeedback.embeds[0].title).includes("4/5"));

const recap = buildRecapEmbedPayload({
  question: tkpQuestion,
  stats: tkpStats,
  counts: { A: 1, B: 1, C: 0, D: 0, E: 0 },
  origin: "https://quiz.example.workers.dev",
});
assert.ok(String((recap.embeds as Array<{ title: string }>)[0].title).includes("Rekap Kuis Ditutup"));

const lb = buildLeaderboardEmbed(
  [{ user_id: "1001", username: "Raka", total_points: 15, correct_count: 3, answered_count: 3 }],
  "minggu"
);
assert.ok(lb.embeds[0].description.includes("15 poin"));

const personal = buildPersonalStatsEmbed(
  "1001",
  { total_points: 15, correct_count: 3, answered_count: 4 },
  [{ category: "TIU", answered_count: 4, correct_count: 3, total_points: 15 }]
);
assert.equal(personal.flags, 64);
assert.ok(personal.embeds[0].description.includes("75%"));

assert.deepEqual(buildMentionPayload("none"), { allowed_mentions: { parse: [] } });
assert.deepEqual(buildMentionPayload("everyone"), {
  content: "@everyone Soal latihan baru sudah tersedia!",
  allowed_mentions: { parse: ["everyone"] },
});

console.log("All assertions passed.");
