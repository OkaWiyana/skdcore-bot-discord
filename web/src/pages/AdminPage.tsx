import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Bell,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Globe,
  HelpCircle,
  KeyRound,
  ListChecks,
  Loader2,
  Lock,
  LockOpen,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sun,
  Trash2,
  Trophy,
  Upload,
  Users,
  X,
} from "lucide-react";
import { DiscordPreview } from "@/components/DiscordPreview";
import { DropzoneField } from "@/components/DropzoneField";
import { WordEditor } from "@/components/WordEditor";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  buildStaggeredBatchPlan,
  cn,
  formatUtcInTimeZone,
  getBrowserTimeZone,
  getCategoryHexColor,
  getDefaultStaggeredTimes,
  getTimeZoneShortLabel,
  getTomorrowDateInTimeZone,
  localDateTimeToIsoUtc,
  OPTION_LETTERS,
  parseCsvToQuestions,
  SAMPLE_CSV_TEMPLATE,
  SAMPLE_JSON_TEMPLATE,
  updateTkpScoresWithSwap,
  utcStringToLocalInput,
  type LeaderboardItem,
  type MentionTarget,
  type OptionLetter,
  type QuestionItem,
  type QuestionType,
  type SkdcoreSyncConfigState,
  type VoteItem,
} from "@/lib/utils";

const SECRET_STORAGE_KEY = "quiz_admin_secret";
const TIMEZONE_STORAGE_KEY = "quiz_admin_timezone";

const TIMEZONE_PRESETS = [
  { value: "Asia/Makassar", label: "WITA (Bali / Makassar)" },
  { value: "Asia/Jakarta", label: "WIB (Jakarta)" },
  { value: "Asia/Jayapura", label: "WIT (Jayapura)" },
] as const;

const CATEGORY_PRESETS = ["TIU", "TWK", "TKP", "Umum"] as const;

interface AdminPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

interface FeedbackBanner {
  variant: "info" | "success" | "destructive" | "warning";
  message: string;
}

interface QuizFormState {
  categoryPreset: string;
  categoryDetail: string;
  questionType: QuestionType;
  question: string;
  questionImageUrl: string;
  options: [string, string, string, string, string];
  correctOption: OptionLetter;
  scores: [number, number, number, number, number];
  explanation: string;
  explanationImageUrl: string;
  notifyMode: MentionTarget;
  notifyRoleId: string;
  durationHours: string;
  scheduleEnabled: boolean;
  scheduleWib: string;
}

function buildCategoryValue(preset: string, detail: string): string {
  const p = preset.trim();
  const d = detail.trim();
  if (!d) return p || "Umum";
  if (!p) return d;
  if (d.toLowerCase().startsWith(p.toLowerCase())) return d;
  return `${p} ${d}`;
}

function splitCategoryValue(raw: string): { preset: string; detail: string } {
  const clean = raw.trim();
  if (!clean) return { preset: "Umum", detail: "" };
  for (const preset of CATEGORY_PRESETS) {
    if (clean.toLowerCase() === preset.toLowerCase()) {
      return { preset, detail: "" };
    }
    if (clean.toLowerCase().startsWith(`${preset.toLowerCase()} `)) {
      return { preset, detail: clean.slice(preset.length).trim() };
    }
  }
  return { preset: "", detail: clean };
}

function getDefaultTomorrowLocalDate(timeZone?: string): string {
  return getTomorrowDateInTimeZone(timeZone ?? getBrowserTimeZone());
}

const INITIAL_FORM: QuizFormState = {
  categoryPreset: "TIU",
  categoryDetail: "",
  questionType: "standard",
  question: "",
  questionImageUrl: "",
  options: ["", "", "", "", ""],
  correctOption: "A",
  scores: [5, 4, 3, 2, 1],
  explanation: "",
  explanationImageUrl: "",
  notifyMode: "none",
  notifyRoleId: "",
  durationHours: "",
  scheduleEnabled: false,
  scheduleWib: `${getDefaultTomorrowLocalDate()}T07:00`,
};

