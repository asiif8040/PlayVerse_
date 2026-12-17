import Link from "next/link";
import { Shield, Gamepad2, Users, Flag, Activity } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { AdminActionsClient } from "@/components/admin/AdminActionsClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createServerSupabase();

  if (!supabase) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          icon={<Shield className="h-6 w-6" />}
          title="Admin Dashboard requires Supabase"
          description="Configure Supabase and assign role = 'admin' to your profile to access admin controls."
        />
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: myProfile } = user
    ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
    : { data: null };

  if (!user || myProfile?.role !== "admin") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          icon={<Shield className="h-6 w-6 text-rose-400" />}
          title="Access Denied"
          description="You must be signed in as an administrator to view this page."
          action={
            <Link href="/">
              <Button variant="secondary">Return Home</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const [{ data: games }, { data: users }, { data: reports }, { count: matchCount }] =
    await Promise.all([
      supabase.from("games").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(25),
      supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(25),
      supabase.from("matches").select("*", { count: "exact", head: true }),
    ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-bold text-white">
            <Shield className="h-7 w-7 text-violet-400" />
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage games, users, reports, and platform metrics.
          </p>
        </div>
        <Badge variant="secondary">RBAC Verified</Badge>
      </div>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-4">
        <MetricCard icon={<Gamepad2 className="h-5 w-5 text-blue-400" />} label="Total Games" value={games?.length ?? 0} />
        <MetricCard icon={<Users className="h-5 w-5 text-emerald-400" />} label="Loaded Users" value={users?.length ?? 0} />
        <MetricCard icon={<Activity className="h-5 w-5 text-violet-400" />} label="Total Matches" value={matchCount ?? 0} />
        <MetricCard icon={<Flag className="h-5 w-5 text-amber-400" />} label="Open Reports" value={(reports ?? []).filter((r) => r.status === "open").length} />
      </div>

      <AdminActionsClient
        games={games ?? []}
        users={users ?? []}
        reports={reports ?? []}
      />
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-xs text-slate-400">
          {label}
          {icon}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold text-white">{value}</p>
      </CardContent>
    </Card>
  );
}
