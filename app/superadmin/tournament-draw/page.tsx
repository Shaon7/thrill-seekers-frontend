"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";
import { ArrowLeft, Dices, RotateCcw, Save, ShieldCheck } from "lucide-react";

const API = "https://thrill-seekers-backend-production.up.railway.app";
type Player = { playerId: string; name: string };
type Entry = { playerId: string; pot: number; groupName: string | null; drawOrder: number | null };
type Group = { group: string; players: Entry[] };

export default function TournamentDrawPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [pots, setPots] = useState<Record<string, string[]>>({ "1": [], "2": [], "3": [], "4": [] });
  const [groups, setGroups] = useState<Group[]>([]);
  const [history, setHistory] = useState<Entry[]>([]);
  const [finalized, setFinalized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const token = () => typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${token() || ""}` });

  async function load() {
    // Fetch the full player directory separately. This endpoint reads only the
    // existing player table, so manually added players are included too.
    const playersResponse = await fetch(`${API}/tournament-draw/players`, {
      headers: headers(),
      cache: "no-store",
    });
    if (!playersResponse.ok) {
      throw new Error(playersResponse.status === 401 || playersResponse.status === 403
        ? "Superadmin access is required. Please sign in again."
        : "Unable to load the Thrill Seekers player list.");
    }
    const allPlayers: Player[] = await playersResponse.json();
    setPlayers(allPlayers);

    // Draw state is loaded separately so a missing/unavailable draw table
    // cannot hide the player directory.
    try {
      const response = await fetch(`${API}/tournament-draw/admin`, {
        headers: headers(),
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(response.status === 401 || response.status === 403
          ? "Superadmin access is required to load draw settings."
          : "Saved draw settings are not available yet.");
      }
      const data = await response.json();
      setPots({
        "1": (data.pots?.[0] || []).map((x: Entry) => x.playerId),
        "2": (data.pots?.[1] || []).map((x: Entry) => x.playerId),
        "3": (data.pots?.[2] || []).map((x: Entry) => x.playerId),
        "4": (data.pots?.[3] || []).map((x: Entry) => x.playerId),
      });
      setGroups(data.groups || []);
      setHistory(data.history || []);
      setFinalized(Boolean(data.isFinalized));
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error
        ? `Player list loaded (${allPlayers.length} players), but draw settings could not be loaded: ${error.message}`
        : "Player list loaded, but draw settings could not be loaded.");
    }
  }

  useEffect(() => {
    load().catch(error => setMessage(error.message)).finally(() => setLoading(false));
  }, []);

  const assigned = useMemo(() => new Set(Object.values(pots).flat()), [pots]);
  const drawnCount = history.length;

  async function action(path: string, body?: unknown, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/tournament-draw/${path}`, {
        method: path === "pots" ? "PUT" : "POST",
        headers: headers(),
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "The action could not be completed.");
      await load();
      setMessage(data.message || (path === "undo" ? "Last draw selection undone." : "Updated successfully."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function assign(playerId: string, pot: string) {
    setPots(current => {
      const next = Object.fromEntries(["1", "2", "3", "4"].map(key => [
        key,
        current[key].filter(id => id !== playerId),
      ])) as Record<string, string[]>;
      if (pot) next[pot] = [...next[pot], playerId];
      return next;
    });
  }

  const potsValid = ["1", "2", "3", "4"].every(p => pots[p].length === 7) && assigned.size === 28;

  return <main className="min-h-screen bg-[#080808] text-white"><Navbar />
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link href="/superadmin" className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-yellow-400"><ArrowLeft size={16}/> Superadmin</Link>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[.2em] text-yellow-400">TOURNAMENT MANAGEMENT</p>
          <h1 className="mt-2 text-3xl font-black">Live Tournament Draw</h1>
          <p className="mt-2 text-sm text-zinc-400">Choose any 28 players from the full Thrill Seekers player list, then assign seven to each pot.</p>
        </div>
        <Link href="/tournament-groups" className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:border-yellow-400/40">View Tournament Table</Link>
      </div>
      {message && <div className="mb-5 rounded-xl border border-yellow-400/20 bg-yellow-400/10 p-3 text-sm text-yellow-200">{message}</div>}
      {loading ? <p className="text-zinc-400">Loading Thrill Seekers players…</p> : <>
        <section className="mb-8 rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">1. Manage Pots</h2>
            <span className="text-sm text-zinc-400">{assigned.size}/28 assigned · {players.length} total players</span>
          </div>
          <p className="mb-4 text-sm text-zinc-500">All players are listed here, including players added manually by Superadmin. Choose exactly seven unique players for each pot.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {players.map(player => <div key={player.playerId} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{player.name}</p>
                <p className="text-xs text-zinc-500">{player.playerId}</p>
              </div>
              <select
                disabled={drawnCount > 0 || finalized}
                value={["1", "2", "3", "4"].find(p => pots[p].includes(player.playerId)) || ""}
                onChange={event => assign(player.playerId, event.target.value)}
                className="rounded-lg border border-white/10 bg-zinc-800 px-3 py-2 text-sm"
              >
                <option value="">Unassigned</option>
                <option value="1">Pot 1</option>
                <option value="2">Pot 2</option>
                <option value="3">Pot 3</option>
                <option value="4">Pot 4</option>
              </select>
            </div>)}
            {players.length === 0 && <p className="text-sm text-zinc-500">No players were returned from the player database.</p>}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {["1", "2", "3", "4"].map(p => <div key={p} className="rounded-xl bg-white/5 p-3 text-center">
              <p className="text-xs text-zinc-500">POT {p}</p>
              <p className="text-2xl font-black">{pots[p].length}<span className="text-sm text-zinc-500">/7</span></p>
            </div>)}
          </div>
          <button disabled={!potsValid || drawnCount > 0 || finalized || busy} onClick={() => action("pots", { pots })} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:cursor-not-allowed disabled:opacity-40"><Save size={17}/> Save Pots</button>
        </section>

        <section className="mb-8 rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-bold">2. Conduct Draw</h2><p className="mt-1 text-sm text-zinc-500">{drawnCount} of 28 players drawn</p></div>
            <span className={finalized ? "text-emerald-400" : "text-yellow-400"}>{finalized ? "Finalized" : "In progress"}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <button disabled={!potsValid || busy || finalized || drawnCount >= 28} onClick={() => action("draw")} className="inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-40"><Dices size={18}/> Draw Next Player</button>
            <button disabled={busy || finalized || drawnCount === 0} onClick={() => action("undo", undefined, "Undo the most recent draw? The player will return to the available list in their original pot.")} className="inline-flex items-center gap-2 rounded-xl border border-red-400/30 px-5 py-3 font-semibold text-red-300 disabled:opacity-40"><RotateCcw size={17}/> Undo Last Draw</button>
            <button disabled={busy || finalized || drawnCount !== 28} onClick={() => action("finalize", undefined, "Finalize and lock all tournament groups? This cannot be undone.")} className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 px-5 py-3 font-semibold text-emerald-300 disabled:opacity-40"><ShieldCheck size={17}/> Finalize Draw</button>
          </div>
          <p className="mt-3 text-xs text-zinc-500">The backend randomly selects an available player and a group that has not yet received a player from that pot. Finish each pot before the next pot begins.</p>
        </section>

        <section className="mb-8">
          <h2 className="mb-4 text-xl font-bold">3. Current Groups</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(groups.length ? groups : "ABCDEFG".split("").map(group => ({ group, players: [] }))).map(group => <div key={group.group} className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4">
              <h3 className="mb-3 text-lg font-black text-yellow-400">GROUP {group.group}</h3>
              {group.players.length ? group.players.map((entry: any) => <div key={entry.playerId} className="border-t border-white/5 py-2">
                <p className="text-sm font-semibold">{players.find(p => p.playerId === entry.playerId)?.name || entry.playerId}</p>
                <p className="text-xs text-zinc-500">Pot {entry.pot}</p>
              </div>) : <p className="text-sm text-zinc-600">Waiting for draw…</p>}
            </div>)}
          </div>
        </section>
        <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6">
          <h2 className="mb-3 text-xl font-bold">Draw History</h2>
          {history.length ? <ol className="space-y-2">{history.map(entry => <li key={entry.drawOrder} className="flex items-center justify-between gap-3 rounded-lg bg-black/30 px-3 py-2 text-sm">
            <span><b className="text-yellow-400">#{entry.drawOrder}</b> · {players.find(p => p.playerId === entry.playerId)?.name || entry.playerId}</span>
            <span className="text-zinc-400">Pot {entry.pot} → Group {entry.groupName}</span>
          </li>)}</ol> : <p className="text-sm text-zinc-500">No selections yet.</p>}
        </section>
      </>}
    </div>
  </main>;
}