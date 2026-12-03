import { useState } from "react";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { RichMath } from "@/components/RichMath";
import { Badge } from "@/components/ui/badge";
import {
  cn,
  formatDiscordPlain,
  getCategoryHexColor,
  OPTION_LETTERS,
} from "@/lib/utils";

export interface PreviewFormState {
  category: string;
  questionType: "standard" | "tkp";
  question: string;
  questionImageUrl: string;
  options: string[];
  correctOption: string;
  scores: number[];
  explanation: string;
  explanationImageUrl: string;
  notifyMode: string;
  notifyRoleId: string;
  durationHours: string;
}

export function DiscordPreview({ state }: { state: PreviewFormState }) {
  const [mode, setMode] = useState<"embed" | "reply" | "web">("embed");
  const accentHex = getCategoryHexColor(state.category);
  const categoryLabel = state.category.trim() || "Umum";
  const isTkp = state.questionType === "tkp";
  const hoursNum = Number.parseInt(state.durationHours, 10);
  const hasDuration = Number.isFinite(hoursNum) && hoursNum > 0;

  let pingLabel = "";
  if (state.notifyMode === "everyone") pingLabel = "@everyone";
  else if (state.notifyMode === "here") pingLabel = "@here";
  else if (state.notifyMode === "role" && state.notifyRoleId.trim()) {
    pingLabel = `<@&${state.notifyRoleId.trim()}>`;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-border bg-muted/60 p-1">
          {[
            { id: "embed", label: "Embed Discord" },
            { id: "reply", label: "Balasan Discord" },
            { id: "web", label: "Halaman Web" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id as "embed" | "reply" | "web")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                mode === item.id
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground">
          Simulasi tampilan langsung
        </span>
      </div>

      {mode === "embed" && (
        <div className="rounded-xl bg-[#313338] p-4 text-[#dbdee1] shadow-sm font-sans text-sm">
          <div className="mb-2 flex items-center gap-2 text-xs">
            <span className="font-semibold text-white">skdcore-bot-quiz</span>
            <span className="rounded bg-[#5865f2] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              APP
            </span>
            <span className="text-[#949ba4]">Baru saja</span>
          </div>

          {pingLabel && (
            <p className="mb-2 text-xs">
              <span className="rounded bg-[#5865f2]/30 px-1 py-0.5 font-medium text-[#c9cdfb]">
                {pingLabel}
              </span>{" "}
              <span className="text-[#dbdee1]">
                Soal latihan baru sudah tersedia!
              </span>
            </p>
          )}

          <div
            className="rounded bg-[#2b2d31] p-3.5 border-l-4 space-y-2.5"
            style={{ borderLeftColor: accentHex }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-white text-[15px]">
                Latihan Soal · {categoryLabel}
                {isTkp ? " (TKP Skala 1-5)" : ""}
              </p>
            </div>

            <div className="whitespace-pre-wrap leading-relaxed text-[13.5px] text-[#dbdee1]">
              {state.question.trim()
                ? formatDiscordPlain(state.question)
                : "Pertanyaan akan muncul di sini saat Anda mengetik..."}
            </div>

            <div className="space-y-1.5 pt-1">
              {OPTION_LETTERS.map((letter, idx) => {
                const rawOpt = state.options[idx] ?? "";
                const trimmed = rawOpt.trim();
                if (!trimmed && idx >= 2) return null;
                return (
                  <div
                    key={letter}
                    className="flex items-start gap-2 text-[13.5px]"
                  >
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded bg-[#3f4147] text-[11px] font-bold text-white">
                      {letter}
                    </span>
                    <span className="text-[#dbdee1]">
                      {trimmed ? formatDiscordPlain(trimmed) : `Opsi ${letter}`}
                    </span>
                  </div>
                );
              })}
            </div>

            {state.questionImageUrl.trim() && (
              <img
                src={state.questionImageUrl.trim()}
                alt="Gambar soal"
                className="mt-2 max-h-48 rounded-lg border border-white/10 object-contain"
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
              <div>
                <p className="font-semibold text-white mb-0.5">
                  Statistik Jawaban
                </p>
                <p className="font-mono text-[#949ba4]">[..........] (0)</p>
                <p className="text-[#b5bac1]">
                  {isTkp ? "Rata-rata: 0.0 / 5" : "Benar 0% · Salah 0%"}
                </p>
              </div>
              <div>
                <p className="font-semibold text-white mb-0.5">Partisipasi</p>
                <p className="text-[#b5bac1]">0 peserta</p>
                <p className="text-[#b5bac1]">
                  Status: Terbuka
                  {hasDuration ? ` · Tutup dlm ${hoursNum}j` : ""}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {OPTION_LETTERS.map((letter) => (
              <span
                key={letter}
                className="inline-flex h-8 min-w-11 items-center justify-center rounded bg-[#4e5058] px-3 text-xs font-semibold text-white"
              >
                {letter}
              </span>
            ))}
          </div>
        </div>
      )}

      {mode === "reply" && (
        <div className="rounded-xl bg-[#313338] p-4 text-[#dbdee1] shadow-sm text-sm space-y-2.5">
          <div className="text-xs text-[#949ba4]">
            Hanya kamu yang dapat melihat ini · Pembahasan
          </div>
          <div
            className="rounded bg-[#2b2d31] p-3.5 border-l-4 space-y-2"
            style={{ borderLeftColor: "#16a34a" }}
          >
            <p className="font-semibold text-white">
              {isTkp
                ? `Pilihan terbaik bernilai 5 poin (${state.scores
                    .map((s, idx) => `${OPTION_LETTERS[idx]}=${s}`)
                    .join(" · ")})`
                : `Jawaban Benar! (+5 poin) · Kunci: ${state.correctOption}`}
            </p>
            <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#dbdee1]">
              {state.explanation.trim()
                ? formatDiscordPlain(state.explanation)
                : "Pembahasan lengkap akan dikirim ke peserta sebagai balasan pribadi (ephemeral)."}
            </div>
            {state.explanationImageUrl.trim() && (
              <img
                src={state.explanationImageUrl.trim()}
                alt="Gambar pembahasan"
                className="mt-2 max-h-44 rounded-lg border border-white/10 object-contain"
              />
            )}
            <div className="pt-1">
              <span className="inline-flex items-center gap-1.5 rounded bg-[#4e5058] px-3 py-1.5 text-xs font-medium text-white">
                <ExternalLink className="size-3.5" />
                Lihat Pembahasan Lengkap
              </span>
            </div>
          </div>
        </div>
      )}

      {mode === "web" && (
        <div className="rounded-xl border border-border bg-background p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge
                style={{
                  backgroundColor: accentHex,
                  color: "#fff",
                  borderColor: "transparent",
                }}
              >
                {categoryLabel}
              </Badge>
              <Badge variant="outline">
                {isTkp ? "TKP Skala 1-5" : "Pilihan Ganda (+5/0)"}
              </Badge>
            </div>
            <span className="text-xs text-muted-foreground">
              Halaman Baca Siswa (/q/...)
            </span>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pertanyaan
            </h3>
            <RichMath
              text={
                state.question.trim()
                  ? state.question
                  : "Tulis soal untuk melihat hasil render KaTeX dan layout web."
              }
            />
            {state.questionImageUrl.trim() && (
              <img
                src={state.questionImageUrl.trim()}
                alt="Ilustrasi soal"
                className="max-h-56 rounded-lg border border-border object-contain"
              />
            )}
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            {OPTION_LETTERS.map((letter, idx) => {
              const rawOpt = state.options[idx] ?? "";
              if (!rawOpt.trim() && idx >= 2) return null;
              const isBest = !isTkp && state.correctOption === letter;
              const tkpScore = state.scores[idx] ?? 1;
              return (
                <div
                  key={letter}
                  className={cn(
                    "flex items-start justify-between gap-3 rounded-lg border p-2.5 text-sm",
                    isBest || (isTkp && tkpScore === 5)
                      ? "border-emerald-500/40 bg-emerald-500/8"
                      : "border-border bg-card",
                  )}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-muted font-mono text-xs font-bold">
                      {letter}
                    </span>
                    <div className="min-w-0">
                      <RichMath
                        text={rawOpt.trim() || `Opsi ${letter}`}
                        inline
                      />
                    </div>
                  </div>
                  {isTkp ? (
                    <Badge variant={tkpScore === 5 ? "success" : "secondary"}>
                      +{tkpScore} poin
                    </Badge>
                  ) : isBest ? (
                    <Badge variant="success" className="shrink-0">
                      <CheckCircle2 className="size-3" />
                      Kunci
                    </Badge>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pembahasan
            </h3>
            <RichMath
              text={
                state.explanation.trim()
                  ? state.explanation
                  : "Tulis pembahasan dengan KaTeX ($...$), [langkah], atau tabel Markdown."
              }
            />
            {state.explanationImageUrl.trim() && (
              <img
                src={state.explanationImageUrl.trim()}
                alt="Ilustrasi pembahasan"
                className="max-h-56 rounded-lg border border-border object-contain"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
