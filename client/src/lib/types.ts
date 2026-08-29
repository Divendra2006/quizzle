export interface Profile {
  id: string;
  username: string;
  rating: number;
  matches_played: number;
}

export interface Question {
  id: string;
  prompt: string;
  choices: string[];
}

export interface Match {
  id: string;
  player_a: string;
  player_b: string | null;
  topic: string;
  difficulty: string;
  status: "pending" | "active" | "completed" | "abandoned";
  questions: Question[];
  created_at: string;
  completed_at: string | null;
}

export interface MatchSummary {
  id: string;
  topic: string;
  difficulty: string;
  status: string;
  created_at: string;
  completed_at: string | null;
}

export interface AnswerResult {
  question_id: string;
  is_correct: boolean;
  match_complete: boolean;
}

export interface CompleteMatchResult {
  match_id: string;
  status: string;
  rating_a_before: number;
  rating_a_after: number;
  rating_b_before: number | null;
  rating_b_after: number | null;
}

export interface PlayerProgress {
  user_id: string;
  answered: number;
  correct: number;
  total: number;
}

/** Full recovery payload sent as the ack to `subscribe`, and re-derivable at
 * any point by resubscribing — this is what a reconnecting client uses to
 * resume on the right question. */
export interface MatchState {
  match: Match;
  answered_question_ids: string[];
  progress: PlayerProgress[];
}

export interface SocketAck<T> {
  ok: boolean;
  data?: T;
  error?: { status: number; detail: string };
}
