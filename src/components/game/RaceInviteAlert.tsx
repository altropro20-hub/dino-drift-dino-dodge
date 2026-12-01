import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Swords } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

interface Invite {
  id: string;
  host_id: string;
  laps: number;
}

/** Shows a signed-in player's latest pending race challenge without opening the lobby. */
export function RaceInviteAlert() {
  const [invite, setInvite] = useState<Invite | null>(null);
  const [hostName, setHostName] = useState("A friend");

  useEffect(() => {
    let disposed = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const load = async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (disposed || !auth.user) return;
      const userId = auth.user.id;

      const refresh = async () => {
        const { data } = await supabase
          .from("races")
          .select("id, host_id, laps")
          .eq("guest_id", userId)
          .eq("status", "invited")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (disposed) return;
        setInvite(data);
        if (!data) return;
        const { data: host } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", data.host_id)
          .maybeSingle();
        if (!disposed) setHostName(host?.username ?? "A friend");
      };

      await refresh();
      if (disposed) return;
      channel = supabase
        .channel(`home-race-invites-${userId}-${Math.random().toString(36).slice(2)}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "races", filter: `guest_id=eq.${userId}` }, refresh)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "races", filter: `guest_id=eq.${userId}` }, refresh)
        .subscribe();
    };

    void load();
    return () => {
      disposed = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  if (!invite) return null;

  return (
    <aside className="home-invite mt-3 flex items-center gap-3 rounded-xl p-3 md:mx-4" aria-label="New race invite">
      <span className="home-invite-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
        <Swords className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">@{hostName} challenged you!</span>
        <span className="block text-sm text-[var(--menu-muted)]">
          {invite.laps} lap{invite.laps === 1 ? "" : "s"} · Obstacle track
        </span>
      </span>
      <Link to="/race" className="home-play shrink-0 px-4 py-2 text-base" aria-label={`View race invite from ${hostName}`}>
        VIEW <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </Link>
    </aside>
  );
}
