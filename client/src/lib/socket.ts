import { io, type Socket } from "socket.io-client";
import { supabase } from "./supabase";

const API_URL = import.meta.env.VITE_API_URL as string;

/** A fresh, disconnected socket for one match page's lifetime. `auth` is a
 * callback (not a plain object) so socket.io-client re-fetches the current
 * Supabase access token on every connection attempt, including automatic
 * reconnects — not just the token that was live when the socket was created. */
export function createMatchSocket(): Socket {
  return io(API_URL, {
    autoConnect: false,
    transports: ["websocket"],
    auth: async (cb: (data: { token?: string }) => void) => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      cb({ token: session?.access_token });
    },
  });
}
