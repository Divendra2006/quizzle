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
}

export interface CompleteMatchResult {
  match_id: string;
  status: string;
  rating_a_before: number;
  rating_a_after: number;
  rating_b_before: number | null;
  rating_b_after: number | null;
}
