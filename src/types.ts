export interface Env {
  DB?: D1Database;
  quiz_db?: D1Database;
  DISCORD_PUBLIC_KEY: string;
  DISCORD_BOT_TOKEN: string;
  DISCORD_CHANNEL_ID: string;
  DISCORD_PING_ROLE_ID?: string;
  ADMIN_SECRET: string;
}

export type OptionLetter = "A" | "B" | "C" | "D" | "E";
export type MentionTarget = "none" | "everyone" | "here" | "role";

export interface QuestionInput {
  category?: string | null;
  question: string;
  question_image_url?: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_e?: string | null;
  correct_option: OptionLetter;
  explanation: string;
  explanation_image_url?: string | null;
  mention?: MentionTarget;
  mention_role_id?: string | null;
}

export interface QuestionRow {
  id: number;
  slug: string;
  category: string | null;
  question: string;
  question_image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_e: string | null;
  correct_option: OptionLetter;
  explanation: string;
  explanation_image_url: string | null;
  is_closed: number;
  channel_id: string | null;
  message_id: string | null;
  created_at: string;
}

export interface QuestionWithStats extends QuestionRow {
  total_votes: number;
  correct_votes: number;
}

export interface VoteRow {
  id: number;
  question_id: number;
  user_id: string;
  username: string | null;
  selected_option: OptionLetter;
  is_correct: number;
  created_at: string;
}

export interface StatsSummary {
  total: number;
  correctCount: number;
  correctPct: number;
  wrongPct: number;
}

export interface DiscordInteraction {
  type: number;
  data?: {
    custom_id?: string;
    component_type?: number;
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
