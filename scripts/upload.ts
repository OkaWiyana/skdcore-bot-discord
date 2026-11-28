import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvFallback(filePath: string): Record<string, string> {
  if (!existsSync(filePath)) return {};
  const result: Record<string, string> = {};
  const content = readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

async function main() {
  const cwd = process.cwd();
  const devVars = {
    ...loadEnvFallback(resolve(cwd, ".env")),
    ...loadEnvFallback(resolve(cwd, ".dev.vars")),
  };

  const workerUrl = (
    process.env.WORKER_URL ??
    devVars.WORKER_URL ??
    "http://127.0.0.1:8787"
  ).replace(/\/+$/, "");

  const adminSecret = process.env.ADMIN_SECRET ?? devVars.ADMIN_SECRET;
  if (!adminSecret) {
    console.error(
      "❌ ADMIN_SECRET tidak ditemukan. Set environment variable ADMIN_SECRET atau isi di .dev.vars."
    );
    process.exit(1);
  }

  const fileArg = process.argv[2] ?? "questions.json";
  const questionsPath = resolve(cwd, fileArg);
  if (!existsSync(questionsPath)) {
    console.error(`❌ File soal tidak ditemukan: ${questionsPath}`);
    process.exit(1);
  }

  const rawJson = readFileSync(questionsPath, "utf8");
  const parsed = JSON.parse(rawJson) as unknown;
  const questions = Array.isArray(parsed) ? parsed : [parsed];

  console.log(`📤 Mengupload ${questions.length} soal ke ${workerUrl}/api/questions ...`);

  const response = await fetch(`${workerUrl}/api/questions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-admin-secret": adminSecret,
    },
    body: JSON.stringify(questions),
  });

  const data = (await response.json()) as {
    ok?: boolean;
    count?: number;
    questions?: Array<{ id: number; channel_id: string; message_id: string }>;
    error?: string;
  };

  if (!response.ok) {
    console.error(`❌ Gagal upload (HTTP ${response.status}): ${data.error ?? JSON.stringify(data)}`);
    process.exit(1);
  }

  console.log(`✅ Berhasil mengupload ${data.count ?? 0} soal:`);
  for (const q of data.questions ?? []) {
    console.log(`   - Soal #${q.id} -> channel=${q.channel_id}, message=${q.message_id}`);
  }
}

main().catch((err) => {
  console.error("❌ Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
