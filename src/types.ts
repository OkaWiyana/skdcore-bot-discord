export interface Env {
  DB?: D1Database;
  quiz_db?: D1Database;
  ASSETS?: Fetcher;
  DISCORD_PUBLIC_KEY: string;
  DISCORD_BOT_TOKEN: string;
  DISCORD_CHANNEL_ID: string;
  DISCORD_PING_ROLE_ID?: string;
  DISCORD_APPLICATION_ID?: string;
  PUBLIC_URL?: string;
  ADMIN_SECRET: string;
  SKDCORE_URL?: string;
  SKDCORE_SYNC_SECRET?: string;
  SYNC_TIMEZONE?: string;
}

export type SyncStrategy = "rotate" | "any";

export interface SkdcoreSyncConfig {
  enabled: boolean;
  source_url: string;
  timezone: string;
  schedule_times: string[];
  strategy: SyncStrategy;
  duration_hours: number | null;
  mention: MentionTarget;
  mention_role_id: string | null;
  synced_slots: string[];
  last_sync_at: string | null;
  last_sync_status: "idle" | "ok" | "empty" | "error";
  last_sync_error: string | null;
  last_synced_count: number;
}

export type OptionLetter = "A" | "B" | "C" | "D" | "E";
export type QuestionType = "standard" | "tkp";
export type MentionTarget = "none" | "everyone" | "here" | "role";

export interface OptionScores {
  A: number;
  B: number;
  C: number;
  D: number;
  E: number;
}

export interface QuestionInput {
  category?: string | null;
  question_type?: QuestionType;
  question: string;
  question_image_url?: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_e?: string | null;
  scores?: Partial<OptionScores>;
  correct_option?: OptionLetter;
  explanation: string;
  explanation_image_url?: string | null;
  duration_hours?: number | null;
  scheduled_at?: string | null;
  publish_at?: string | null;
  mention?: MentionTarget;
  mention_role_id?: string | null;
}

export interface QuestionRow {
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
  publish_at: string | null;
  published_at: string | null;
  duration_hours: number | null;
  mention_target: MentionTarget;
  mention_role_id: string | null;
  public_origin: string | null;
  channel_id: string | null;
  message_id: string | null;
  created_at: string;
}

export interface QuestionWithStats extends QuestionRow {
  total_votes: number;
  correct_votes: number;
  total_points: number;
}

export interface VoteRow {
  id: number;
  question_id: number;
  user_id: string;
  username: string | null;
  selected_option: OptionLetter;
  is_correct: number;
  points: number;
  created_at: string;
}

export interface StatsSummary {
  total: number;
  correctCount: number;
  correctPct: number;
  wrongPct: number;
  avgScore: number;
}

export interface LeaderboardEntry {
  user_id: string;
  username: string | null;
  total_points: number;
  correct_count: number;
  answered_count: number;
}

export interface CategoryStatEntry {
  category: string;
  answered_count: number;
  correct_count: number;
  total_points: number;
}

export interface DiscordInteraction {
  type: number;
  data?: {
    name?: string;
    custom_id?: string;
    component_type?: number;
    options?: Array<{
      name: string;
      value?: string | number | boolean;
    }>;
  };
  member?: {
    nick?: string;
    user?: {
      id: string;
      username?: string;
      global_name?: string;
    };
  };
  user?: {
    id: string;
    username?: string;
    global_name?: string;
  };
  channel_id?: string;
  message?: {
    id: string;
    channel_id?: string;
  };
}