export function AdminPage({ isDark, onToggleTheme }: AdminPageProps) {
  const [secret, setSecret] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return window.sessionStorage.getItem(SECRET_STORAGE_KEY) ?? "";
  });
  const [showSecret, setShowSecret] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const browserTimeZone = useMemo(() => getBrowserTimeZone(), []);
  const [timezonePref, setTimezonePref] = useState<string>(() => {
    if (typeof window === "undefined") return "auto";
    return window.localStorage.getItem(TIMEZONE_STORAGE_KEY) || "auto";
  });
  const activeTimeZone =
    timezonePref === "auto" ? browserTimeZone : timezonePref;
  const tzLabel = useMemo(
    () => getTimeZoneShortLabel(activeTimeZone),
    [activeTimeZone],
  );

  function handleTimezoneChange(nextPref: string) {
    setTimezonePref(nextPref);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(TIMEZONE_STORAGE_KEY, nextPref);
    }
  }

  const [activeTab, setActiveTab] = useState("compose");
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);

  // Composer form & edit mode
  const [form, setForm] = useState<QuizFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Discord preview modal state
  const [discordPreviewOpen, setDiscordPreviewOpen] = useState(false);

  // SKDCORE auto-sync state
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncSaving, setSyncSaving] = useState(false);
  const [syncRunning, setSyncRunning] = useState(false);
  const [syncHasSecret, setSyncHasSecret] = useState(true);
  const [syncImportedCount, setSyncImportedCount] = useState(0);
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [syncSourceUrl, setSyncSourceUrl] = useState("https://www.skdcore.web.id");
  const [syncTimezone, setSyncTimezone] = useState<string>(() => getBrowserTimeZone());
  const [syncTimesRaw, setSyncTimesRaw] = useState("08:00, 08:10, 08:20");
  const [syncStrategy, setSyncStrategy] = useState<"rotate" | "any">("rotate");
  const [syncDurationHours, setSyncDurationHours] = useState("");
  const [syncMention, setSyncMention] = useState<MentionTarget>("none");
  const [syncMentionRoleId, setSyncMentionRoleId] = useState("");
  const [syncMeta, setSyncMeta] = useState<{
    last_sync_at: string | null;
    last_sync_status: "idle" | "ok" | "empty" | "error";
    last_sync_error: string | null;
    last_synced_count: number;
  }>({
    last_sync_at: null,
    last_sync_status: "idle",
    last_sync_error: null,
    last_synced_count: 0,
  });

  // Batch JSON / CSV import & schedule feed
  const [batchFormat, setBatchFormat] = useState<"json" | "csv">("csv");
  const [batchJsonText, setBatchJsonText] = useState("");
  const [batchCsvText, setBatchCsvText] = useState("");
  const [batchScheduleMode, setBatchScheduleMode] = useState<"now" | "daily">("now");
  const [batchScheduleStrategy, setBatchScheduleStrategy] = useState<"custom" | "skd_mix">(
    "skd_mix",
  );
  const [batchPerDayCount, setBatchPerDayCount] = useState<number>(3);
  const [batchTiuCount, setBatchTiuCount] = useState<number>(1);
  const [batchTwkCount, setBatchTwkCount] = useState<number>(1);
  const [batchTkpCount, setBatchTkpCount] = useState<number>(1);
  const [batchTimesRaw, setBatchTimesRaw] = useState<string>("07:00, 12:30, 19:00");
  const [batchStartDate, setBatchStartDate] = useState<string>(() =>
    getDefaultTomorrowLocalDate(),
  );
  const [batchMention, setBatchMention] = useState<MentionTarget>("none");
  const [batchDurationHours, setBatchDurationHours] = useState<string>("");
  const [batchSubmitting, setBatchSubmitting] = useState(false);
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  // Questions list
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "hardest" | "popular" | "schedule">("newest");
  const [publishingId, setPublishingId] = useState<number | null>(null);

  // Participants dialog
  const [votesDialogOpen, setVotesDialogOpen] = useState(false);
  const [votesDialogQuestion, setVotesDialogQuestion] =
    useState<QuestionItem | null>(null);
  const [votesList, setVotesList] = useState<VoteItem[]>([]);
  const [loadingVotes, setLoadingVotes] = useState(false);

  // Delete / Reset confirmation dialogs
  const [deleteTarget, setDeleteTarget] = useState<QuestionItem | null>(null);
  const [deletingSingle, setDeletingSingle] = useState(false);
  const [resetAllOpen, setResetAllOpen] = useState(false);
  const [resettingAll, setResettingAll] = useState(false);

  // Leaderboard & Bot
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<
    "semua" | "bulan" | "minggu"
  >("semua");
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [registeringCommands, setRegisteringCommands] = useState(false);
  const [commandResult, setCommandResult] = useState<string | null>(null);

  const authHeaders = useCallback(
    (extra?: Record<string, string>) => ({
      "x-admin-secret": secret.trim(),
      ...(extra ?? {}),
    }),
    [secret],
  );

  const loadQuestions = useCallback(
    async (explicitSecret?: string) => {
      const token = (explicitSecret ?? secret).trim();
      if (!token) {
        setFeedback({
          variant: "warning",
          message: "Masukkan Kata Sandi Admin terlebih dahulu untuk memuat daftar soal.",
        });
        return false;
      }

      setLoadingQuestions(true);
      try {
        const res = await fetch("/api/questions", {
          headers: { "x-admin-secret": token },
        });
        const data = (await res.json()) as {
          ok?: boolean;
          questions?: QuestionItem[];
          error?: string;
        };
        if (!res.ok || !data.ok) {
          throw new Error(data.error || `Gagal memuat soal (${res.status})`);
        }
        setQuestions(data.questions ?? []);
        setIsConnected(true);
        return true;
      } catch (error) {
        setIsConnected(false);
        setFeedback({
          variant: "destructive",
          message:
            error instanceof Error
              ? error.message
              : "Gagal terhubung ke API admin.",
        });
        return false;
      } finally {
        setLoadingQuestions(false);
      }
    },
    [secret],
  );

  const loadLeaderboard = useCallback(
    async (
      period: "semua" | "bulan" | "minggu" = leaderboardPeriod,
      explicitSecret?: string,
    ) => {
      const token = (explicitSecret ?? secret).trim();
      if (!token) return;

      setLoadingLeaderboard(true);
      try {
        const res = await fetch(
          `/api/leaderboard?period=${encodeURIComponent(period)}`,
          {
            headers: { "x-admin-secret": token },
          },
        );
        const data = (await res.json()) as {
          ok?: boolean;
          leaderboard?: LeaderboardItem[];
          error?: string;
        };
        if (!res.ok || !data.ok) {
          throw new Error(
            data.error || `Gagal memuat leaderboard (${res.status})`,
          );
        }
        setLeaderboard(data.leaderboard ?? []);
      } catch (error) {
        setFeedback({
          variant: "destructive",
          message:
            error instanceof Error
              ? error.message
              : "Gagal memuat leaderboard.",
        });
      } finally {
        setLoadingLeaderboard(false);
      }
    },
    [leaderboardPeriod, secret],
  );

  const applySyncConfigFromServer = useCallback(
    (cfg: SkdcoreSyncConfigState) => {
      setSyncEnabled(Boolean(cfg.enabled));
      setSyncSourceUrl(cfg.source_url || "https://www.skdcore.web.id");
      // When untouched (idle & disabled), adopt admin's current browser location timezone automatically
      setSyncTimezone(
        !cfg.enabled && cfg.last_sync_status === "idle"
          ? activeTimeZone
          : cfg.timezone || activeTimeZone,
      );
      setSyncTimesRaw((cfg.schedule_times ?? ["08:00", "08:10", "08:20"]).join(", "));
      setSyncStrategy(cfg.strategy === "any" ? "any" : "rotate");
      setSyncDurationHours(cfg.duration_hours ? String(cfg.duration_hours) : "");
      setSyncMention(cfg.mention ?? "none");
      setSyncMentionRoleId(cfg.mention_role_id ?? "");
      setSyncMeta({
        last_sync_at: cfg.last_sync_at ?? null,
        last_sync_status: cfg.last_sync_status ?? "idle",
        last_sync_error: cfg.last_sync_error ?? null,
        last_synced_count: cfg.last_synced_count ?? 0,
      });
    },
    [activeTimeZone],
  );

  const loadSkdcoreSync = useCallback(
    async (explicitSecret?: string) => {
      const token = (explicitSecret ?? secret).trim();
      if (!token) return;
      setSyncLoading(true);
      try {
        const res = await fetch("/api/sync/skdcore", {
          headers: { "x-admin-secret": token },
        });
        const data = (await res.json()) as {
          ok?: boolean;
          config?: SkdcoreSyncConfigState;
          has_secret?: boolean;
          imported_count?: number;
        };
        if (res.ok && data.ok && data.config) {
          applySyncConfigFromServer(data.config);
          setSyncHasSecret(Boolean(data.has_secret));
          setSyncImportedCount(data.imported_count ?? 0);
        }
      } catch {
        // Non-blocking on initial connect
      } finally {
        setSyncLoading(false);
      }
    },
    [secret, applySyncConfigFromServer],
  );

  useEffect(() => {
    if (secret.trim()) {
      void loadQuestions(secret);
      void loadLeaderboard("semua", secret);
      void loadSkdcoreSync(secret);
    }
    // Run only once on mount when secret was persisted in sessionStorage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSecretChange(val: string) {
    setSecret(val);
    if (typeof window !== "undefined") {
      if (val.trim()) {
        window.sessionStorage.setItem(SECRET_STORAGE_KEY, val.trim());
      } else {
        window.sessionStorage.removeItem(SECRET_STORAGE_KEY);
      }
    }
  }

  async function handleConnect() {
    const ok = await loadQuestions();
    if (ok) {
      await Promise.all([loadLeaderboard(leaderboardPeriod), loadSkdcoreSync()]);
      setFeedback({
        variant: "success",
        message: "Terhubung ke server quiz admin.",
      });
    }
  }

  async function saveSkdcoreSync(overrideEnabled?: boolean) {
    if (!secret.trim()) {
      setFeedback({
        variant: "warning",
        message: "Masukkan Kata Sandi Admin terlebih dahulu.",
      });
      return;
    }
    const nextEnabled =
      typeof overrideEnabled === "boolean" ? overrideEnabled : syncEnabled;
    if (typeof overrideEnabled === "boolean") {
      setSyncEnabled(overrideEnabled);
    }
    setSyncSaving(true);
    try {
      const durNum = Number.parseInt(syncDurationHours, 10);
      const res = await fetch("/api/sync/skdcore", {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          enabled: nextEnabled,
          source_url: syncSourceUrl.trim(),
          timezone: syncTimezone,
          schedule_times: syncTimesRaw,
          strategy: syncStrategy,
          duration_hours: Number.isFinite(durNum) && durNum > 0 ? durNum : null,
          mention: syncMention,
          mention_role_id: syncMention === "role" ? syncMentionRoleId.trim() || null : null,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        config?: SkdcoreSyncConfigState;
        has_secret?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.config) {
        throw new Error(data.error || "Gagal menyimpan pengaturan sync.");
      }
      applySyncConfigFromServer(data.config);
      setSyncHasSecret(Boolean(data.has_secret));
      setFeedback({
        variant: "success",
        message:
          typeof overrideEnabled === "boolean"
            ? `Penarikan otomatis SKDCORE ${data.config.enabled ? "DIAKTIFKAN" : "DIMATIKAN"} & tersimpan di server Cloudflare (${getTimeZoneShortLabel(data.config.timezone)}).`
            : `Pengaturan sinkronisasi SKDCORE disimpan (${data.config.enabled ? "Aktif" : "Mati"} · ${getTimeZoneShortLabel(data.config.timezone)}).`,
      });
    } catch (error) {
      if (typeof overrideEnabled === "boolean") {
        setSyncEnabled(!overrideEnabled);
      }
      setFeedback({
        variant: "destructive",
        message:
          error instanceof Error ? error.message : "Gagal menyimpan pengaturan sync.",
      });
    } finally {
      setSyncSaving(false);
    }
  }

  async function handleRunSkdcoreSyncNow(count = 1) {
    if (!secret.trim()) {
      setFeedback({
        variant: "warning",
        message: "Masukkan Kata Sandi Admin terlebih dahulu.",
      });
      return;
    }
    setSyncRunning(true);
    try {
      const res = await fetch("/api/sync/skdcore/run", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ count }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        published?: Array<{ id: number; slug: string; category: string | null }>;
        empty?: boolean;
        config?: SkdcoreSyncConfigState;
        error?: string;
      };
      if (data.config) {
        setSyncMeta({
          last_sync_at: data.config.last_sync_at ?? null,
          last_sync_status: data.config.last_sync_status ?? "idle",
          last_sync_error: data.config.last_sync_error ?? null,
          last_synced_count: data.config.last_synced_count ?? 0,
        });
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menarik soal dari SKDCORE.");
      }
      if (data.empty || !data.published?.length) {
        setFeedback({
          variant: "warning",
          message:
            "Tidak ada soal baru yang memenuhi syarat di SKDCORE (semua soal aktif sudah pernah dikirim atau belum ada pembahasan).",
        });
      } else {
        const summary = data.published
          .map((q) => `#${q.id} (${q.category || "SKD"})`)
          .join(", ");
        setFeedback({
          variant: "success",
          message: `Berhasil menarik & memposting ${data.published.length} soal (${summary}) dari SKDCORE ke Discord!`,
        });
        await loadQuestions();
      }
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message:
          error instanceof Error ? error.message : "Gagal menarik soal dari SKDCORE.",
      });
    } finally {
      setSyncRunning(false);
    }
  }

  function applyCategoryPreset(preset: string) {
    setForm((prev) => ({
      ...prev,
      categoryPreset: preset,
      questionType:
        preset === "TKP"
          ? "tkp"
          : prev.categoryPreset === "TKP"
            ? "standard"
            : prev.questionType,
    }));
  }

  function resetComposer() {
    setForm(INITIAL_FORM);
    setEditingId(null);
  }

  async function handleSubmitQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!secret.trim()) {
      setFeedback({
        variant: "warning",
        message: "Masukkan Kata Sandi Admin terlebih dahulu.",
      });
      return;
    }

    const [optA, optB, optC, optD, optE] = form.options.map((item) =>
      item.trim(),
    );
    if (
      !form.question.trim() ||
      !optA ||
      !optB ||
      !optC ||
      !optD ||
      !form.explanation.trim()
    ) {
      setFeedback({
        variant: "destructive",
        message: "Pertanyaan, opsi A-D, dan pembahasan wajib diisi.",
      });
      return;
    }

    if (
      form.questionType === "standard" &&
      form.correctOption === "E" &&
      !optE
    ) {
      setFeedback({
        variant: "destructive",
        message: "Kunci jawaban adalah E, tetapi teks opsi E masih kosong.",
      });
      return;
    }

    if (form.notifyMode === "role" && !form.notifyRoleId.trim()) {
      setFeedback({
        variant: "destructive",
        message: "Masukkan Role ID Discord untuk mode notifikasi Role.",
      });
      return;
    }

    const durationRaw = form.durationHours.trim();
    let parsedDuration: number | null = null;
    if (durationRaw) {
      const n = Number(durationRaw);
      if (!Number.isFinite(n) || n <= 0 || n > 720) {
        setFeedback({
          variant: "destructive",
          message: "Durasi penutupan otomatis harus antara 1 sampai 720 jam.",
        });
        return;
      }
      parsedDuration = n;
    }

    let scheduledIsoUtc: string | null = null;
    if (form.scheduleEnabled) {
      scheduledIsoUtc = localDateTimeToIsoUtc(form.scheduleWib, activeTimeZone);
      if (!scheduledIsoUtc) {
        setFeedback({
          variant: "destructive",
          message: `Pilih tanggal dan jam jadwal posting (${tzLabel}) yang valid.`,
        });
        return;
      }
    }

    const payload: Record<string, unknown> = {
      category: buildCategoryValue(form.categoryPreset, form.categoryDetail),
      question_type: form.questionType,
      question: form.question.trim(),
      question_image_url: form.questionImageUrl.trim() || null,
      option_a: optA,
      option_b: optB,
      option_c: optC,
      option_d: optD,
      option_e: optE || null,
      correct_option: form.correctOption,
      explanation: form.explanation.trim(),
      explanation_image_url: form.explanationImageUrl.trim() || null,
      mention: form.notifyMode,
      mention_role_id:
        form.notifyMode === "role" ? form.notifyRoleId.trim() : null,
      duration_hours: parsedDuration,
      scheduled_at: scheduledIsoUtc,
    };

    if (form.questionType === "tkp") {
      payload.scores = {
        A: form.scores[0],
        B: form.scores[1],
        C: form.scores[2],
        D: form.scores[3],
        E: optE ? form.scores[4] : 0,
      };
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const isEdit = editingId !== null;
      const endpoint = isEdit
        ? `/api/questions/${editingId}`
        : "/api/questions";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        count?: number;
        questions?: Array<{
          id: number;
          slug: string;
          status?: "published" | "scheduled";
          publish_at?: string | null;
        }>;
        question?: QuestionItem;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Gagal menyimpan soal (${res.status})`);
      }

      if (isEdit) {
        setFeedback({
          variant: "success",
          message: `Soal #${editingId} berhasil diperbarui.`,
        });
      } else {
        const first = data.questions?.[0];
        if (first?.status === "scheduled" && first.publish_at) {
          setFeedback({
            variant: "success",
            message: `Soal #${first.id} masuk antrean jadwal (${formatUtcInTimeZone(first.publish_at, activeTimeZone)}).`,
          });
        } else {
          setFeedback({
            variant: "success",
            message: first?.slug
              ? `Soal berhasil dikirim ke Discord (slug: /q/${first.slug}).`
              : "Soal berhasil dikirim ke Discord.",
          });
        }
      }

      resetComposer();
      await loadQuestions();
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengirim soal.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBatchImport() {
    if (!secret.trim()) {
      setFeedback({
        variant: "warning",
        message: "Masukkan Kata Sandi Admin terlebih dahulu.",
      });
      return;
    }

    let items: Record<string, unknown>[];
    try {
      if (batchFormat === "csv") {
        items = parseCsvToQuestions(batchCsvText);
      } else {
        if (!batchJsonText.trim()) {
          throw new Error("Tempel JSON soal atau klik Muat Contoh terlebih dahulu.");
        }
        const raw = JSON.parse(batchJsonText) as unknown;
        if (Array.isArray(raw)) {
          items = raw as Record<string, unknown>[];
        } else if (
          raw &&
          typeof raw === "object" &&
          Array.isArray((raw as Record<string, unknown>).questions)
        ) {
          items = (raw as { questions: Record<string, unknown>[] }).questions;
        } else if (raw && typeof raw === "object") {
          items = [raw as Record<string, unknown>];
        } else {
          throw new Error("JSON harus berupa object atau array soal.");
        }
      }
    } catch (err) {
      setFeedback({
        variant: "destructive",
        message: err instanceof Error ? err.message : "Format data batch tidak valid.",
      });
      return;
    }

    if (batchScheduleMode === "daily") {
      const durNum = Number.parseInt(batchDurationHours, 10);
      const plan = buildStaggeredBatchPlan(items, {
        strategy: batchScheduleStrategy,
        perDayCount: batchPerDayCount,
        tiuPerDay: batchTiuCount,
        twkPerDay: batchTwkCount,
        tkpPerDay: batchTkpCount,
        timesRaw: batchTimesRaw,
        startDateYmd: batchStartDate,
        timeZone: activeTimeZone,
        defaultMention: batchMention,
        defaultDurationHours: Number.isFinite(durNum) && durNum > 0 ? durNum : null,
        randomizeFallback: true,
      });
      items = plan.items;
    }

    setBatchSubmitting(true);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(items),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        count?: number;
        questions?: Array<{ status?: "published" | "scheduled" }>;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Gagal import batch (${res.status})`);
      }
      const scheduledCount = (data.questions ?? []).filter(
        (q) => q.status === "scheduled",
      ).length;
      const publishedCount = (data.count ?? items.length) - scheduledCount;
      const parts: string[] = [];
      if (publishedCount > 0) parts.push(`${publishedCount} diposting langsung`);
      if (scheduledCount > 0) parts.push(`${scheduledCount} masuk antrean jadwal`);

      setFeedback({
        variant: "success",
        message: `Import berhasil: ${parts.join(", ") || `${data.count ?? 1} soal diproses`}.`,
      });
      if (batchFormat === "csv") setBatchCsvText("");
      else setBatchJsonText("");
      await loadQuestions();
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message: error instanceof Error ? error.message : "Gagal import batch.",
      });
    } finally {
      setBatchSubmitting(false);
    }
  }

  function handleDownloadTemplate(kind: "json" | "csv") {
    const content = kind === "csv" ? `\uFEFF${SAMPLE_CSV_TEMPLATE}` : SAMPLE_JSON_TEMPLATE;
    const mime = kind === "csv" ? "text/csv;charset=utf-8;" : "application/json;charset=utf-8;";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = kind === "csv" ? "template-soal-skd.csv" : "template-soal-skd.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyTemplate(kind: "json" | "csv") {
    const content = kind === "csv" ? SAMPLE_CSV_TEMPLATE : SAMPLE_JSON_TEMPLATE;
    try {
      await navigator.clipboard.writeText(content);
      setFeedback({
        variant: "info",
        message: `Template ${kind.toUpperCase()} disalin ke clipboard.`,
      });
    } catch {
      setFeedback({
        variant: "warning",
        message: "Clipboard tidak diizinkan browser. Gunakan tombol Muat Contoh atau Unduh.",
      });
    }
  }

  function startEditQuestion(q: QuestionItem) {
    const isQueued = !q.published_at && Boolean(q.publish_at);
    const { preset, detail } = splitCategoryValue(q.category ?? "");
    setForm({
      categoryPreset: preset,
      categoryDetail: detail,
      questionType: q.question_type === "tkp" ? "tkp" : "standard",
      question: q.question,
      questionImageUrl: q.question_image_url ?? "",
      options: [
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.option_e ?? "",
      ],
      correctOption: q.correct_option || "A",
      scores: [
        q.score_a || 5,
        q.score_b || 4,
        q.score_c || 3,
        q.score_d || 2,
        q.score_e || 1,
      ],
      explanation: q.explanation,
      explanationImageUrl: q.explanation_image_url ?? "",
      notifyMode: q.mention_target ?? "none",
      notifyRoleId: q.mention_role_id ?? "",
      durationHours: q.duration_hours ? String(q.duration_hours) : "",
      scheduleEnabled: isQueued,
      scheduleWib: isQueued
        ? utcStringToLocalInput(q.publish_at, activeTimeZone)
        : `${getDefaultTomorrowLocalDate(activeTimeZone)}T07:00`,
    });
    setEditingId(q.id);
    setActiveTab("compose");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handlePublishNow(q: QuestionItem) {
    setPublishingId(q.id);
    try {
      const res = await fetch(`/api/questions/${q.id}/publish`, {
        method: "POST",
        headers: authHeaders(),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal memposting soal terjadwal.");
      }
      setFeedback({
        variant: "success",
        message: `Soal #${q.id} berhasil diposting ke Discord sekarang.`,
      });
      await loadQuestions();
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message: error instanceof Error ? error.message : "Gagal memposting soal terjadwal.",
      });
    } finally {
      setPublishingId(null);
    }
  }

  async function handleToggleLock(q: QuestionItem) {
    try {
      const nextClosed = q.is_closed !== 1;
      const res = await fetch(`/api/questions/${q.id}/lock`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ is_closed: nextClosed }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal mengubah status soal.");
      }
      setFeedback({
        variant: "success",
        message: `Soal #${q.id} berhasil ${nextClosed ? "ditutup" : "dibuka kembali"}.`,
      });
      await loadQuestions();
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengubah status soal.",
      });
    }
  }

  async function handleOpenVotes(q: QuestionItem) {
    setVotesDialogQuestion(q);
    setVotesDialogOpen(true);
    setLoadingVotes(true);
    setVotesList([]);
    try {
      const res = await fetch(`/api/questions/${q.id}/votes`, {
        headers: authHeaders(),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        votes?: VoteItem[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal mengambil daftar peserta.");
      }
      setVotesList(data.votes ?? []);
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message:
          error instanceof Error ? error.message : "Gagal memuat peserta.",
      });
    } finally {
      setLoadingVotes(false);
    }
  }

  async function confirmDeleteSingle() {
    if (!deleteTarget) return;
    setDeletingSingle(true);
    try {
      const res = await fetch(`/api/questions/${deleteTarget.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menghapus soal.");
      }
      setFeedback({
        variant: "success",
        message: `Soal #${deleteTarget.id} dan pesan Discord terkait telah dihapus.`,
      });
      setDeleteTarget(null);
      await loadQuestions();
      await loadLeaderboard(leaderboardPeriod);
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message:
          error instanceof Error ? error.message : "Gagal menghapus soal.",
      });
    } finally {
      setDeletingSingle(false);
    }
  }

  async function confirmResetAll() {
    setResettingAll(true);
    try {
      const res = await fetch("/api/questions", {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        deleted_questions?: number;
        deleted_discord_messages?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal mereset semua soal.");
      }
      setFeedback({
        variant: "success",
        message: `Reset selesai: ${data.deleted_questions ?? 0} soal, semua vote/leaderboard, dan ${data.deleted_discord_messages ?? 0} pesan Discord dihapus.`,
      });
      setResetAllOpen(false);
      await loadQuestions();
      await loadLeaderboard(leaderboardPeriod);
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message:
          error instanceof Error ? error.message : "Gagal mereset semua soal.",
      });
    } finally {
      setResettingAll(false);
    }
  }

  async function handleRegisterCommands() {
    if (!secret.trim()) {
      setFeedback({
        variant: "warning",
        message: "Masukkan Kata Sandi Admin terlebih dahulu.",
      });
      return;
    }
    setRegisteringCommands(true);
    setCommandResult(null);
    try {
      const res = await fetch("/api/discord/register-commands", {
        method: "POST",
        headers: authHeaders(),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        application_id?: string;
        commands?: Array<{ name: string }>;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal mendaftarkan slash commands.");
      }
      const names = (data.commands ?? []).map((c) => `/${c.name}`).join(", ");
      setCommandResult(
        `Berhasil terdaftar pada App ID ${data.application_id}: ${names}`,
      );
      setFeedback({
        variant: "success",
        message: "Slash commands Discord berhasil didaftarkan.",
      });
    } catch (error) {
      setFeedback({
        variant: "destructive",
        message:
          error instanceof Error
            ? error.message
            : "Gagal mendaftarkan slash commands.",
      });
    } finally {
      setRegisteringCommands(false);
    }
  }

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>(CATEGORY_PRESETS);
    for (const q of questions) {
      if (q.category?.trim()) set.add(q.category.trim());
    }
    return Array.from(set);
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = questions.filter((q) => {
      const catText = (q.category?.trim() || "Umum").toLowerCase();
      if (filterCategory !== "all") {
        const target = filterCategory.toLowerCase();
        if (target === "umum") {
          if (catText !== "umum" && q.category?.trim()) return false;
        } else if (!catText.includes(target)) {
          return false;
        }
      }

      const isQueued = !q.published_at && Boolean(q.publish_at);
      if (filterStatus === "scheduled" && !isQueued) return false;
      if (filterStatus === "open" && (isQueued || q.is_closed === 1)) return false;
      if (filterStatus === "closed" && (isQueued || q.is_closed !== 1)) return false;

      if (query) {
        const hay =
          `${q.id} ${q.category ?? ""} ${q.question} ${q.slug}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const getWrongRate = (item: QuestionItem): number => {
      const total = item.total_votes ?? 0;
      if (total <= 0) return -1;
      if (item.question_type === "tkp") {
        const avg = (item.total_points ?? 0) / total;
        return 1 - avg / 5;
      }
      return 1 - (item.correct_votes ?? 0) / total;
    };

    const sorted = [...list];
    if (sortBy === "hardest") {
      sorted.sort((a, b) => {
        const diff = getWrongRate(b) - getWrongRate(a);
        if (diff !== 0) return diff;
        return (b.total_votes ?? 0) - (a.total_votes ?? 0);
      });
    } else if (sortBy === "popular") {
      sorted.sort((a, b) => (b.total_votes ?? 0) - (a.total_votes ?? 0));
    } else if (sortBy === "schedule") {
      sorted.sort((a, b) => {
        const qa = !a.published_at && a.publish_at ? a.publish_at : "9999";
        const qb = !b.published_at && b.publish_at ? b.publish_at : "9999";
        return qa.localeCompare(qb) || b.id - a.id;
      });
    } else {
      sorted.sort((a, b) => b.id - a.id);
    }
    return sorted;
  }, [questions, filterCategory, filterStatus, searchQuery, sortBy]);

  const batchPreview = useMemo(() => {
    const rawText = batchFormat === "csv" ? batchCsvText : batchJsonText;
    if (!rawText.trim()) return null;

    try {
      let parsedItems: Record<string, unknown>[];
      if (batchFormat === "csv") {
        parsedItems = parseCsvToQuestions(rawText);
      } else {
        const raw = JSON.parse(rawText) as unknown;
        if (Array.isArray(raw)) {
          parsedItems = raw as Record<string, unknown>[];
        } else if (
          raw &&
          typeof raw === "object" &&
          Array.isArray((raw as Record<string, unknown>).questions)
        ) {
          parsedItems = (raw as { questions: Record<string, unknown>[] }).questions;
        } else if (raw && typeof raw === "object") {
          parsedItems = [raw as Record<string, unknown>];
        } else {
          return { error: "JSON harus berupa object atau array soal." };
        }
      }

      const durNum = Number.parseInt(batchDurationHours, 10);
      const plan = buildStaggeredBatchPlan(parsedItems, {
        strategy: batchScheduleStrategy,
        perDayCount: batchPerDayCount,
        tiuPerDay: batchTiuCount,
        twkPerDay: batchTwkCount,
        tkpPerDay: batchTkpCount,
        timesRaw: batchTimesRaw,
        startDateYmd: batchStartDate,
        timeZone: activeTimeZone,
        defaultMention: batchMention,
        defaultDurationHours: Number.isFinite(durNum) && durNum > 0 ? durNum : null,
        randomizeFallback: false,
      });

      return { summary: plan.summary };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : "Format data belum valid.",
      };
    }
  }, [
    batchFormat,
    batchCsvText,
    batchJsonText,
    batchScheduleStrategy,
    batchPerDayCount,
    batchTiuCount,
    batchTwkCount,
    batchTkpCount,
    batchTimesRaw,
    batchStartDate,
    activeTimeZone,
    batchMention,
    batchDurationHours,
  ]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/skdcoreicon.svg"
                alt="SKDCORE"
                className="h-11 w-11 rounded-lg shrink-0 object-contain"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-base font-bold tracking-tight">
                    SKDCORE Quiz Admin
                  </h1>
                  <Badge variant={isConnected ? "success" : "secondary"}>
                    {isConnected ? "Terhubung" : "Belum Terhubung"}
                  </Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  Buat soal latihan dan kelola klasemen Discord
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={onToggleTheme}
              aria-label={
                isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"
              }
            >
              {isDark ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleConnect();
              }}
              className="flex flex-1 sm:flex-none flex-wrap items-center gap-2"
            >
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="admin-secret-input"
                  name="admin_secret"
                  autoComplete="current-password"
                  type={showSecret ? "text" : "password"}
                  value={secret}
                  onChange={(e) => handleSecretChange(e.target.value)}
                  placeholder="Kata sandi admin..."
                  aria-label="Kata sandi admin"
                  className="pl-9 pr-10 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((prev) => !prev)}
                  aria-label={
                    showSecret ? "Sembunyikan secret" : "Tampilkan secret"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-1"
                >
                  {showSecret ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>

              <Button
                type="submit"
                variant="secondary"
                disabled={loadingQuestions}
              >
                {loadingQuestions ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}
                Hubungkan
              </Button>
            </form>

            <div className="w-full sm:w-44">
              <Select value={timezonePref} onValueChange={handleTimezoneChange}>
                <SelectTrigger aria-label="Pilih zona waktu" className="h-9 text-xs">
                  <Globe className="size-3.5 text-primary shrink-0" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    Lokasi ({getTimeZoneShortLabel(browserTimeZone)})
                  </SelectItem>
                  {TIMEZONE_PRESETS.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={onToggleTheme}
              aria-label={
                isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"
              }
              title={isDark ? "Mode Terang" : "Mode Gelap"}
            >
              {isDark ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 space-y-5">
        {feedback && (
          <Alert
            variant={feedback.variant}
            className="justify-between items-center"
          >
            <span className="text-sm font-medium">{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Tutup pesan"
              className="shrink-0 rounded-md p-1 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </Alert>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="compose">
              <Plus className="size-4" />
              {editingId ? `Edit Soal #${editingId}` : "Buat Soal"}
            </TabsTrigger>
            <TabsTrigger value="import">
              <FileSpreadsheet className="size-4" />
              Import & Jadwal
            </TabsTrigger>
            <TabsTrigger value="questions">
              <ListChecks className="size-4" />
              Daftar Soal
              {questions.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {questions.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="leaderboard">
              <Trophy className="size-4" />
              Klasemen & Bot
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: COMPOSE */}
          <TabsContent value="compose">
            <div className="space-y-5">
              <form onSubmit={handleSubmitQuestion} className="space-y-5">
                {editingId !== null && (
                  <Alert
                    variant="info"
                    className="justify-between items-center"
                  >
                    <div>
                      <p className="font-semibold text-sm">
                        Mengubah Soal #{editingId}
                      </p>
                      <p className="text-xs opacity-90">
                        Perubahan akan langsung memperbarui pesan di Discord.
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={resetComposer}
                    >
                      Batal Edit
                    </Button>
                  </Alert>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle>Kategori & Sistem Nilai</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <label
                          htmlFor="field-category"
                          className="text-xs font-medium text-muted-foreground"
                        >
                          Kategori Materi
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {CATEGORY_PRESETS.map((preset) => (
                            <Button
                              key={preset}
                              type="button"
                              size="sm"
                              variant={
                                form.categoryPreset === preset ? "default" : "outline"
                              }
                              onClick={() => applyCategoryPreset(preset)}
                            >
                              {preset}
                            </Button>
                          ))}
                        </div>
                        <Input
                          id="field-category"
                          name="category"
                          value={form.categoryDetail}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, categoryDetail: e.target.value }))
                          }
                          placeholder="Sub-materi opsional, misal: Deret Angka"
                          aria-label="Sub-materi kategori opsional"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Tipe Penilaian
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                questionType: "standard",
                              }))
                            }
                            className={cn(
                              "flex flex-col items-start rounded-xl border p-3 text-left transition-colors cursor-pointer min-h-[44px]",
                              form.questionType === "standard"
                                ? "border-primary bg-primary/8 text-foreground"
                                : "border-border bg-card text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <span className="text-xs font-semibold text-foreground">
                              Standar (TIU/TWK)
                            </span>
                            <span className="text-[11px] opacity-80">
                              Benar +5 · Salah 0
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({ ...p, questionType: "tkp" }))
                            }
                            className={cn(
                              "flex flex-col items-start rounded-xl border p-3 text-left transition-colors cursor-pointer min-h-[44px]",
                              form.questionType === "tkp"
                                ? "border-primary bg-primary/8 text-foreground"
                                : "border-border bg-card text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <span className="text-xs font-semibold text-foreground">
                              TKP (Skala 1-5)
                            </span>
                            <span className="text-[11px] opacity-80">
                              Setiap opsi bernilai 1-5
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle>Isi Soal & Pembahasan</CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <label
                        htmlFor="field-question"
                        className="text-xs font-semibold"
                      >
                        Pertanyaan <span className="text-destructive">*</span>
                      </label>
                      <WordEditor
                        id="field-question"
                        ariaLabel="Pertanyaan"
                        minHeightClass="min-h-[160px]"
                        value={form.question}
                        onChange={(nextVal) =>
                          setForm((p) => ({ ...p, question: nextVal }))
                        }
                        placeholder="Ketik pertanyaan di sini..."
                      />
                    </div>

                    <DropzoneField
                      label="Gambar Soal (Opsional)"
                      value={form.questionImageUrl}
                      onChange={(url) =>
                        setForm((p) => ({ ...p, questionImageUrl: url }))
                      }
                      secret={secret}
                      onError={(message) =>
                        setFeedback({ variant: "destructive", message })
                      }
                    />

                    {/* Options A-E */}
                    <div className="space-y-3 border-t border-border pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-semibold">
                          Pilihan Jawaban
                        </label>
                        {form.questionType === "tkp" && (
                          <span className="text-[11px] text-muted-foreground">
                            Skor 1-5 otomatis bertukar jika ada nilai sama
                          </span>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        {OPTION_LETTERS.map((letter, idx) => {
                          const isCorrect =
                            form.questionType === "standard" &&
                            form.correctOption === letter;
                          const isOptionalE = letter === "E";

                          return (
                            <div
                              key={letter}
                              className={cn(
                                "flex flex-col sm:flex-row sm:items-start gap-2.5 rounded-xl border p-2.5 transition-colors",
                                isCorrect
                                  ? "border-emerald-500/50 bg-emerald-500/6"
                                  : "border-border bg-muted/20",
                              )}
                            >
                              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                <span
                                  className={cn(
                                    "mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold",
                                    isCorrect
                                      ? "bg-emerald-700 text-white"
                                      : "bg-card border border-border text-foreground",
                                  )}
                                >
                                  {letter}
                                </span>
                                <Textarea
                                  id={`field-option-${letter.toLowerCase()}`}
                                  name={`option_${letter.toLowerCase()}`}
                                  autoGrow
                                  rows={1}
                                  value={form.options[idx]}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setForm((prev) => {
                                      const next = [
                                        ...prev.options,
                                      ] as QuizFormState["options"];
                                      next[idx] = val;
                                      return { ...prev, options: next };
                                    });
                                  }}
                                  placeholder={
                                    isOptionalE
                                      ? `Pilihan ${letter} (opsional)`
                                      : `Pilihan ${letter}`
                                  }
                                  aria-label={`Pilihan ${letter}`}
                                  className="min-h-[44px] py-2"
                                />
                              </div>

                              <div className="flex items-center justify-end shrink-0 sm:pt-0.5">
                                {form.questionType === "tkp" ? (
                                  <div className="w-full sm:w-28">
                                    <Select
                                      value={String(form.scores[idx])}
                                      onValueChange={(val) => {
                                        const score = Number(val);
                                        setForm((prev) => ({
                                          ...prev,
                                          scores: updateTkpScoresWithSwap(
                                            prev.scores,
                                            idx,
                                            score,
                                          ),
                                        }));
                                      }}
                                    >
                                      <SelectTrigger
                                        aria-label={`Skor opsi ${letter}`}
                                      >
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {[5, 4, 3, 2, 1].map((pts) => (
                                          <SelectItem
                                            key={pts}
                                            value={String(pts)}
                                          >
                                            Skor {pts}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={isCorrect ? "default" : "outline"}
                                    className={cn(
                                      "w-full sm:w-auto",
                                      isCorrect &&
                                        "bg-emerald-700 hover:bg-emerald-800 text-white",
                                    )}
                                    onClick={() =>
                                      setForm((prev) => ({
                                        ...prev,
                                        correctOption: letter,
                                      }))
                                    }
                                  >
                                    <Check className="size-3.5" />
                                    {isCorrect ? "Kunci Benar" : "Pilih Kunci"}
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-border pt-4">
                      <label
                        htmlFor="field-explanation"
                        className="text-xs font-semibold"
                      >
                        Pembahasan Lengkap{" "}
                        <span className="text-destructive">*</span>
                      </label>
                      <WordEditor
                        id="field-explanation"
                        ariaLabel="Pembahasan Lengkap"
                        minHeightClass="min-h-[190px]"
                        value={form.explanation}
                        onChange={(nextVal) =>
                          setForm((p) => ({ ...p, explanation: nextVal }))
                        }
                        placeholder="Jelaskan cara penyelesaian di sini..."
                      />
                    </div>

                    <DropzoneField
                      label="Gambar Pembahasan (Opsional)"
                      value={form.explanationImageUrl}
                      onChange={(url) =>
                        setForm((p) => ({ ...p, explanationImageUrl: url }))
                      }
                      secret={secret}
                      onError={(message) =>
                        setFeedback({ variant: "destructive", message })
                      }
                    />
                  </CardContent>
                </Card>

                {/* Delivery & Automation Card */}
                <Card>
                  <CardHeader>
                    <CardTitle>Pengiriman & Waktu Tutup</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <Bell className="size-3.5" />
                          Notifikasi Discord
                        </label>
                        <Select
                          value={form.notifyMode}
                          onValueChange={(val) =>
                            setForm((p) => ({
                              ...p,
                              notifyMode: val as MentionTarget,
                            }))
                          }
                        >
                          <SelectTrigger aria-label="Pilih notifikasi mention">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Tanpa Notifikasi</SelectItem>
                            <SelectItem value="everyone">
                              @everyone (Semua Member)
                            </SelectItem>
                            <SelectItem value="here">
                              @here (Yang Online)
                            </SelectItem>
                            <SelectItem value="role">
                              Tag Role Tertentu
                            </SelectItem>
                          </SelectContent>
                        </Select>

                        {form.notifyMode === "role" && (
                          <Input
                            value={form.notifyRoleId}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                notifyRoleId: e.target.value,
                              }))
                            }
                            placeholder="ID Role Discord..."
                            aria-label="Discord Role ID"
                            className="font-mono text-xs"
                          />
                        )}
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor="field-duration"
                          className="text-xs font-medium text-muted-foreground flex items-center gap-1.5"
                        >
                          <Clock className="size-3.5" />
                          Batas Waktu Menjawab
                        </label>
                        <Input
                          id="field-duration"
                          type="number"
                          min={1}
                          max={720}
                          value={form.durationHours}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              durationHours: e.target.value,
                            }))
                          }
                          placeholder="Ketik angka jam (atau pilih di bawah)..."
                        />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={form.durationHours === "" ? "default" : "outline"}
                            onClick={() =>
                              setForm((p) => ({ ...p, durationHours: "" }))
                            }
                          >
                            Aktif Terus
                          </Button>
                          {[12, 24, 48].map((h) => (
                            <Button
                              key={h}
                              type="button"
                              size="sm"
                              variant={
                                form.durationHours === String(h)
                                  ? "default"
                                  : "outline"
                              }
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  durationHours:
                                    p.durationHours === String(h)
                                      ? ""
                                      : String(h),
                                }))
                              }
                            >
                              {h} Jam
                            </Button>
                          ))}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Pilih <strong>Aktif Terus</strong> jika ingin menutup soal secara manual
                          lewat Daftar Soal.
                        </p>
                      </div>
                    </div>

                    {/* Jadwal Posting / Antrean */}
                    <div className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold flex items-center gap-1.5">
                          <CalendarClock className="size-4 text-primary" />
                          Waktu Posting
                        </span>
                        <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({ ...p, scheduleEnabled: false }))
                            }
                            className={cn(
                              "rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors",
                              !form.scheduleEnabled
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            Kirim Sekarang
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({ ...p, scheduleEnabled: true }))
                            }
                            className={cn(
                              "rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors",
                              form.scheduleEnabled
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            Jadwalkan ({tzLabel})
                          </button>
                        </div>
                      </div>

                      {form.scheduleEnabled && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                          <div className="space-y-1.5">
                            <label
                              htmlFor="field-schedule-wib"
                              className="text-xs text-muted-foreground"
                            >
                              Tanggal & Jam Posting ({tzLabel})
                            </label>
                            <Input
                              id="field-schedule-wib"
                              type="datetime-local"
                              value={form.scheduleWib}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  scheduleWib: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  scheduleWib: `${getDefaultTomorrowLocalDate(activeTimeZone)}T07:00`,
                                }))
                              }
                            >
                              Besok 07:00 {tzLabel}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  scheduleWib: `${getDefaultTomorrowLocalDate(activeTimeZone)}T19:00`,
                                }))
                              }
                            >
                              Besok 19:00 {tzLabel}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDiscordPreviewOpen(true)}
                      >
                        <Eye className="size-4" />
                        Lihat Preview Discord
                      </Button>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={resetComposer}
                        >
                          Reset
                        </Button>
                        <Button type="submit" size="lg" disabled={submitting}>
                          {submitting ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : form.scheduleEnabled ? (
                            <CalendarClock className="size-4" />
                          ) : (
                            <Send className="size-4" />
                          )}
                          {editingId !== null
                            ? "Simpan Perubahan"
                            : form.scheduleEnabled
                              ? "Simpan Jadwal"
                              : "Kirim ke Discord"}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </form>
            </div>
          </TabsContent>

          {/* TAB 2: IMPORT & JADWAL HARIAN */}
          <TabsContent value="import">
            <div className="space-y-5">
              {/* SKDCORE Auto-Sync Card */}
              <Card>
                <CardHeader>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Globe className="size-5 text-primary" />
                        Otomatisasi Harian dari Web SKDCORE
                      </CardTitle>
                      <CardDescription>
                        Bot menarik soal & pembahasan secara otomatis setiap hari dari
                        web SKDCORE tanpa input manual, menyesuaikan zona waktu lokasi kamu.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isConnected ? (
                        <Badge variant="outline">Belum Terhubung</Badge>
                      ) : (
                        <Badge variant={syncEnabled ? "success" : "secondary"}>
                          {syncEnabled ? "Aktif Otomatis" : "Nonaktif"}
                        </Badge>
                      )}
                      {isConnected && syncImportedCount > 0 && (
                        <Badge variant="outline">
                          {syncImportedCount} soal tersinkron
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!isConnected && (
                    <Alert variant="info">
                      <span className="text-xs leading-relaxed">
                        Masukkan Kata Sandi Admin di kanan atas lalu klik{" "}
                        <strong>Hubungkan</strong> untuk memuat status terbaru dari server.
                        Pengaturan yang sudah disimpan tetap berjalan 24 jam di Cloudflare
                        meskipun browser ditutup.
                      </span>
                    </Alert>
                  )}
                  {isConnected && !syncHasSecret && (
                    <Alert variant="warning">
                      <span className="text-xs leading-relaxed">
                        Secret <code>SKDCORE_SYNC_SECRET</code> belum terpasang di Cloudflare
                        Worker. Jalankan{" "}
                        <code>npx wrangler secret put SKDCORE_SYNC_SECRET</code> dengan nilai
                        yang sama dengan <code>BOT_SYNC_SECRET</code> di Vercel.
                      </span>
                    </Alert>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 p-3">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">Aktifkan Penarikan Otomatis Harian</p>
                      <p className="text-xs text-muted-foreground">
                        Berjalan otomatis di server Cloudflare meski browser ditutup. Klik Aktif/Mati langsung menyimpan ke server.
                      </p>
                    </div>
                    <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
                      <button
                        type="button"
                        disabled={syncSaving || syncLoading}
                        onClick={() => void saveSkdcoreSync(false)}
                        className={cn(
                          "rounded-md px-3 py-1 text-xs font-medium cursor-pointer disabled:opacity-50",
                          !syncEnabled
                            ? "bg-muted text-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Mati
                      </button>
                      <button
                        type="button"
                        disabled={syncSaving || syncLoading}
                        onClick={() => void saveSkdcoreSync(true)}
                        className={cn(
                          "rounded-md px-3 py-1 text-xs font-medium cursor-pointer disabled:opacity-50",
                          syncEnabled
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Aktif
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1 sm:col-span-2">
                      <label htmlFor="sync-source-url" className="text-muted-foreground">
                        URL Hosting SKDCORE
                      </label>
                      <Input
                        id="sync-source-url"
                        value={syncSourceUrl}
                        onChange={(e) => setSyncSourceUrl(e.target.value)}
                        placeholder="https://www.skdcore.web.id"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Zona Waktu Jadwal</span>
                        <button
                          type="button"
                          onClick={() => setSyncTimezone(activeTimeZone)}
                          className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          Ikuti lokasi sekarang ({tzLabel})
                        </button>
                      </div>
                      <Select value={syncTimezone} onValueChange={setSyncTimezone}>
                        <SelectTrigger aria-label="Zona waktu sync otomatis">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {!TIMEZONE_PRESETS.some((p) => p.value === browserTimeZone) && (
                            <SelectItem value={browserTimeZone}>
                              Lokasi Browser ({browserTimeZone})
                            </SelectItem>
                          )}
                          {TIMEZONE_PRESETS.map((tz) => (
                            <SelectItem key={tz.value} value={tz.value}>
                              {tz.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="sync-times" className="text-muted-foreground">
                          Jam Posting Harian ({getTimeZoneShortLabel(syncTimezone)})
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const first = syncTimesRaw.split(/[,;\s]+/)[0]?.trim();
                              const m = /^(\d{1,2})[:.](\d{2})$/.exec(first || "");
                              const startMin = m
                                ? Math.min(23 * 60 + 30, Number(m[1]) * 60 + Number(m[2]))
                                : 8 * 60;
                              const fmt = (mins: number) =>
                                `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
                              setSyncTimesRaw(
                                `${fmt(startMin)}, ${fmt(startMin + 10)}, ${fmt(startMin + 20)}`,
                              );
                              setSyncStrategy("rotate");
                            }}
                            className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                          >
                            Preset 3 Soal (Jeda 10m)
                          </button>
                        </div>
                      </div>
                      <Input
                        id="sync-times"
                        value={syncTimesRaw}
                        onChange={(e) => setSyncTimesRaw(e.target.value)}
                        placeholder="08:00, 08:10, 08:20"
                        className="font-mono"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        {(() => {
                          const slots = syncTimesRaw
                            .split(/[,;\n]+/)
                            .map((s) => s.trim())
                            .filter((s) => /^\d{1,2}[:.]\d{2}$/.test(s));
                          if (syncStrategy === "rotate" && slots.length === 3) {
                            return `Setiap hari 3 soal: ${slots[0]} (TWK) · ${slots[1]} (TIU) · ${slots[2]} (TKP)`;
                          }
                          return `${Math.max(1, slots.length)} soal/hari (tiap slot dipisahkan koma, misal 08:00, 08:10, 08:20).`;
                        })()}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-muted-foreground block">Urutan Ambil Kategori</span>
                      <Select
                        value={syncStrategy}
                        onValueChange={(v) => setSyncStrategy(v as "rotate" | "any")}
                      >
                        <SelectTrigger aria-label="Pola kategori sync">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="rotate">Bergilir (TWK → TIU → TKP)</SelectItem>
                          <SelectItem value="any">Bebas / Urut dari Paket Aktif</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label htmlFor="sync-duration" className="text-muted-foreground block">
                        Batas Waktu Menjawab / Tutup Otomatis
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant={syncDurationHours.trim() === "" ? "default" : "outline"}
                          onClick={() => setSyncDurationHours("")}
                        >
                          Aktif Terus (Tutup Manual)
                        </Button>
                        {[12, 24, 48].map((h) => (
                          <Button
                            key={h}
                            type="button"
                            size="sm"
                            variant={syncDurationHours.trim() === String(h) ? "default" : "outline"}
                            onClick={() =>
                              setSyncDurationHours((prev) =>
                                prev.trim() === String(h) ? "" : String(h),
                              )
                            }
                          >
                            {h} Jam
                          </Button>
                        ))}
                        <Input
                          id="sync-duration"
                          type="number"
                          min={1}
                          max={720}
                          value={syncDurationHours}
                          onChange={(e) => setSyncDurationHours(e.target.value)}
                          placeholder="Kosong = Aktif terus"
                          className="w-40 h-8 text-xs"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Pilih <strong>Aktif Terus (Tutup Manual)</strong> agar soal tetap terbuka sampai kamu tutup sendiri di Daftar Soal.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-muted-foreground block">Ping Notifikasi Discord</span>
                      <Select
                        value={syncMention}
                        onValueChange={(v) => setSyncMention(v as MentionTarget)}
                      >
                        <SelectTrigger aria-label="Ping notifikasi sync">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Tanpa Mention</SelectItem>
                          <SelectItem value="everyone">@everyone</SelectItem>
                          <SelectItem value="here">@here</SelectItem>
                          <SelectItem value="role">Role Tertentu</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {syncMention === "role" && (
                      <div className="space-y-1">
                        <label htmlFor="sync-role-id" className="text-muted-foreground">
                          Discord Role ID
                        </label>
                        <Input
                          id="sync-role-id"
                          value={syncMentionRoleId}
                          onChange={(e) => setSyncMentionRoleId(e.target.value)}
                          placeholder="123456789012345678"
                        />
                      </div>
                    )}
                  </div>

                  {syncMeta.last_sync_at && (
                    <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground space-y-0.5">
                      <p>
                        Sinkronisasi terakhir:{" "}
                        <strong className="text-foreground">
                          {formatUtcInTimeZone(syncMeta.last_sync_at, activeTimeZone)}
                        </strong>{" "}
                        · Status:{" "}
                        <strong className="text-foreground">{syncMeta.last_sync_status}</strong>
                        {syncMeta.last_synced_count > 0
                          ? ` (${syncMeta.last_synced_count} soal terkirim)`
                          : ""}
                      </p>
                      {syncMeta.last_sync_error && (
                        <p className="text-destructive">{syncMeta.last_sync_error}</p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => void saveSkdcoreSync()}
                      disabled={syncSaving || syncLoading}
                    >
                      {syncSaving ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-4" />
                      )}
                      Simpan Pengaturan Otomatis
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleRunSkdcoreSyncNow(1)}
                      disabled={syncRunning || !syncHasSecret}
                    >
                      {syncRunning ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}
                      Tarik 1 Soal Sekarang
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleRunSkdcoreSyncNow(3)}
                      disabled={syncRunning || !syncHasSecret}
                    >
                      {syncRunning ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}
                      Tarik 3 Soal (TWK+TIU+TKP)
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileSpreadsheet className="size-5 text-primary" />
                    Import Banyak Soal & Jadwal Harian
                  </CardTitle>
                  <CardDescription>
                    Unggah file dari Excel / Google Sheets (.csv) atau JSON, lalu kirim sekaligus
                    atau jadwalkan rilis harian secara otomatis.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                      {/* Format Switcher + Template Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex rounded-lg border border-border bg-muted/60 p-0.5">
                          <button
                            type="button"
                            onClick={() => setBatchFormat("json")}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer",
                              batchFormat === "json"
                                ? "bg-card text-foreground shadow-2xs"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <FileJson className="size-3.5" />
                            JSON
                          </button>
                          <button
                            type="button"
                            onClick={() => setBatchFormat("csv")}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer",
                              batchFormat === "csv"
                                ? "bg-card text-foreground shadow-2xs"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <FileSpreadsheet className="size-3.5" />
                            CSV (Excel / Sheets)
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (batchFormat === "csv") setBatchCsvText(SAMPLE_CSV_TEMPLATE);
                              else setBatchJsonText(SAMPLE_JSON_TEMPLATE);
                            }}
                          >
                            Muat Contoh
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void handleCopyTemplate(batchFormat)}
                            title="Salin template"
                          >
                            <Copy className="size-3.5" />
                            Salin
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownloadTemplate(batchFormat)}
                            title="Download file template"
                          >
                            <Download className="size-3.5" />
                            Unduh .{batchFormat}
                          </Button>
                        </div>
                      </div>

                      {batchFormat === "json" ? (
                        <div className="space-y-1.5">
                          <p className="text-xs text-muted-foreground">
                            Klik <strong>Muat Contoh</strong> atau{" "}
                            <strong>Unduh .json</strong> untuk melihat struktur field lengkap.
                          </p>
                          <Textarea
                            id="batch-json-input"
                            rows={6}
                            value={batchJsonText}
                            onChange={(e) => setBatchJsonText(e.target.value)}
                            placeholder='Klik "Muat Contoh" atau tempel array JSON soal [{"category": "TIU", ...}]'
                            className="font-mono text-xs"
                          />
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-muted-foreground">
                              Ekspor dari Excel/Google Sheets sebagai <code>.csv</code> atau tempel di
                              bawah.
                            </p>
                            <input
                              ref={csvFileInputRef}
                              type="file"
                              accept=".csv,text/csv"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                void f.text().then((txt) => setBatchCsvText(txt));
                                e.target.value = "";
                              }}
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => csvFileInputRef.current?.click()}
                            >
                              <Upload className="size-3.5" />
                              Pilih File .csv
                            </Button>
                          </div>
                          <Textarea
                            id="batch-csv-input"
                            rows={6}
                            value={batchCsvText}
                            onChange={(e) => setBatchCsvText(e.target.value)}
                            placeholder='Klik "Muat Contoh" / "Pilih File .csv", atau tempel CSV di sini...'
                            className="font-mono text-xs"
                          />
                        </div>
                      )}

                      {/* Batch Schedule Options */}
                      <div className="rounded-xl border border-border bg-muted/25 p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold flex items-center gap-1.5">
                            <CalendarClock className="size-3.5 text-primary" />
                            Distribusi Antrean Posting
                          </span>
                          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
                            <button
                              type="button"
                              onClick={() => setBatchScheduleMode("now")}
                              className={cn(
                                "rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer",
                                batchScheduleMode === "now"
                                  ? "bg-primary text-primary-foreground"
                                  : "text-muted-foreground hover:text-foreground",
                              )}
                            >
                              Posting Langsung
                            </button>
                            <button
                              type="button"
                              onClick={() => setBatchScheduleMode("daily")}
                              className={cn(
                                "rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer",
                                batchScheduleMode === "daily"
                                  ? "bg-primary text-primary-foreground"
                                  : "text-muted-foreground hover:text-foreground",
                              )}
                            >
                              Jadwal Harian ({tzLabel})
                            </button>
                          </div>
                        </div>

                        {batchScheduleMode === "daily" && (
                          <div className="space-y-3 text-xs">
                            <p className="rounded-lg border border-border/80 bg-card px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
                              Jadwal otomatis menjeda jam posting (misal 07:00, 12:30, 19:00 {tzLabel})
                              agar aman dari batas spam Discord sekaligus memberi jeda belajar tiap
                              sesi.
                            </p>

                            {/* Mode Switch: Custom Jumlah vs Paket SKD */}
                            <div className="space-y-1">
                              <span className="text-muted-foreground block">
                                Metode Pembagian Soal Harian
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBatchScheduleStrategy("skd_mix");
                                    const sum = Math.max(
                                      1,
                                      batchTiuCount + batchTwkCount + batchTkpCount,
                                    );
                                    setBatchTimesRaw(getDefaultStaggeredTimes(sum).join(", "));
                                  }}
                                  className={cn(
                                    "rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer",
                                    batchScheduleStrategy === "skd_mix"
                                      ? "border-primary bg-primary/8 text-foreground font-semibold"
                                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                                  )}
                                >
                                  Paket SKD (TIU · TWK · TKP)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBatchScheduleStrategy("custom");
                                    setBatchTimesRaw(
                                      getDefaultStaggeredTimes(batchPerDayCount).join(", "),
                                    );
                                  }}
                                  className={cn(
                                    "rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer",
                                    batchScheduleStrategy === "custom"
                                      ? "border-primary bg-primary/8 text-foreground font-semibold"
                                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                                  )}
                                >
                                  Custom Jumlah / Hari
                                </button>
                              </div>
                            </div>

                            {batchScheduleStrategy === "skd_mix" ? (
                              <div className="space-y-1.5">
                                <div className="grid grid-cols-3 gap-2">
                                  <div className="space-y-1">
                                    <label htmlFor="quota-tiu" className="text-muted-foreground">
                                      TIU / hari
                                    </label>
                                    <Input
                                      id="quota-tiu"
                                      type="number"
                                      min={0}
                                      max={10}
                                      value={batchTiuCount}
                                      onChange={(e) => {
                                        const v = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                                        setBatchTiuCount(v);
                                        const total = Math.max(1, v + batchTwkCount + batchTkpCount);
                                        setBatchTimesRaw(getDefaultStaggeredTimes(total).join(", "));
                                      }}
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <label htmlFor="quota-twk" className="text-muted-foreground">
                                      TWK / hari
                                    </label>
                                    <Input
                                      id="quota-twk"
                                      type="number"
                                      min={0}
                                      max={10}
                                      value={batchTwkCount}
                                      onChange={(e) => {
                                        const v = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                                        setBatchTwkCount(v);
                                        const total = Math.max(1, batchTiuCount + v + batchTkpCount);
                                        setBatchTimesRaw(getDefaultStaggeredTimes(total).join(", "));
                                      }}
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <label htmlFor="quota-tkp" className="text-muted-foreground">
                                      TKP / hari
                                    </label>
                                    <Input
                                      id="quota-tkp"
                                      type="number"
                                      min={0}
                                      max={10}
                                      value={batchTkpCount}
                                      onChange={(e) => {
                                        const v = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                                        setBatchTkpCount(v);
                                        const total = Math.max(1, batchTiuCount + batchTwkCount + v);
                                        setBatchTimesRaw(getDefaultStaggeredTimes(total).join(", "));
                                      }}
                                    />
                                  </div>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                  Jika salah satu kategori habis duluan, slot kosong otomatis diisi
                                  acak dari sisa soal lain agar kuota harian tetap penuh.
                                </p>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <label htmlFor="batch-per-day" className="text-muted-foreground">
                                  Jumlah Soal per Hari (Bebas 1-15)
                                </label>
                                <Input
                                  id="batch-per-day"
                                  type="number"
                                  min={1}
                                  max={15}
                                  value={batchPerDayCount}
                                  onChange={(e) => {
                                    const n = Math.max(1, Math.min(15, Number(e.target.value) || 1));
                                    setBatchPerDayCount(n);
                                    setBatchTimesRaw(getDefaultStaggeredTimes(n).join(", "));
                                  }}
                                />
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="space-y-1 sm:col-span-2">
                                <div className="flex items-center justify-between gap-2">
                                  <label htmlFor="batch-times-wib" className="text-muted-foreground">
                                    Jam Rilis Berjeda ({tzLabel})
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const count =
                                        batchScheduleStrategy === "skd_mix"
                                          ? Math.max(1, batchTiuCount + batchTwkCount + batchTkpCount)
                                          : batchPerDayCount;
                                      setBatchTimesRaw(getDefaultStaggeredTimes(count).join(", "));
                                    }}
                                    className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                                  >
                                    Bagi Jam Otomatis
                                  </button>
                                </div>
                                <Input
                                  id="batch-times-wib"
                                  value={batchTimesRaw}
                                  onChange={(e) => setBatchTimesRaw(e.target.value)}
                                  placeholder="07:00, 12:30, 19:00"
                                  className="font-mono text-xs"
                                />
                              </div>

                              <div className="space-y-1 sm:col-span-2">
                                <label htmlFor="batch-start-date" className="text-muted-foreground">
                                  Mulai Tanggal ({tzLabel})
                                </label>
                                <Input
                                  id="batch-start-date"
                                  type="date"
                                  value={batchStartDate}
                                  onChange={(e) => setBatchStartDate(e.target.value)}
                                />
                              </div>

                              <div className="space-y-1">
                                <span className="text-muted-foreground block">Ping Notifikasi</span>
                                <Select
                                  value={batchMention}
                                  onValueChange={(v) => setBatchMention(v as MentionTarget)}
                                >
                                  <SelectTrigger aria-label="Ping notifikasi jadwal">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="none">Tanpa Mention</SelectItem>
                                    <SelectItem value="everyone">@everyone</SelectItem>
                                    <SelectItem value="here">@here</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="space-y-1">
                                <label htmlFor="batch-dur" className="text-muted-foreground">
                                  Tutup Otomatis (Jam)
                                </label>
                                <Input
                                  id="batch-dur"
                                  type="number"
                                  min={1}
                                  max={720}
                                  value={batchDurationHours}
                                  onChange={(e) => setBatchDurationHours(e.target.value)}
                                  placeholder="Kosong = aktif terus (misal: 24)"
                                />
                              </div>
                            </div>

                            {batchPreview && (
                              <div className="rounded-lg border border-border bg-card px-2.5 py-2 text-[11px]">
                                {"error" in batchPreview ? (
                                  <span className="text-destructive font-medium">
                                    {batchPreview.error}
                                  </span>
                                ) : batchPreview.summary.scheduledNewCount > 0 ? (
                                  <div className="space-y-0.5 text-foreground">
                                    <p className="font-semibold">
                                      Simulasi: {batchPreview.summary.scheduledNewCount} soal ke{" "}
                                      {batchPreview.summary.totalDays} hari (maks{" "}
                                      {batchPreview.summary.dailyTarget}/hari)
                                    </p>
                                    <p className="text-muted-foreground">
                                      Jam {tzLabel}: {batchPreview.summary.effectiveTimesWib.join(" · ")}
                                      {batchPreview.summary.firstRunWib
                                        ? ` (${batchPreview.summary.firstRunWib} s/d ${batchPreview.summary.lastRunWib})`
                                        : ""}
                                    </p>
                                    {batchScheduleStrategy === "skd_mix" && (
                                      <p className="text-muted-foreground">
                                        {batchPreview.summary.fullMixDays} hari komposisi penuh
                                        {batchPreview.summary.fallbackSlotsCount > 0
                                          ? ` · ${batchPreview.summary.fallbackSlotsCount} slot diisi acak dari sisa kategori lain`
                                          : ""}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground">
                                    Seluruh item pada data sudah memiliki scheduled_at masing-masing.
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <Button
                        type="button"
                        className="w-full"
                        onClick={handleBatchImport}
                        disabled={batchSubmitting}
                      >
                        {batchSubmitting ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : batchScheduleMode === "daily" ? (
                          <CalendarClock className="size-4" />
                        ) : (
                          <Send className="size-4" />
                        )}
                        {batchScheduleMode === "daily"
                          ? `Masukkan Antrean Jadwal (${batchFormat.toUpperCase()})`
                          : `Kirim Batch ${batchFormat.toUpperCase()} Sekarang`}
                      </Button>
                    </CardContent>
                </Card>
              </div>
          </TabsContent>

          {/* TAB 2: QUESTIONS LIST */}
          <TabsContent value="questions">
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>Daftar Soal Terkirim</CardTitle>
                    <CardDescription>
                      Kelola soal aktif, tutup/buka voting, lihat peserta, atau
                      edit isi soal.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void loadQuestions()}
                      disabled={loadingQuestions}
                    >
                      {loadingQuestions ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <RefreshCw className="size-4" />
                      )}
                      Refresh
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setResetAllOpen(true)}
                      disabled={questions.length === 0}
                    >
                      <Trash2 className="size-4" />
                      Hapus Semua & Reset
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <div className="relative sm:col-span-4">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="questions-search"
                      name="questions_search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari pertanyaan atau nomor soal..."
                      aria-label="Cari soal"
                      className="pl-9"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Select
                      value={filterCategory}
                      onValueChange={setFilterCategory}
                    >
                      <SelectTrigger aria-label="Filter kategori">
                        <SelectValue placeholder="Semua Kategori" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Kategori</SelectItem>
                        {uniqueCategories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Select
                      value={filterStatus}
                      onValueChange={setFilterStatus}
                    >
                      <SelectTrigger aria-label="Filter status">
                        <SelectValue placeholder="Semua Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Status</SelectItem>
                        <SelectItem value="open">Terbuka</SelectItem>
                        <SelectItem value="closed">Ditutup</SelectItem>
                        <SelectItem value="scheduled">Terjadwal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-3">
                    <Select
                      value={sortBy}
                      onValueChange={(v) =>
                        setSortBy(v as "newest" | "hardest" | "popular" | "schedule")
                      }
                    >
                      <SelectTrigger aria-label="Urutkan soal">
                        <SelectValue placeholder="Urutkan" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="newest">Terbaru (#ID)</SelectItem>
                        <SelectItem value="hardest">Kesalahan Tertinggi</SelectItem>
                        <SelectItem value="popular">Partisipasi Terbanyak</SelectItem>
                        <SelectItem value="schedule">Jadwal Terdekat</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {loadingQuestions ? (
                  <div className="space-y-3 py-4">
                    {[1, 2, 3].map((row) => (
                      <div
                        key={row}
                        className="h-24 animate-pulse rounded-xl bg-muted"
                      />
                    ))}
                  </div>
                ) : !isConnected ? (
                  <div className="rounded-xl border border-dashed border-border py-12 text-center space-y-2">
                    <KeyRound className="mx-auto size-8 text-muted-foreground" />
                    <p className="text-sm font-medium">Belum terhubung</p>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                      Masukkan Kata Sandi Admin di kanan atas lalu klik Hubungkan
                      untuk melihat daftar soal.
                    </p>
                  </div>
                ) : filteredQuestions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border py-12 text-center space-y-2">
                    <ListChecks className="mx-auto size-8 text-muted-foreground" />
                    <p className="text-sm font-medium">
                      Belum ada soal ditemukan
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Buat soal baru di tab Buat & Kirim Soal atau ubah filter
                      pencarian.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredQuestions.map((q) => {
                      const total = q.total_votes ?? 0;
                      const correct = q.correct_votes ?? 0;
                      const pct =
                        total > 0 ? Math.round((correct / total) * 100) : 0;
                      const avgScore =
                        total > 0
                          ? Math.round(((q.total_points ?? 0) / total) * 10) /
                            10
                          : 0;
                      const wrongPct = total > 0 ? 100 - pct : 0;
                      const isTkp = q.question_type === "tkp";
                      const isQueued = !q.published_at && Boolean(q.publish_at);
                      const accentHex = getCategoryHexColor(q.category);

                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-border/80 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-muted-foreground">
                                #{q.id}
                              </span>
                              <Badge
                                style={{
                                  backgroundColor: accentHex,
                                  color: "#ffffff",
                                  borderColor: "transparent",
                                }}
                              >
                                {q.category?.trim() || "Umum"}
                              </Badge>
                              <Badge variant="outline">
                                {isTkp
                                  ? "TKP 1-5"
                                  : `Kunci: ${q.correct_option}`}
                              </Badge>
                              {isQueued ? (
                                <Badge variant="warning">
                                  <CalendarClock className="size-3" />
                                  Terjadwal: {formatUtcInTimeZone(q.publish_at, activeTimeZone)}
                                </Badge>
                              ) : (
                                <Badge
                                  variant={
                                    q.is_closed === 1 ? "secondary" : "info"
                                  }
                                >
                                  {q.is_closed === 1 ? (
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
                              )}
                              {!isQueued && q.closes_at && q.is_closed !== 1 && (
                                <span className="text-xs text-muted-foreground">
                                  Tutup: {formatUtcInTimeZone(q.closes_at, activeTimeZone)}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Users className="size-3.5" />
                              <span>
                                {total} peserta ·{" "}
                                {isTkp
                                  ? `Rata-rata ${avgScore}/5`
                                  : `Benar ${pct}% (Salah ${wrongPct}%)`}
                              </span>
                            </div>
                          </div>

                          <p className="text-sm leading-relaxed line-clamp-2 text-foreground">
                            {q.question}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/70">
                            <a
                              href={`/q/${q.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                            >
                              <ExternalLink className="size-3.5" />
                              Buka Halaman Pembahasan
                            </a>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {isQueued && (
                                <Button
                                  size="sm"
                                  variant="default"
                                  disabled={publishingId === q.id}
                                  onClick={() => void handlePublishNow(q)}
                                >
                                  {publishingId === q.id ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                  ) : (
                                    <Send className="size-3.5" />
                                  )}
                                  Posting Sekarang
                                </Button>
                              )}
                              {!isQueued && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void handleOpenVotes(q)}
                                >
                                  <Users className="size-3.5" />
                                  Peserta ({total})
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => startEditQuestion(q)}
                              >
                                <Edit3 className="size-3.5" />
                                Edit
                              </Button>
                              {!isQueued && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void handleToggleLock(q)}
                                >
                                  {q.is_closed === 1 ? (
                                    <>
                                      <LockOpen className="size-3.5" />
                                      Buka
                                    </>
                                  ) : (
                                    <>
                                      <Lock className="size-3.5" />
                                      Tutup
                                    </>
                                  )}
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setDeleteTarget(q)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" />
                                Hapus
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: LEADERBOARD & BOT */}
          <TabsContent value="leaderboard">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              <Card className="lg:col-span-8">
                <CardHeader>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Award className="size-5 text-amber-500" />
                        Peringkat Peserta (Top 10)
                      </CardTitle>
                      <CardDescription>
                        Skor akumulatif berdasarkan poin TIU/TWK (+5) dan TKP
                        (1-5).
                      </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "semua", label: "Semua Waktu" },
                          { id: "bulan", label: "30 Hari" },
                          { id: "minggu", label: "7 Hari" },
                        ] as const
                      ).map((p) => (
                        <Button
                          key={p.id}
                          size="sm"
                          variant={
                            leaderboardPeriod === p.id ? "default" : "outline"
                          }
                          onClick={() => {
                            setLeaderboardPeriod(p.id);
                            void loadLeaderboard(p.id);
                          }}
                        >
                          {p.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {loadingLeaderboard ? (
                    <div className="space-y-2 py-4">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="h-11 animate-pulse rounded-lg bg-muted"
                        />
                      ))}
                    </div>
                  ) : leaderboard.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border py-12 text-center space-y-2">
                      <Trophy className="mx-auto size-8 text-muted-foreground" />
                      <p className="text-sm font-medium">
                        Leaderboard masih kosong
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Peserta akan muncul di sini setelah menjawab soal di
                        Discord.
                      </p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Rank</TableHead>
                          <TableHead>Peserta</TableHead>
                          <TableHead>Total Poin</TableHead>
                          <TableHead>Skor Maks</TableHead>
                          <TableHead>Dijawab</TableHead>
                          <TableHead>Akurasi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {leaderboard.map((row, idx) => {
                          const acc =
                            row.answered_count > 0
                              ? Math.round(
                                  (row.correct_count / row.answered_count) *
                                    100,
                                )
                              : 0;
                          return (
                            <TableRow key={row.user_id}>
                              <TableCell className="font-mono font-bold">
                                #{idx + 1}
                              </TableCell>
                              <TableCell>
                                <div className="font-medium">
                                  {row.username ||
                                    `User ${row.user_id.slice(-4)}`}
                                </div>
                                <div className="font-mono text-[11px] text-muted-foreground">
                                  {row.user_id}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="success">
                                  {row.total_points} poin
                                </Badge>
                              </TableCell>
                              <TableCell>{row.correct_count}</TableCell>
                              <TableCell>{row.answered_count}</TableCell>
                              <TableCell>{acc}%</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="size-5 text-primary" />
                    Slash Commands Discord
                  </CardTitle>
                  <CardDescription>
                    Daftarkan perintah publik agar member server dapat mengecek
                    skor mereka langsung di Discord.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2 text-xs">
                    <p className="font-semibold text-foreground">
                      Perintah yang didaftarkan:
                    </p>
                    <ul className="space-y-1.5 text-muted-foreground">
                      <li>
                        <code className="font-mono text-foreground font-semibold">
                          /leaderboard
                        </code>{" "}
                        · Lihat peringkat skor teratas (semua / 30 hari / 7 hari)
                      </li>
                      <li>
                        <code className="font-mono text-foreground font-semibold">
                          /skor
                        </code>{" "}
                        · Lihat total poin, akurasi, dan rincian skormu per kategori
                      </li>
                    </ul>
                  </div>

                  <Button
                    className="w-full"
                    onClick={handleRegisterCommands}
                    disabled={registeringCommands}
                  >
                    {registeringCommands ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="size-4" />
                    )}
                    Daftarkan Slash Commands ke Discord
                  </Button>

                  {commandResult && (
                    <Alert variant="success">{commandResult}</Alert>
                  )}

                  <div className="flex items-start gap-2 rounded-lg border border-border p-3 text-xs text-muted-foreground">
                    <HelpCircle className="size-4 shrink-0 mt-0.5 text-primary" />
                    <span>
                      Pastikan Bot diundang ke server dengan scope{" "}
                      <code className="font-mono text-foreground">bot</code> dan{" "}
                      <code className="font-mono text-foreground">
                        applications.commands
                      </code>
                      .
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Participants Dialog */}
      <Dialog open={votesDialogOpen} onOpenChange={setVotesDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Peserta Soal #{votesDialogQuestion?.id ?? ""}
            </DialogTitle>
            <DialogDescription>
              Daftar jawaban peserta yang masuk melalui tombol Discord.
            </DialogDescription>
          </DialogHeader>

          {loadingVotes ? (
            <div className="space-y-2 py-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded bg-muted" />
              ))}
            </div>
          ) : votesList.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Belum ada peserta yang menjawab soal ini.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No</TableHead>
                  <TableHead>Peserta</TableHead>
                  <TableHead>Pilihan</TableHead>
                  <TableHead>Poin</TableHead>
                  <TableHead>Waktu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {votesList.map((v, idx) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-xs">
                      {idx + 1}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {v.username || `User ${v.user_id.slice(-4)}`}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {v.user_id}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={v.is_correct === 1 ? "success" : "secondary"}
                      >
                        Opsi {v.selected_option}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono font-semibold">
                      +{v.points}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {v.created_at}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>

      {/* Discord Live Preview Dialog */}
      <Dialog open={discordPreviewOpen} onOpenChange={setDiscordPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Simulasi Tampilan Discord & Halaman Web</DialogTitle>
            <DialogDescription>
              Pratinjau penuh Embed Discord, balasan pembahasan pribadi, dan halaman baca siswa
              sebelum soal dikirim.
            </DialogDescription>
          </DialogHeader>
          <DiscordPreview
            state={{
              ...form,
              category: buildCategoryValue(form.categoryPreset, form.categoryDetail),
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Single Question Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Soal #{deleteTarget?.id}?</DialogTitle>
            <DialogDescription>
              Tindakan ini akan menghapus soal, seluruh jawaban peserta untuk
              soal ini, dan menghapus pesan kuis di channel Discord.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteSingle}
              disabled={deletingSingle}
            >
              {deletingSingle && <Loader2 className="size-4 animate-spin" />}
              Ya, Hapus Soal
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reset All Confirmation Dialog */}
      <Dialog open={resetAllOpen} onOpenChange={setResetAllOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Semua Soal & Reset Leaderboard?</DialogTitle>
            <DialogDescription>
              Seluruh {questions.length} soal, seluruh riwayat poin/vote
              leaderboard, gambar lokal, dan pesan bot di Discord akan dihapus
              permanen.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setResetAllOpen(false)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={confirmResetAll}
              disabled={resettingAll}
            >
              {resettingAll && <Loader2 className="size-4 animate-spin" />}
              Ya, Reset Semua
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
