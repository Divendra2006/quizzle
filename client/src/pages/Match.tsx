import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { createMatchSocket } from "../lib/socket";
import type {
  AnswerResult,
  CompleteMatchResult,
  Match,
  MatchState,
  PlayerProgress,
  SocketAck,
} from "../lib/types";

export function MatchPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const { session } = useAuth();
  const [socket] = useState(createMatchSocket);

  const [state, setState] = useState<MatchState | null>(null);
  const [progress, setProgress] = useState<PlayerProgress[]>([]);
  const [complete, setComplete] = useState<CompleteMatchResult | null>(null);
  const [opponentOnline, setOpponentOnline] = useState(true);
  const [connecting, setConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!matchId) return;
    let cancelled = false;

    function subscribe() {
      socket.emit("subscribe", { match_id: matchId }, (ack: SocketAck<MatchState>) => {
        if (cancelled) return;
        if (!ack.ok) {
          setError(ack.error?.detail ?? "failed to subscribe to match");
          return;
        }
        setState(ack.data!);
        setProgress(ack.data!.progress);
        setOpponentOnline(true);
        setConnecting(false);
        setError(null);
      });
    }

    socket.on("connect", subscribe); // also re-subscribes on every automatic reconnect
    socket.on("match_started", (match: Match) => setState((s) => (s ? { ...s, match } : s)));
    socket.on("progress", (p: PlayerProgress[]) => setProgress(p));
    socket.on("match_completed", (result: CompleteMatchResult) => setComplete(result));
    socket.on("opponent_disconnected", () => setOpponentOnline(false));
    socket.on("opponent_reconnected", () => setOpponentOnline(true));
    socket.on("connect_error", (err: Error) => setError(err.message));

    socket.connect();

    return () => {
      cancelled = true;
      socket.disconnect();
      socket.off();
    };
  }, [matchId, socket]);

  const match = state?.match;
  const answeredIds = useMemo(
    () => new Set(state?.answered_question_ids ?? []),
    [state?.answered_question_ids],
  );
  const currentQuestion = match?.questions.find((q) => !answeredIds.has(q.id));

  const you = session?.user.id;
  const opponentId = match && you ? (match.player_a === you ? match.player_b : match.player_a) : null;
  const opponentProgress = progress.find((p) => p.user_id === opponentId);

  function answer(index: number) {
    if (!currentQuestion || !matchId) return;
    socket.emit(
      "submit_answer",
      { match_id: matchId, question_id: currentQuestion.id, selected_index: index },
      (ack: SocketAck<AnswerResult>) => {
        if (!ack.ok) {
          setError(ack.error?.detail ?? "failed to submit answer");
          return;
        }
        setState((s) =>
          s
            ? { ...s, answered_question_ids: [...s.answered_question_ids, ack.data!.question_id] }
            : s,
        );
      },
    );
  }

  if (connecting) return <p>Connecting...</p>;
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
        <p>Waiting for an opponent to open this match ID — it'll start automatically.</p>
      )}

      {match.status === "active" && !complete && (
        <>
          {opponentId && (
            <p style={{ color: opponentOnline ? undefined : "crimson" }}>
              Opponent: {opponentOnline ? "online" : "disconnected"}
              {opponentProgress && ` · answered ${opponentProgress.answered}/${opponentProgress.total}`}
            </p>
          )}

          {currentQuestion ? (
            <div>
              <p>
                Question {answeredIds.size + 1} / {match.questions.length}
              </p>
              <p>{currentQuestion.prompt}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {currentQuestion.choices.map((choice, i) => (
                  <button key={i} onClick={() => answer(i)}>
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p>Waiting for your opponent to finish...</p>
          )}
        </>
      )}

      {complete && you && match && (
        <div>
          <h3>Match complete</h3>
          <p>
            Your rating:{" "}
            {match.player_a === you
              ? `${complete.rating_a_before} → ${complete.rating_a_after}`
              : `${complete.rating_b_before} → ${complete.rating_b_after}`}
          </p>
        </div>
      )}

      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </div>
  );
}
