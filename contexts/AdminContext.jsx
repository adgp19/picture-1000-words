
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "@/contexts/AuthContext";

const AdminContext = createContext(null);

const ADMIN_REFRESH_INTERVAL = 60_000;

export function AdminProvider({ children }) {
  const { supabase, user, authReady } = useAuth();

  const userId = user?.id ?? null;

  return (
    <AdminAuthorization
      key={authReady && userId ? userId : "guest"}
      supabase={supabase}
      userId={userId}
      authReady={authReady}
    >
      {children}
    </AdminAuthorization>
  );
}

function AdminAuthorization({
  children,
  supabase,
  userId,
  authReady,
}) {
  const [result, setResult] = useState(null);

  const activeRef = useRef(false);
  const requestRef = useRef(0);

  const refreshAdmin = useCallback(async () => {
    if (!authReady || !userId || !activeRef.current) {
      return false;
    }

    const requestId = ++requestRef.current;

    try {
      const { data, error } =
        await supabase.rpc("is_admin");

      if (error) throw error;

      if (
        !activeRef.current ||
        requestId !== requestRef.current
      ) {
        return false;
      }

      const allowed = data === true;
      const writer = allowed || (await supabase.rpc("can_write")).data === true;
      if (!activeRef.current || requestId !== requestRef.current) return false;

      setResult({
        isAdmin: allowed,
        writer,
        error: "",
      });

      return allowed;
    } catch (error) {
      if (
        activeRef.current &&
        requestId === requestRef.current
      ) {
        setResult({
          isAdmin: false,
          error:
            error?.message ||
            "Administrator verification failed.",
        });
      }

      return false;
    }
  }, [supabase, userId, authReady]);

  useEffect(() => {
    if (!authReady || !userId) return;

    activeRef.current = true;

    const initialRefresh = window.setTimeout(() => {
      refreshAdmin();
    }, 0);

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") {
        refreshAdmin();
      }
    }

    const interval = window.setInterval(
      refreshWhenVisible,
      ADMIN_REFRESH_INTERVAL
    );

    document.addEventListener(
      "visibilitychange",
      refreshWhenVisible
    );

    return () => {
      activeRef.current = false;
      requestRef.current += 1;

      window.clearTimeout(initialRefresh);
      window.clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        refreshWhenVisible
      );
    };
  }, [authReady, userId, refreshAdmin]);

  const isAdmin = Boolean(
    authReady &&
    userId &&
    result?.isAdmin
  );

  const adminReady =
    authReady && (!userId || result !== null);

  const adminError = result?.error ?? "";

  return (
    <AdminContext.Provider
      value={{
        isAdmin,
        canWrite: Boolean(userId && result?.writer),
        adminReady,
        adminError,
        refreshAdmin,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);

  if (!context) {
    throw new Error(
      "useAdmin must be used inside AdminProvider"
    );
  }

  return context;
}
