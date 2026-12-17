import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Supabase not configured", status: 503 as const };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized", status: 401 as const };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { error: "Forbidden: Admin role required", status: 403 as const };
  }

  return { supabase, user };
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json()) as {
    action: string;
    gameId?: string;
    isPublished?: boolean;
    isFeatured?: boolean;
    userId?: string;
    isBanned?: boolean;
    reportId?: string;
    reportStatus?: string;
  };

  const { supabase } = auth;

  if (body.action === "toggle_game_publish" && body.gameId) {
    const { error } = await supabase
      .from("games")
      .update({ is_published: Boolean(body.isPublished) })
      .eq("id", body.gameId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "toggle_game_featured" && body.gameId) {
    const { error } = await supabase
      .from("games")
      .update({ is_featured: Boolean(body.isFeatured) })
      .eq("id", body.gameId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "toggle_user_ban" && body.userId) {
    const { error } = await supabase
      .from("profiles")
      .update({ is_banned: Boolean(body.isBanned) })
      .eq("id", body.userId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "update_report" && body.reportId && body.reportStatus) {
    const { error } = await supabase
      .from("reports")
      .update({ status: body.reportStatus })
      .eq("id", body.reportId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid admin action" }, { status: 400 });
}
