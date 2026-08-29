import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import type { Match } from "../lib/types";

const TOPICS = ["javascript", "python", "sql"];
const DIFFICULTIES = ["easy", "medium", "hard"];

export function NewMatch() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [difficulty, setDifficulty] = useState("medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [joinId, setJoinId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function createMatch() {
    setError(null);
    try {
      const match = await api.post<Match>("/api/matches", {
        topic,
        difficulty,
        question_count: questionCount,
      });
      navigate(`/match/${match.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function joinMatch() {
    // No REST call here — opening the match page connects a socket and emits
    // `subscribe`, which claims the player_b slot and starts the match. See
    // MatchPage / app/realtime/handlers.py::subscribe.
    navigate(`/match/${joinId.trim()}`);
  }

  return (
    <div style={{ maxWidth: 480, margin: "2rem auto", display: "flex", flexDirection: "column", gap: 16 }}>
      <h2>Start a match</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <label>
          Topic
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Difficulty
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          Question count
          <input
            type="number"
            min={1}
            max={20}
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
          />
        </label>
        <button onClick={createMatch}>Create match</button>
      </div>

      <hr />

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <label>
          Join match by ID
          <input value={joinId} onChange={(e) => setJoinId(e.target.value)} placeholder="match id" />
        </label>
        <button onClick={joinMatch} disabled={!joinId}>
          Join match
        </button>
      </div>

      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </div>
  );
}
