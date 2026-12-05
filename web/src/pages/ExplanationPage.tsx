import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  LockOpen,
  Moon,
  Sun,
  Users,
} from "lucide-react";
import { RichMath } from "@/components/RichMath";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  cn,
  getCategoryHexColor,
  OPTION_LETTERS,
  type PublicStats,
  type QuestionItem,
} from "@/lib/utils";

interface ExplanationPageProps {
  slug: string;
  isDark: boolean;
  onToggleTheme: () => void;
}

interface PublicQuestionResponse {
  ok: boolean;
  question?: QuestionItem;
  stats?: PublicStats;
  error?: string;
}

export function ExplanationPage({ slug, isDark, onToggleTheme }: ExplanationPageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState<QuestionItem | null>(null);
  const [stats, setStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/public/questions/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = (await res.json()) as PublicQuestionResponse;
        if (!res.ok || !data.ok || !data.question) {
          throw new Error(data.error || "Pembahasan soal tidak ditemukan.");
        }
        if (active) {
          setQuestion(data.question);
          setStats(data.stats ?? null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat pembahasan.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const accentHex = getCategoryHexColor(question?.category);
  const isTkp = question?.question_type === "tkp";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/skdcoreicon.svg"
              alt="SKDCORE"
              className="h-9 w-9 rounded-lg shrink-0 object-contain"
            />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold sm:text-base">
                Pembahasan Soal SKD
              </h1>
              <p className="truncate text-xs text-muted-foreground font-mono">/q/{slug}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={onToggleTheme}
              aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
              title={isDark ? "Mode Terang" : "Mode Gelap"}
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 space-y-5">
        {loading && (
          <Card>
            <CardContent className="space-y-4 py-6">
              <div className="flex gap-2">
                <div className="h-6 w-20 animate-pulse rounded-md bg-muted" />
                <div className="h-6 w-28 animate-pulse rounded-md bg-muted" />
              </div>
              <div className="h-5 w-full animate-pulse rounded bg-muted" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
              <div className="space-y-2 pt-2">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="h-11 w-full animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && error && (
          <div className="space-y-4">
            <Alert variant="destructive">
              <div className="space-y-1">
                <p className="font-semibold">Halaman tidak ditemukan</p>
                <p className="text-xs opacity-90">{error}</p>
              </div>
            </Alert>
            <a
              href="/admin"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft className="size-4" />
              Kembali ke halaman admin
            </a>
          </div>
        )}

        {!loading && question && (
          <>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <Badge
                  style={{
                    backgroundColor: accentHex,
                    color: "#ffffff",
                    borderColor: "transparent",
                  }}
                >
                  {question.category?.trim() || "Umum"}
                </Badge>
                <Badge variant="outline">
                  {isTkp ? "TKP (Skala 1-5)" : "Pilihan Ganda (+5 / 0)"}
                </Badge>
                <Badge variant={question.is_closed === 1 ? "secondary" : "info"}>
                  {question.is_closed === 1 ? (
                    <>
                      <Lock className="size-3" />
                      Ditutup
                    </>
                  ) : (
                    <>
                      <LockOpen className="size-3" />
                      Terbuka
                    </>
                  )}
                </Badge>
              </div>

              {stats && (
                <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                  <Users className="size-3.5 shrink-0" />
                  <span>
                    {stats.total} peserta ·{" "}
                    {isTkp
                      ? `Rata-rata ${stats.avgScore}/5`
                      : `Benar ${stats.correctPct}%`}
                  </span>
                </div>
              )}
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Pertanyaan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <RichMath text={question.question} className="text-[15.5px] leading-relaxed" />

                {question.question_image_url && (
                  <img
                    src={question.question_image_url}
                    alt="Ilustrasi pertanyaan"
                    className="max-h-96 w-auto rounded-xl border border-border object-contain bg-muted/20"
                  />
                )}

                <div className="space-y-2 pt-2">
                  {OPTION_LETTERS.map((letter, idx) => {
                    const key = `option_${letter.toLowerCase()}` as keyof QuestionItem;
                    const scoreKey = `score_${letter.toLowerCase()}` as keyof QuestionItem;
                    const optionText = question[key] as string | null;
                    if (!optionText || !optionText.trim()) return null;

                    const tkpScore = Number(question[scoreKey] ?? 1);
                    const isBest = isTkp ? tkpScore === 5 : question.correct_option === letter;

                    return (
                      <div
                        key={letter}
                        className={cn(
                          "flex items-start justify-between gap-3 rounded-xl border p-3.5 text-sm transition-colors",
                          isBest
                            ? "border-emerald-500/45 bg-emerald-500/8"
                            : "border-border bg-card",
                        )}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={cn(
                              "inline-flex size-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold",
                              isBest
                                ? "border-emerald-700 bg-emerald-700 text-white"
                                : "border-border bg-muted text-foreground",
                            )}
                          >
                            {letter}
                          </span>
                          <div className="min-w-0 leading-relaxed">
                            <RichMath text={optionText} inline />
                          </div>
                        </div>

                        {isTkp ? (
                          <Badge
                            variant={tkpScore === 5 ? "success" : "secondary"}
                            className="shrink-0"
                          >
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
              </CardContent>
            </Card>

            <Card className="border-emerald-500/30">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="size-4" />
                  Pembahasan Lengkap
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <RichMath text={question.explanation} className="text-[15.5px] leading-relaxed" />

                {question.explanation_image_url && (
                  <img
                    src={question.explanation_image_url}
                    alt="Ilustrasi pembahasan"
                    className="max-h-96 w-auto rounded-xl border border-border object-contain bg-muted/20"
                  />
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
