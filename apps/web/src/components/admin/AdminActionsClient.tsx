"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUiStore } from "@/stores/useUiStore";

interface AdminActionsProps {
  games: Array<{ id: string; title: string; category: string; is_published: boolean; is_featured: boolean }>;
  users: Array<{ id: string; username: string; role: string; is_banned: boolean }>;
  reports: Array<{ id: string; reason: string; status: string; reported_user_id: string }>;
}

export function AdminActionsClient({ games, users, reports }: AdminActionsProps) {
  const router = useRouter();
  const { pushToast } = useUiStore();

  const callAdmin = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      pushToast({ title: "Action failed", description: data.error, variant: "error" });
      return;
    }
    pushToast({ title: "Updated successfully", variant: "success" });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Game Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {games.map((g) => (
            <div
              key={g.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-[#171717]">{g.title}</p>
                <p className="text-xs text-[#737373]">{g.category}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={g.is_featured ? "primary" : "outline"}
                  onClick={() =>
                    callAdmin({
                      action: "toggle_game_featured",
                      gameId: g.id,
                      isFeatured: !g.is_featured,
                    })
                  }
                >
                  {g.is_featured ? "Featured" : "Feature"}
                </Button>
                <Button
                  size="sm"
                  variant={g.is_published ? "secondary" : "danger"}
                  onClick={() =>
                    callAdmin({
                      action: "toggle_game_publish",
                      gameId: g.id,
                      isPublished: !g.is_published,
                    })
                  }
                >
                  {g.is_published ? "Published" : "Unpublished"}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Users</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[#171717]">{u.username}</span>
                  <Badge>{u.role}</Badge>
                </div>
                <Button
                  size="sm"
                  variant={u.is_banned ? "outline" : "danger"}
                  onClick={() =>
                    callAdmin({
                      action: "toggle_user_ban",
                      userId: u.id,
                      isBanned: !u.is_banned,
                    })
                  }
                >
                  {u.is_banned ? "Unban" : "Ban"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Reports</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {reports.length === 0 ? (
              <p className="text-xs text-[#737373] py-4">No user reports.</p>
            ) : (
              reports.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-xs text-[#171717]">{r.reason}</p>
                    <Badge variant="warning" className="mt-1">{r.status}</Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      callAdmin({
                        action: "update_report",
                        reportId: r.id,
                        reportStatus: "resolved",
                      })
                    }
                  >
                    Resolve
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
