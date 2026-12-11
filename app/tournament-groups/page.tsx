"use client";

import { useEffect, useState } from "react";
import Navbar from "@/app/components/Navbar";
import { Trophy } from "lucide-react";

const API = "https://thrill-seekers-backend-production.up.railway.app";
type Group = { group: string; players: { playerId?: string; name?: string; pot: number }[] };

export default function TournamentGroupsPage() {
  const [groups,setGroups] = useState<Group[]>([]);
  const [published,setPublished] = useState(false);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  useEffect(() => {
    fetch(`${API}/tournament-draw/table`,{cache:"no-store"})
      .then(async response => { if(!response.ok) throw new Error("Unable to load tournament groups."); return response.json(); })
      .then(data => { setGroups(data.groups || []); setPublished(Boolean(data.published)); })
      .catch(error => setError(error instanceof Error ? error.message : "Unable to load tournament groups."))
      .finally(() => setLoading(false));
  },[]);
  return <main className="min-h-screen bg-[#080808] text-white"><Navbar/><div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <div className="mb-8 text-center"><Trophy className="mx-auto mb-3 text-yellow-400" size={34}/><p className="text-xs font-bold tracking-[.2em] text-yellow-400">THRILL SEEKERS</p><h1 className="mt-2 text-3xl font-black sm:text-4xl">Tournament Groups</h1><p className="mt-2 text-sm text-zinc-400">{published ? "Official tournament draw" : "Tournament draw in progress"}</p></div>
    {loading ? <p className="text-center text-zinc-400">Loading groups…</p> : error ? <p className="text-center text-red-300">{error}</p> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{groups.map(group=><section key={group.group} className="rounded-2xl border border-yellow-400/15 bg-zinc-900/70 p-5"><h2 className="mb-4 text-xl font-black text-yellow-400">GROUP {group.group}</h2>{group.players.length ? group.players.map(player=><div key={player.playerId} className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-black/30 p-3"><div className="min-w-0"><p className="truncate font-semibold">{player.name || player.playerId}</p><p className="text-xs text-zinc-500">{player.playerId}</p></div><span className="shrink-0 rounded-md bg-white/5 px-2 py-1 text-xs text-zinc-400">Pot {player.pot}</span></div>) : <p className="text-sm text-zinc-600">Players will appear here as the draw progresses.</p>}</section>)}</div>}
  </div></main>;
}
