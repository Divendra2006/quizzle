import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { MatchSummary } from "../lib/types";

export function History() {
  const [matches, setMatches] = useState<MatchSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<MatchSummary[]>("/api/matches")
      .then(setMatches)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p style={{ color: "crimson" }}>{error}</p>;
  if (!matches) return <p>Loading...</p>;

  return (
    <div style={{ maxWidth: 480, margin: "2rem auto" }}>
      <h2>Match history</h2>
      <Link to="/">Back home</Link>
      <ul>
        {matches.map((m) => (
          <li key={m.id}>
            <Link to={`/match/${m.id}`}>
              {m.topic} · {m.difficulty} · {m.status}
            </Link>
          </li>
        ))}
      </ul>
      {matches.length === 0 && <p>No matches yet.</p>}
    </div>
  );
}
