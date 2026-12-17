"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { X, CheckCircle2, AlertCircle, Info } from "lucide-react";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const { setAuth, initGuest, setLoading, setFavorites } = useAuthStore();
  const { toasts, dismissToast } = useUiStore();

  React.useEffect(() => {
    initGuest();
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    async function syncSession() {
      if (!supabase) return;
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!mounted) return;
      if (!session?.user) {
        setAuth({ userId: null, profile: null, accessToken: null });
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();

      const { data: favs } = await supabase
        .from("user_favorites")
        .select("game_id")
        .eq("user_id", session.user.id);

      if (!mounted) return;
      setAuth({
        userId: session.user.id,
        profile: profile ?? {
          id: session.user.id,
          username: session.user.email?.split("@")[0] ?? "Player",
          avatar_url: null,
          role: "player",
          is_banned: false,
          created_at: new Date().toISOString(),
        },
        accessToken: session.access_token,
      });
      if (favs) {
        setFavorites(favs.map((f: { game_id: string }) => f.game_id));
      }
    }

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncSession();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [initGuest, setAuth, setFavorites, setLoading]);

  return (
    <>
      {children}
      {/* Toast viewport */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto pv-glass flex items-start gap-3 rounded-xl p-3.5 shadow-2xl border border-slate-700/80"
          >
            {toast.variant === "success" && (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            {toast.variant === "error" && (
              <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            )}
            {(!toast.variant || toast.variant === "default") && (
              <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-400 mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
