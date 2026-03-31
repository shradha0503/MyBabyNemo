import { useState, useEffect } from "react";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  walletAddress: string;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });

  useEffect(() => {
    const token = localStorage.getItem("auth_token");

    if (!token) {
      setState({ user: null, loading: false });
      return;
    }

    fetch(`${API_BASE}/api/auth/verify`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Unauthorized");
        return res.json();
      })
      .then((data) => {
        const u = data.user ?? data;
        // Mobile-only users may have empty name/email — still valid if id exists
        if (u && u.id) {
          setState({ user: u, loading: false });
        } else {
          throw new Error("Invalid user data");
        }
      })
      .catch(() => {
        localStorage.removeItem("auth_token");
        setState({ user: null, loading: false });
      });
  }, []);

  return state;
}
