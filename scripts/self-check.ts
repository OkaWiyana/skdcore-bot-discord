import assert from "node:assert/strict";
import {
  buildEphemeralFeedbackData,
  buildMentionPayload,
  buildQuestionComponents,
  buildQuestionEmbeds,
  computeStats,
  formatStatsFooter,
  getCategoryEmbedColor,
  toDiscordPlainText,
} from "../src/discord";
import { QuestionRow } from "../src/types";

const sampleQuestion: QuestionRow = {
  id: 2,
  slug: "a1b2c3d4e5f6a7b8c9d0",
  category: "TIU - Deret Angka",
  question: "Jika 36 \\div 3 \\times 2^3 - 4^2 = ...",
  question_image_url: "/media/abc-123",
  option_a: "32",
  option_b: "48",
  option_c: "64",
  option_d: "80",
  option_e: "96",
  correct_option: "D",
  explanation: "[langkah]\n36 ÷ 3 × 2^3 - 4^2 = 36 ÷ 3 × 8 - 16\n= 96 - 16\n= 80\n[/langkah]",
  explanation_image_url: null,
  is_closed: 0,
  channel_id: "111",
  message_id: "222",
  created_at: "2026-11-27 10:00:00",
};

assert.equal(getCategoryEmbedColor("Deret Angka"), 0x2563eb);
assert.equal(getCategoryEmbedColor("TIU"), 0x2563eb);
assert.equal(getCategoryEmbedColor("TWK"), 0x16a34a);
assert.equal(getCategoryEmbedColor("TKP"), 0xeab308);
assert.equal(getCategoryEmbedColor("Umum"), 0x0891b2);
assert.equal(getCategoryEmbedColor("TIU", true), 0x64748b);

const stats = computeStats(3, 2);
assert.equal(stats.correctPct, 67);
assert.equal(stats.wrongPct, 33);
assert.equal(formatStatsFooter(stats), "📊 Benar: 67% | Salah: 33% (3 peserta)");

assert.equal(
  toDiscordPlainText("Nilai $\\frac{3}{4}$ dan 2^3"),
  "Nilai (3)/(4) dan 2³"
);

const tableFormatted = toDiscordPlainText("| X | Y |\n| --- | --- |\n| 10 | 20 |");
assert.ok(tableFormatted.includes("X  | Y"));
assert.ok(tableFormatted.includes("10 | 20"));

const stepFormatted = toDiscordPlainText(sampleQuestion.explanation);
assert.ok(stepFormatted.includes("```"));
assert.ok(stepFormatted.includes("2³"));

// With question image -> 2 stacked embeds (image in #0 above options in #1)
const embedsWithImg = buildQuestionEmbeds(sampleQuestion, stats, "https://quiz.example.workers.dev");
assert.equal(embedsWithImg.length, 2);
assert.equal(embedsWithImg[0].title, "Latihan Soal · TIU - Deret Angka");
assert.equal(embedsWithImg[0].color, 0x2563eb);
assert.deepEqual(embedsWithImg[0].image, { url: "https://quiz.example.workers.dev/media/abc-123" });
assert.ok(String(embedsWithImg[1].description).includes("Pilihan Jawaban"));

// Without question image -> single unified embed
const embedsNoImg = buildQuestionEmbeds({ ...sampleQuestion, question_image_url: null }, stats, "https://quiz.example.workers.dev");
assert.equal(embedsNoImg.length, 1);

const openComponents = buildQuestionComponents(sampleQuestion);
assert.equal(openComponents[0].components.length, 5);
assert.equal(openComponents[0].components[0].disabled, false);

const closedComponents = buildQuestionComponents({ ...sampleQuestion, is_closed: 1 });
assert.equal(closedComponents[0].components[0].disabled, true);

const feedback = buildEphemeralFeedbackData({
  question: sampleQuestion,
  origin: "https://quiz.example.workers.dev",
  mode: "locked",
  previousOption: "B",
  previousIsCorrect: false,
});
assert.equal(feedback.flags, 64);
assert.equal(
  feedback.components[0].components[0].url,
  "https://quiz.example.workers.dev/q/a1b2c3d4e5f6a7b8c9d0"
);

assert.deepEqual(buildMentionPayload("none"), { allowed_mentions: { parse: [] } });
assert.deepEqual(buildMentionPayload("everyone"), {
  content: "@everyone Soal latihan baru sudah tersedia!",
  allowed_mentions: { parse: ["everyone"] },
});
assert.deepEqual(buildMentionPayload("role", "123456789012345678"), {
  content: "<@&123456789012345678> Soal latihan baru sudah tersedia!",
  allowed_mentions: { roles: ["123456789012345678"] },
});

console.log("All assertions passed.");
