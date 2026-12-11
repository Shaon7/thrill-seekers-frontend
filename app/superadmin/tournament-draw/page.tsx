"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";
import { ArrowLeft, Dices, RotateCcw, Save, ShieldCheck, Maximize2, Search, Trophy, Users, CheckCircle2, Radio } from "lucide-react";

const API = "https://thrill-seekers-backend-production.up.railway.app";
const POT_KEYS = ["1", "2", "3", "4"];
const GROUP_KEYS = "ABCDEFG".split("");
type Player = { playerId: string; name: string };
type Entry = { playerId: string; pot: number; groupName: string | null; drawOrder: number | null };
type Group = { group: string; players: Entry[] };
type Pots = Record<string, string[]>;

const emptyPots = (): Pots => ({ "1": [], "2": [], "3": [], "4": [] });

export default function TournamentDrawPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [pots, setPots] = useState<Pots>(emptyPots);
  const [savedPots, setSavedPots] = useState<Pots>(emptyPots);
  const [groups, setGroups] = useState<Group[]>([]);
  const [history, setHistory] = useState<Entry[]>([]);
  const [finalized, setFinalized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState(0);

  const token = () => typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${token() || ""}` });

  async function load() {
    const [playersResponse, stateResponse] = await Promise.all([
      fetch(`${API}/tournament-draw/players`, { headers: headers(), cache: "no-store" }),
      fetch(`${API}/tournament-draw/admin`, { headers: headers(), cache: "no-store" }),
    ]);
    if (!playersResponse.ok) throw new Error(playersResponse.status === 401 || playersResponse.status === 403
      ? "Superadmin access is required. Please sign in again." : "Unable to load the player directory.");
    if (!stateResponse.ok) throw new Error(stateResponse.status === 401 || stateResponse.status === 403
      ? "Superadmin access is required to load draw settings." : "Unable to load saved draw settings.");
    const allPlayers: Player[] = await playersResponse.json();
    const data = await stateResponse.json();
    const nextPots: Pots = {
      "1": (data.pots?.[0] || []).map((x: Entry) => x.playerId),
      "2": (data.pots?.[1] || []).map((x: Entry) => x.playerId),
      "3": (data.pots?.[2] || []).map((x: Entry) => x.playerId),
      "4": (data.pots?.[3] || []).map((x: Entry) => x.playerId),
    };
    setPlayers(allPlayers);
    setPots(nextPots);
    setSavedPots(nextPots);
    setGroups(data.groups || []);
    setHistory(data.history || []);
    setFinalized(Boolean(data.isFinalized));
    setMessage("");
  }

  useEffect(() => {
    load().catch(error => setMessage(error instanceof Error ? error.message : "Unable to load tournament draw."))
      .finally(() => setLoading(false));
  }, []);

  const assigned = useMemo(() => new Set(Object.values(pots).flat()), [pots]);
  const drawnCount = history.length;
  const potsValid = POT_KEYS.every(p => pots[p].length === 7) && assigned.size === 28;
  const allPotsSaved = POT_KEYS.every(p => JSON.stringify([...pots[p]].sort()) === JSON.stringify([...savedPots[p]].sort()));
  const currentGroup = GROUP_KEYS[Math.floor(drawnCount / 4)] || "G";
  const currentPot = (drawnCount % 4) + 1;
  const latest = history[history.length - 1];
  const latestPlayer = latest ? players.find(p => p.playerId === latest.playerId) : null;
  const filteredPlayers = players.filter(player =>
    `${player.name} ${player.playerId}`.toLowerCase().includes(search.toLowerCase())
  );

  function assign(playerId: string, pot: string) {
    setPots(current => {
      const next = Object.fromEntries(POT_KEYS.map(key => [key, current[key].filter(id => id !== playerId)])) as Pots;
      if (pot) next[pot] = [...next[pot], playerId];
      return next;
    });
  }

  async function savePot(pot: string) {
    if (busy || drawnCount > 0 || finalized) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/tournament-draw/pots`, {
        method: "PUT", headers: headers(),
        body: JSON.stringify({ pot: Number(pot), playerIds: pots[pot] }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Could not save Pot ${pot}.`);
      setSavedPots(current => ({ ...current, [pot]: [...pots[pot]] }));
      setMessage(data.message || `Pot ${pot} saved.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Pot could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function action(path: "draw" | "undo" | "finalize", confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/tournament-draw/${path}`, {
        method: "POST", headers: headers(),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "The action could not be completed.");
      await load();
      if (path === "draw") setRevealed(value => value + 1);
      setMessage(data.message || (path === "undo" ? "Last draw selection undone." : path === "draw" ? "Player revealed!" : "Draw finalized."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function fullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      setMessage("Fullscreen is not available in this browser.");
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#050914] text-white">
      <Navbar />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(180,130,35,0.13),_transparent_48%)]" />
      <div className="relative mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link href="/superadmin" className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-amber-300"><ArrowLeft size={16}/> Superadmin dashboard</Link>
          <button onClick={fullscreen} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-amber-400/40 hover:text-white"><Maximize2 size={15}/> Fullscreen for screen sharing</button>
        </div>

        <header className="mb-7 flex flex-col items-center justify-between gap-5 rounded-3xl border border-amber-400/20 bg-gradient-to-r from-[#111827] via-[#111827] to-[#211a0e] p-5 text-center shadow-[0_20px_80px_rgba(0,0,0,.35)] sm:flex-row sm:text-left sm:p-7">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1 text-[10px] font-black tracking-[.25em] text-red-300"><Radio size={12} className="animate-pulse"/> ADMIN LIVE DRAW CONTROL</div>
            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">THRILL SEEKERS <span className="text-amber-300">LIVE DRAW</span></h1>
            <p className="mt-2 text-sm text-slate-400">The road to the group stage starts here.</p>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-amber-300/20 bg-black/30 px-5 py-4">
            <Trophy className="text-amber-300" size={30}/>
            <div className="text-left"><p className="text-[10px] font-bold tracking-[.2em] text-slate-500">DRAW PROGRESS</p><p className="text-3xl font-black tabular-nums">{drawnCount}<span className="text-lg text-slate-500"> / 28</span></p></div>
          </div>
        </header>

        {message && <div className="mb-5 rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">{message}</div>}

        {loading ? <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-slate-400">Loading tournament control room…</div> : <>
          <section className="mb-7 grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
            <div className="relative overflow-hidden rounded-3xl border border-amber-300/30 bg-gradient-to-br from-[#1d2433] via-[#111827] to-[#17130b] p-5 shadow-[0_18px_70px_rgba(0,0,0,.4)] sm:p-7">
              <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-amber-300/10" />
              <div className="absolute -right-8 -top-8 h-48 w-48 rounded-full border border-amber-300/10" />
              <div className="relative flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-[10px] font-black tracking-[.25em] text-amber-300">NOW DRAWING</p><h2 className="mt-1 text-4xl font-black sm:text-6xl">GROUP {currentGroup}</h2></div>
                <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 px-5 py-3 text-center"><p className="text-[10px] font-bold tracking-[.2em] text-amber-200/70">CURRENT POT</p><p className="text-4xl font-black text-amber-300">{currentPot}</p></div>
              </div>
              <div className="relative my-7 rounded-2xl border border-white/10 bg-black/35 p-6 text-center sm:p-9">
                {latest && drawnCount > 0 ? <>
                  <p className="mb-2 text-[10px] font-bold tracking-[.3em] text-emerald-300">LATEST PLAYER REVEALED · GROUP {latest.groupName} · POT {latest.pot}</p>
                  <h3 key={revealed} className="animate-[reveal_.65s_ease-out] text-3xl font-black sm:text-5xl">{latestPlayer?.name || latest.playerId}</h3>
                  <p className="mt-2 text-xs tracking-widest text-slate-500">{latest.playerId}</p>
                </> : <>
                  <Dices className="mx-auto mb-3 text-amber-300" size={36}/>
                  <p className="text-xl font-black text-slate-200 sm:text-2xl">THE DRAW IS READY</p>
                  <p className="mt-2 text-sm text-slate-500">Press Start Draw to reveal the first name.</p>
                </>}
              </div>
              <div className="relative flex flex-wrap items-center gap-3">
                <button disabled={!potsValid || !allPotsSaved || busy || finalized || drawnCount >= 28} onClick={() => action("draw")} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 px-5 py-4 text-base font-black text-slate-950 shadow-lg shadow-amber-500/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35"><Dices size={20}/> {drawnCount >= 28 ? "ALL PLAYERS DRAWN" : drawnCount === 0 ? "START DRAW" : "DRAW NEXT PLAYER"}</button>
                <button disabled={busy || finalized || drawnCount === 0} onClick={() => action("undo", "Undo the latest selection? The player will return to their original pot.")} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-400/5 px-4 py-4 font-bold text-red-200 hover:bg-red-400/10 disabled:opacity-30"><RotateCcw size={17}/> Undo</button>
                <button disabled={busy || finalized || drawnCount !== 28} onClick={() => action("finalize", "Finalize and lock all tournament groups? This cannot be undone.")} className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/5 px-4 py-4 font-bold text-emerald-200 hover:bg-emerald-400/10 disabled:opacity-30"><ShieldCheck size={17}/> Finalize</button>
              </div>
              {!potsValid && <p className="relative mt-3 text-xs text-amber-200/70">Complete all four pots with exactly 7 unique players to enable the draw.</p>}
              {potsValid && !allPotsSaved && <p className="relative mt-3 text-xs text-amber-200/70">Save your latest pot changes before starting or continuing the draw.</p>}
              <div className="relative mt-6 rounded-2xl border border-amber-300/25 bg-black/25 p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-black tracking-[.22em] text-amber-300">LIVE DRAW TRACKER</p>
                    <h3 className="mt-1 text-lg font-black text-amber-100">POT {currentPot} · PLAYERS STILL IN THE POT</h3>
                  </div>
                  <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-xs font-black text-amber-200">
                    {(savedPots[String(currentPot)] || []).filter(playerId => !history.some(entry => entry.playerId === playerId)).length} PLAYERS LEFT
                  </span>
                </div>
                <div className="grid max-h-40 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                  {(savedPots[String(currentPot)] || [])
                    .filter(playerId => !history.some(entry => entry.playerId === playerId))
                    .map(playerId => {
                      const player = players.find(item => item.playerId === playerId);
                      return <div key={playerId} className="flex min-w-0 items-center gap-2 rounded-lg border border-white/5 bg-white/[.04] px-3 py-2.5">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                        <span className="truncate text-sm font-semibold text-slate-200">{player?.name || playerId}</span>
                      </div>;
                    })}
                  {(savedPots[String(currentPot)] || []).filter(playerId => !history.some(entry => entry.playerId === playerId)).length === 0 &&
                    <p className="col-span-full py-3 text-sm text-slate-500">No players remaining in this pot.</p>}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#101827]/90 p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between"><h2 className="font-black tracking-wide">DRAW SEQUENCE</h2><span className="text-[10px] font-bold tracking-widest text-slate-500">A → G</span></div>
              <div className="space-y-3">
                {POT_KEYS.map(key => {
                  const isCurrent = !finalized && drawnCount < 28 && key === String(currentPot);
                  const completedSelectionsFromPot = history.filter(entry => entry.pot === Number(key)).length;
                  const isComplete = completedSelectionsFromPot >= 7;
                  return <div key={key} className={`flex items-center gap-3 rounded-xl border px-3 py-3 ${isCurrent ? "border-amber-300/60 bg-amber-300/10 shadow-[0_0_25px_rgba(251,191,36,.08)]" : "border-white/5 bg-black/20 opacity-70"}`}>
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg font-black ${isCurrent ? "bg-amber-300 text-slate-950" : "bg-white/5 text-slate-400"}`}>{key}</div>
                    <div className="min-w-0 flex-1"><p className={`font-bold ${isCurrent ? "text-amber-200" : "text-slate-300"}`}>POT {key}</p><p className="text-[11px] text-slate-500">{pots[key].length} / 7 assigned</p></div>
                    {isComplete ? <CheckCircle2 size={18} className="text-emerald-400"/> : isCurrent ? <span className="animate-pulse text-[10px] font-black tracking-widest text-amber-300">UP NEXT</span> : <span className="text-[10px] text-slate-600">READY</span>}
                  </div>;
                })}
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 transition-all duration-500" style={{ width: `${(drawnCount / 28) * 100}%` }}/></div>
              <p className="mt-2 text-right text-xs tabular-nums text-slate-500">{Math.round((drawnCount / 28) * 100)}% completed</p>
              <p className="mt-4 rounded-xl border border-white/5 bg-black/20 p-3 text-xs leading-5 text-slate-500">Order: Group A (Pot 1 → 4), then Group B (Pot 1 → 4), continuing through Group G.</p>
              <div className="mt-4"><div className="rounded-2xl border border-emerald-300/30 bg-gradient-to-br from-emerald-300/[.10] to-black/30 p-5 shadow-[0_0_28px_rgba(52,211,153,.08)]">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black tracking-wider text-emerald-200">LIVE GROUP {currentGroup}</h3>
                    <span className="text-xs font-bold text-emerald-100/60">
                      {(groups.find(item => item.group === currentGroup)?.players || []).length}/4 PLAYERS
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[1, 2, 3, 4].map(pot => {
                      const entry = (groups.find(item => item.group === currentGroup)?.players || []).find(item => item.pot === pot);
                      const player = entry ? players.find(item => item.playerId === entry.playerId) : null;
                      return <div key={pot} className="min-w-0 rounded-xl border border-white/5 bg-white/[.06] px-3 py-3">
                        <span className="mr-1 text-xs font-black text-amber-300">P{pot}</span>
                        <span className="truncate text-sm font-semibold text-slate-100">{entry ? (player?.name || entry.playerId) : "Waiting"}</span>
                      </div>;
                    })}
                  </div>
                </div></div>
            </div>
          </section>

          <section className="mb-7">
            <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-[10px] font-black tracking-[.2em] text-amber-300">LIVE GROUP BOARD</p><h2 className="mt-1 text-2xl font-black">Tournament Groups</h2></div><span className="text-xs text-slate-500">7 groups · 4 players each</span></div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {GROUP_KEYS.map(groupName => {
                const group = groups.find(item => item.group === groupName);
                const entries = group?.players || [];
                const isActive = groupName === currentGroup && drawnCount < 28;
                return <div key={groupName} className={`min-h-[190px] rounded-2xl border p-4 transition ${isActive ? "border-amber-300/50 bg-amber-300/[.06] shadow-[0_0_25px_rgba(251,191,36,.06)]" : "border-white/10 bg-[#101827]/80"}`}>
                  <div className="mb-3 flex items-center justify-between"><h3 className="text-xl font-black text-amber-300">GROUP {groupName}</h3>{isActive ? <span className="rounded-full bg-amber-300/10 px-2 py-1 text-[9px] font-black tracking-widest text-amber-200">ACTIVE</span> : <span className="text-xs text-slate-600">{entries.length}/4</span>}</div>
                  {[1, 2, 3, 4].map(pot => {
                    const entry = entries.find(item => item.pot === pot);
                    const player = entry ? players.find(item => item.playerId === entry.playerId) : null;
                    return <div key={pot} className="flex items-center gap-2 border-t border-white/5 py-2">
                      <span className="w-8 text-[10px] font-black text-slate-600">P{pot}</span>
                      {entry ? <span className="truncate text-xs font-semibold text-slate-200">{player?.name || entry.playerId}</span> : <span className="text-xs text-slate-700">Awaiting selection</span>}
                    </div>;
                  })}
                </div>;
              })}
            </div>
          </section>

          <section className="mb-7 rounded-3xl border border-white/10 bg-[#101827]/90 p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-[10px] font-black tracking-[.2em] text-amber-300">PARTICIPANT SETUP</p><h2 className="mt-1 text-2xl font-black">Manage Tournament Pots</h2><p className="mt-1 text-sm text-slate-500">Assign players, then save each pot independently. You can save a partially filled pot and return to it later.</p></div>
              <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-right"><p className="text-[10px] tracking-widest text-slate-500">TOTAL ASSIGNED</p><p className="text-xl font-black">{assigned.size}<span className="text-sm text-slate-500"> / 28</span></p></div>
            </div>
            <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {POT_KEYS.map(key => {
                const isSaved = JSON.stringify([...pots[key]].sort()) === JSON.stringify([...savedPots[key]].sort());
                return <div key={key} className={`rounded-2xl border p-4 ${key === String(currentPot) && drawnCount < 28 ? "border-amber-300/40 bg-amber-300/[.06]" : "border-white/10 bg-black/20"}`}>
                  <div className="mb-3 flex items-center justify-between"><span className="text-xs font-black tracking-widest text-slate-400">POT {key}</span><span className="text-2xl font-black text-amber-300">{pots[key].length}<span className="text-sm text-slate-600">/7</span></span></div>
                  <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: `${Math.min(pots[key].length / 7, 1) * 100}%` }}/></div>
                  <button disabled={busy || drawnCount > 0 || finalized || isSaved} onClick={() => savePot(key)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-300 px-3 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-200 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500"><Save size={14}/>{isSaved ? "SAVED" : `SAVE POT ${key}`}</button>
                  {!isSaved && <p className="mt-2 text-center text-[10px] text-amber-200/70">Unsaved changes</p>}
                </div>;
              })}
            </div>
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-200"><Users size={16} className="text-amber-300"/> Player directory <span className="text-xs font-normal text-slate-500">({players.length} players)</span></div>
              <div className="relative w-full sm:max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name or player ID…" className="w-full rounded-lg border border-white/10 bg-black/30 py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-300/50"/></div>
            </div>
            <div className="grid max-h-[430px] gap-2 overflow-y-auto pr-1 md:grid-cols-2 xl:grid-cols-3">
              {filteredPlayers.map(player => {
                const assignedPot = POT_KEYS.find(key => pots[key].includes(player.playerId)) || "";
                return <div key={player.playerId} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/5 bg-black/20 p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-xs font-black text-amber-200">{player.name.slice(0, 1).toUpperCase()}</div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{player.name}</p><p className="text-[10px] text-slate-500">{player.playerId}</p></div>
                  <select disabled={drawnCount > 0 || finalized} value={assignedPot} onChange={event => assign(player.playerId, event.target.value)} className="max-w-[112px] rounded-lg border border-white/10 bg-[#1b2433] px-2 py-2 text-xs font-semibold outline-none focus:border-amber-300/50">
                    <option value="">Unassigned</option><option value="1">Pot 1</option><option value="2">Pot 2</option><option value="3">Pot 3</option><option value="4">Pot 4</option>
                  </select>
                </div>;
              })}
              {filteredPlayers.length === 0 && <p className="p-5 text-sm text-slate-500">No matching players.</p>}
            </div>
            {drawnCount > 0 && <p className="mt-3 text-xs text-amber-200/70">Pot assignments are locked because the draw has started.</p>}
          </section>

          <section className="rounded-3xl border border-white/10 bg-[#101827]/90 p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-black">Draw History</h2><span className="text-xs text-slate-500">{history.length} selections</span></div>
            {history.length ? <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{history.map(entry => <li key={entry.drawOrder} className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-black/20 px-3 py-3 text-xs"><span className="min-w-0 truncate"><b className="mr-2 text-amber-300">#{entry.drawOrder}</b>{players.find(p => p.playerId === entry.playerId)?.name || entry.playerId}</span><span className="shrink-0 text-slate-500">G{entry.groupName} · P{entry.pot}</span></li>)}</ol> : <p className="text-sm text-slate-500">No selections yet. The first draw will appear here.</p>}
          </section>
        </>}
      </div>
      <style jsx global>{`@keyframes reveal { 0% { opacity: 0; transform: translateY(18px) scale(.94); filter: blur(8px); } 65% { opacity: 1; filter: blur(0); } 100% { transform: translateY(0) scale(1); } }`}</style>
    </main>
  );
}
