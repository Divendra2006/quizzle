import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";
import type { Profile } from "../lib/types";

export function Home() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Profile>("/api/me")
      .then(setProfile)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p style={{ color: "crimson" }}>{error}</p>;
  if (!profile) return <p>Loading...</p>;

  return (
    <div style={{ maxWidth: 480, margin: "2rem auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h1>Welcome, {profile.username}</h1>
        <button onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
      <p>
        Rating: <strong>{profile.rating}</strong> · Matches played: {profile.matches_played}
      </p>
      <nav style={{ display: "flex", gap: 12 }}>
        <Link to="/match/new">New match</Link>
        <Link to="/history">History</Link>
      </nav>
    </div>
  );
}
