import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { createMatchSocket } from "./socket";
import type {
  AnswerResult,
  CompleteMatchResult,
  Match,
  MatchState,
  PlayerProgress,
  SocketAck,
} from "./types";
import { useSound } from "./useSound";

export interface UseMatchSocketOptions {
  matchId?: string;
  onMatchComplete?: (result: CompleteMatchResult) => void;
  onMatchStarted?: (match: Match) => void;
  onOpponentDisconnected?: () => void;
  onOpponentReconnected?: () => void;
}

export function useMatchSocket({
  matchId,
  onMatchComplete,
  onMatchStarted,
  onOpponentDisconnected,
  onOpponentReconnected,
}: UseMatchSocketOptions) {
  const { session } = useAuth();
  const { playCorrect, playIncorrect, playMatchStart, playVictory } = useSound();

  const [state, setState] = useState<MatchState | null>(null);
  const [progress, setProgress] = useState<PlayerProgress[]>([]);
  const [complete, setComplete] = useState<CompleteMatchResult | null>(null);
  const [opponentOnline, setOpponentOnline] = useState(true);
  const [connecting, setConnecting] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [lastAnswerStatus, setLastAnswerStatus] = useState<"correct" | "incorrect" | null>(null);

  const socketRef = useRef<ReturnType<typeof createMatchSocket> | null>(null);

  // Initialize socket and subscribe
  useEffect(() => {
    if (!matchId) return;

    const socket = createMatchSocket();
    socketRef.current = socket;
    let cancelled = false;

    function subscribe() {
      socket.emit("subscribe", { match_id: matchId }, (ack: SocketAck<MatchState>) => {
        if (cancelled) return;
        if (!ack.ok) {
          setError(ack.error?.detail ?? "Failed to join battle arena");
          setConnecting(false);
          return;
        }
        setState(ack.data!);
        setProgress(ack.data!.progress);
        setOpponentOnline(true);
        setConnecting(false);
        setError(null);
      });
    }

    socket.on("connect", subscribe);

    socket.on("match_started", (match: Match) => {
      setState((s) => (s ? { ...s, match } : s));
      playMatchStart();
      onMatchStarted?.(match);
    });

    socket.on("progress", (p: PlayerProgress[]) => {
      setProgress(p);
    });

    socket.on("match_completed", (result: CompleteMatchResult) => {
      setComplete(result);
      playVictory();
      onMatchComplete?.(result);
    });

    socket.on("opponent_disconnected", () => {
      setOpponentOnline(false);
      onOpponentDisconnected?.();
    });

    socket.on("opponent_reconnected", () => {
      setOpponentOnline(true);
      onOpponentReconnected?.();
    });

    socket.on("connect_error", (err: Error) => {
      setError(err.message);
      setConnecting(false);
    });

    socket.connect();

    return () => {
      cancelled = true;
      socket.disconnect();
      socket.off();
      socketRef.current = null;
    };
  }, [matchId, playMatchStart, playVictory, onMatchComplete, onMatchStarted, onOpponentDisconnected, onOpponentReconnected]);

  const match = state?.match;
  const you = session?.user.id;

  const answeredIds = useMemo(
    () => new Set(state?.answered_question_ids ?? []),
    [state?.answered_question_ids]
  );

  const currentQuestion = useMemo(
    () => match?.questions.find((q) => !answeredIds.has(q.id)),
    [match?.questions, answeredIds]
  );

  const currentQuestionIndex = useMemo(() => {
    if (!match) return 0;
    return answeredIds.size;
  }, [match, answeredIds]);

  const opponentId = useMemo(() => {
    if (!match || !you) return null;
    return match.player_a === you ? match.player_b : match.player_a;
  }, [match, you]);

  const yourProgress = useMemo(() => {
    return progress.find((p) => p.user_id === you);
  }, [progress, you]);

  const opponentProgress = useMemo(() => {
    return progress.find((p) => p.user_id === opponentId);
  }, [progress, opponentId]);

  const isHost = useMemo(() => {
    return match?.player_a === you;
  }, [match, you]);

  const answer = useCallback(
    (index: number) => {
      if (!currentQuestion || !matchId || !socketRef.current || submitting) return;

      setSubmitting(true);
      const questionId = currentQuestion.id;

      socketRef.current.emit(
        "submit_answer",
        { match_id: matchId, question_id: questionId, selected_index: index },
        (ack: SocketAck<AnswerResult>) => {
          setSubmitting(false);
          if (!ack.ok) {
            setError(ack.error?.detail ?? "Failed to submit answer");
            return;
          }

          const result = ack.data!;
          if (result.is_correct) {
            playCorrect();
            setStreak((s) => s + 1);
            setLastAnswerStatus("correct");
          } else {
            playIncorrect();
            setStreak(0);
            setLastAnswerStatus("incorrect");
          }

          // Advance local state
          setState((s) =>
            s
              ? {
                  ...s,
                  answered_question_ids: [...s.answered_question_ids, result.question_id],
                }
              : s
          );

          setTimeout(() => {
            setLastAnswerStatus(null);
          }, 800);
        }
      );
    },
    [currentQuestion, matchId, submitting, playCorrect, playIncorrect]
  );

  return {
    state,
    match,
    you,
    opponentId,
    progress,
    yourProgress,
    opponentProgress,
    complete,
    opponentOnline,
    connecting,
    submitting,
    error,
    streak,
    lastAnswerStatus,
    answeredIds,
    currentQuestion,
    currentQuestionIndex,
    isHost,
    answer,
  };
}
