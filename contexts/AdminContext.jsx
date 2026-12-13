"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { useAuth } from "@/contexts/AuthContext";

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const { supabase, user, authReady } = useAuth();

  const userId = user?.id ?? null;

  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!authReady || !userId) return;

    let active = true;

    async function checkAdmin() {
      try {
        const { data, error } =
          await supabase.rpc("is_admin");

        if (error) throw error;

        if (active) {
          setResult({
            userId,
            isAdmin: data === true,
            error: "",
          });
        }
      } catch (error) {
        if (active) {
          setResult({
            userId,
            isAdmin: false,
            error: error.message,
          });
        }
      }
    }

    checkAdmin();

    return () => {
      active = false;
    };
  }, [supabase, userId, authReady]);

  const current =
    userId && result?.userId === userId
      ? result
      : null;

  const isAdmin = Boolean(
    authReady && current?.isAdmin
  );

  const adminReady =
    authReady && (!userId || current !== null);

  const adminError = current?.error ?? "";

  return (
    <AdminContext.Provider
      value={{
        isAdmin,
        adminReady,
        adminError,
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