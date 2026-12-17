"use client";

import * as React from "react";
import Link from "next/link";
import { Users, UserPlus, Check, X, Trash2, Search, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import type { UserProfile } from "@playverse/shared-types";

interface FriendRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: string;
  other: UserProfile;
}

export default function FriendsPage() {
  const { userId, isGuest } = useAuthStore();
  const { pushToast } = useUiStore();
  const supabase = createClient();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<UserProfile[]>([]);
  const [friends, setFriends] = React.useState<FriendRow[]>([]);
  const [pendingIncoming, setPendingIncoming] = React.useState<FriendRow[]>([]);

  const loadFriendships = React.useCallback(async () => {
    if (!supabase || !userId) return;
    const { data } = await supabase
      .from("friendships")
      .select(
        "id, requester_id, addressee_id, status, requester:profiles!friendships_requester_id_fkey(*), addressee:profiles!friendships_addressee_id_fkey(*)"
      )
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);

    if (!data) return;
    const accepted: FriendRow[] = [];
    const incoming: FriendRow[] = [];

    for (const row of data as unknown as Array<{
      id: string;
      requester_id: string;
      addressee_id: string;
      status: string;
      requester: UserProfile;
      addressee: UserProfile;
    }>) {
      const other = row.requester_id === userId ? row.addressee : row.requester;
      if (row.status === "accepted") {
        accepted.push({ ...row, other });
      } else if (row.status === "pending" && row.addressee_id === userId) {
        incoming.push({ ...row, other });
      }
    }
    setFriends(accepted);
    setPendingIncoming(incoming);
  }, [supabase, userId]);

  React.useEffect(() => {
    loadFriendships();
  }, [loadFriendships]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !searchQuery.trim()) return;
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .ilike("username", `%${searchQuery.trim()}%`)
      .neq("id", userId ?? "")
      .limit(10);
    setSearchResults((data as UserProfile[]) ?? []);
  };

  const sendRequest = async (targetId: string) => {
    if (!supabase || !userId) return;
    const { error } = await supabase.from("friendships").insert({
      requester_id: userId,
      addressee_id: targetId,
      status: "pending",
    });
    if (error) {
      pushToast({ title: "Could not send request", description: error.message, variant: "error" });
      return;
    }
    pushToast({ title: "Friend request sent", variant: "success" });
  };

  const respondRequest = async (friendshipId: string, status: "accepted" | "rejected") => {
    if (!supabase) return;
    await supabase.from("friendships").update({ status }).eq("id", friendshipId);
    loadFriendships();
  };

  const removeFriend = async (friendshipId: string) => {
    if (!supabase) return;
    await supabase.from("friendships").delete().eq("id", friendshipId);
    loadFriendships();
  };

  const inviteFriend = async (friendId: string, username: string) => {
    if (!supabase || !userId) return;
    await supabase.from("notifications").insert({
      user_id: friendId,
      type: "game_invite",
      payload: { fromUserId: userId, gameSlug: "tic-tac-toe" },
    });
    pushToast({ title: `Invited ${username} to play`, variant: "success" });
  };

  if (!supabase || isGuest || !userId) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Sign in to manage Friends"
          description="Create an account or log in to add friends, view online status, and send game invites."
          action={
            <Link href="/auth/login">
              <Button variant="primary">Sign In</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Friends & Invites</h1>
        <p className="mt-1 text-sm text-slate-400">
          Find players, accept friend requests, and jump into private matches together.
        </p>
      </div>

      {/* Search Users */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5 text-blue-400" />
            Find Players
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by username..."
            />
            <Button type="submit" variant="primary">
              Search
            </Button>
          </form>
          {searchResults.length > 0 && (
            <div className="space-y-2">
              {searchResults.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl bg-[#151C2C]/60 px-4 py-2.5"
                >
                  <Link href={`/profile/${u.id}`} className="text-sm font-medium text-white hover:underline">
                    {u.username}
                  </Link>
                  <Button size="sm" variant="secondary" onClick={() => sendRequest(u.id)}>
                    <UserPlus className="h-4 w-4" />
                    Add Friend
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Pending Requests */}
        <Card>
          <CardHeader>
            <CardTitle>Pending Requests ({pendingIncoming.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pendingIncoming.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No pending friend requests.</p>
            ) : (
              pendingIncoming.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between rounded-xl bg-[#151C2C]/60 px-3.5 py-2.5"
                >
                  <span className="text-sm font-medium text-white">{req.other?.username}</span>
                  <div className="flex gap-1.5">
                    <Button size="icon" variant="primary" onClick={() => respondRequest(req.id, "accepted")}>
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => respondRequest(req.id, "rejected")}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Friends List */}
        <Card>
          <CardHeader>
            <CardTitle>Your Friends ({friends.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {friends.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No friends added yet.</p>
            ) : (
              friends.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-xl bg-[#151C2C]/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <Link href={`/profile/${f.other?.id}`} className="text-sm font-medium text-white hover:underline">
                      {f.other?.username}
                    </Link>
                    <Badge variant="default">Player</Badge>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => inviteFriend(f.other.id, f.other.username)}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Invite
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => removeFriend(f.id)}>
                      <Trash2 className="h-4 w-4 text-rose-400" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
