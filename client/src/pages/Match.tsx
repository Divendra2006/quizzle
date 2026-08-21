import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import type { AnswerResult, CompleteMatchResult, Match as MatchType } from "../lib/types";

export function MatchPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const { session } = useAuth();
  const [match, setMatch] = useState<MatchType | null>(null);
  const [current, setCurrent] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [complete, setComplete] = useState<CompleteMatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!matchId) return;
    api
      .get<MatchType>(`/api/matches/${matchId}`)
      .then(setMatch)
      .catch((err) => setError(err.message));
  }, [matchId]);

  async function refresh() {
    if (!matchId) return;
    setError(null);
    try {
      setMatch(await api.get<MatchType>(`/api/matches/${matchId}`));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function answer(index: number) {
    if (!match) return;
    const question = match.questions[current];
    setError(null);
    try {
      const result = await api.post<AnswerResult>(`/api/matches/${match.id}/answers`, {
        question_id: question.id,
        selected_index: index,
      });
      setResults((r) => ({ ...r, [question.id]: result.is_correct }));
      setCurrent((c) => c + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function finishMatch() {
    if (!match) return;
    setError(null);
    try {
      setComplete(await api.post<CompleteMatchResult>(`/api/matches/${match.id}/complete`));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (error && !match) return <p style={{ color: "crimson" }}>{error}</p>;
  if (!match) return <p>Loading...</p>;

  return (
    <div style={{ maxWidth: 480, margin: "2rem auto" }}>
      <h2>
        {match.topic} · {match.difficulty}
      </h2>
      <p>Match ID: {match.id}</p>
      <p>Status: {match.status}</p>

      {match.status === "pending" && (
        <div>
          <p>Waiting for an opponent to join with this match ID.</p>
          <button onClick={refresh}>Refresh</button>
        </div>
      )}

      {match.status === "active" && !complete && (
        <>
          {current < match.questions.length ? (
            <div>
              <p>
                Question {current + 1} / {match.questions.length}
              </p>
              <p>{match.questions[current].prompt}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {match.questions[current].choices.map((choice, i) => (
                  <button key={i} onClick={() => answer(i)}>
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <p>
                You answered {Object.values(results).filter(Boolean).length} / {match.questions.length}{" "}
                correctly.
              </p>
              <button onClick={finishMatch}>Complete match</button>
              <p>(Waits until your opponent has also answered every question.)</p>
            </div>
          )}
        </>
      )}

      {complete && (
        <div>
          <h3>Match complete</h3>
          <p>
            Your rating:{" "}
            {match.player_a === session?.user.id
              ? `${complete.rating_a_before} → ${complete.rating_a_after}`
              : `${complete.rating_b_before} → ${complete.rating_b_after}`}
          </p>
        </div>
      )}

      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </div>
  );
}
