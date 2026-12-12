"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { createClient } from "@/lib/supabase/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [supabase] = useState(() => createClient());

  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log("Auth event:", event);
        console.log("User signed in:", Boolean(session?.user));

        setSession(session);
        setUser(session?.user ?? null);
        setAuthReady(true);
        }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

    async function signInWithGoogle() {
        const returnPath =
            window.location.pathname + window.location.search;

        document.cookie =
            `auth_return_path=${encodeURIComponent(returnPath)}; ` +
            "Path=/; Max-Age=600; SameSite=Lax" +
            (window.location.protocol === "https:" ? "; Secure" : "");

        return supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
            redirectTo: `${window.location.origin}/auth/callback`,
            queryParams: {
                prompt: "select_account",
            },
            },
        });
    }

  async function signOut() {
    return supabase.auth.signOut({
        scope: "local",
    });
    }

  return (
    <AuthContext.Provider
      value={{
        supabase,
        user,
        session,
        authReady,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}