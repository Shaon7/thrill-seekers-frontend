"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";
import { ArrowLeft, Dices, Search, Save, Trophy, Users, Banknote, Radio, Maximize2, Gavel, CheckCircle2, RotateCcw, XCircle, Settings2 } from "lucide-react";

const API = "https://thrill-seekers-backend-production.up.railway.app";
type DirectoryPlayer = { playerId: string; name: string };
type PoolPlayer = { id: number; playerId: string; name: string; category: 'BIG_TIME' | 'EPIC' | 'SHOW_TIME' | 'CAPTAIN'; status: string; purchasePrice: number | null; teamId: number | null; auctionOrder: number | null };
type Team = { id: number; teamName: string; budget: number; squadLimit: number; remainingBudget: number; signedPlayers: PoolPlayer[] };
type AuctionData = { settings: { basePrice: number; standardBasePrice: number; bigTimeBasePrice: number; budget: number; minSquadSize: number; maxSquadSize: number; bigTimePerTeam: number; totalPlayers: number }; state: { auctionStarted: boolean; auctionEnded: boolean; currentPlayerId: string | null; currentBid: number; leadingTeamId: number | null }; teams: Team[]; pool: PoolPlayer[]; currentPlayer: DirectoryPlayer | null; bids: { id: number; playerName: string; teamName: string; amount: number; createdAt: string }[] };

export default function BidAuctionPage() {
  const [data, setData] = useState<AuctionData | null>(null);
  const [directory, setDirectory] = useState<DirectoryPlayer[]>([]);
  const [selectedPool, setSelectedPool] = useState<string[]>([]);
  const [bigTimePool, setBigTimePool] = useState<string[]>([]);
  const [epicPool, setEpicPool] = useState<string[]>([]);
  const [showTimePool, setShowTimePool] = useState<string[]>([]);
  const standardPool = showTimePool;
  const setStandardPool = setShowTimePool;
  const [captainAssignments, setCaptainAssignments] = useState<Record<number, string>>({});
  const [teamNames, setTeamNames] = useState<Record<number, string>>({});
  const [search, setSearch] = useState("");
  const [poolSearch, setPoolSearch] = useState("");
  const [showSoldPicker, setShowSoldPicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [auctionCategory, setAuctionCategory] = useState<"BIG_TIME" | "EPIC" | "SHOW_TIME">("BIG_TIME");

  const token = () => typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const headers = () => ({ "Content-Type": "application/json", Authorization: "Bearer " + (token() || "") });

  const refresh = useCallback(async () => {
    const [auctionResponse, playerResponse] = await Promise.all([
      fetch(API + "/bid-auction/admin", { headers: headers(), cache: "no-store" }),
      fetch(API + "/tournament-draw/players", { headers: headers(), cache: "no-store" }),
    ]);
    if (!auctionResponse.ok) throw new Error(auctionResponse.status === 401 || auctionResponse.status === 403 ? "Superadmin login is required." : "Bid auction tables may not be installed yet. Run the manual Neon SQL migration first.");
    if (!playerResponse.ok) throw new Error("Could not load the player directory.");
    const next: AuctionData = await auctionResponse.json();
    const players: DirectoryPlayer[] = await playerResponse.json();
    setData(next);
    setDirectory(players);
    setSelectedPool([]);
    setBigTimePool(next.pool.filter(p => p.category === "BIG_TIME").map(p => p.playerId));
    setEpicPool(next.pool.filter(p => p.category === "EPIC").map(p => p.playerId));
    setShowTimePool(next.pool.filter(p => p.category === "SHOW_TIME").map(p => p.playerId));
    setCaptainAssignments(Object.fromEntries(next.pool.filter(p => p.category === "CAPTAIN").map(p => [p.teamId!, p.playerId])));
    setTeamNames(Object.fromEntries(next.teams.map(team => [team.id, team.teamName])));
  }, []);

  useEffect(() => {
    refresh().catch(e => setMessage(e instanceof Error ? e.message : "Unable to load auction.")).finally(() => setLoading(false));
  }, [refresh]);

  async function request(path: string, method = "POST", body?: unknown) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(API + "/bid-auction/" + path, { method, headers: headers(), body: body === undefined ? undefined : JSON.stringify(body) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(result.message) ? result.message.join(" ") : result.message || "Action failed.");
      setMessage(result.message || "Saved successfully.");
      await refresh();
      return true;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Action failed.");
      return false;
    } finally { setBusy(false); }
  }

  const soldCount = data?.pool.filter(p => p.status === "SOLD").length || 0;
  const live = data?.pool.find(p => p.playerId === data?.state.currentPlayerId);
  const liveStatus = live?.status;
  const availableCount = data?.pool.filter(p => ["AVAILABLE", "UNSOLD"].includes(p.status)).length || 0;
  const bigTimeSold = data?.pool.filter(p => p.category === "BIG_TIME" && p.status === "SOLD").length || 0;
  const epicSold = data?.pool.filter(p => p.category === "EPIC" && p.status === "SOLD").length || 0;
  const showTimeSold = data?.pool.filter(p => p.category === "SHOW_TIME" && p.status === "SOLD").length || 0;
  const categoryPlayers = (category: "BIG_TIME" | "EPIC" | "SHOW_TIME") => (data?.pool || []).filter(p => p.category === category);
  const categoryRemaining = (category: "BIG_TIME" | "EPIC" | "SHOW_TIME") => categoryPlayers(category).filter(p => ["AVAILABLE", "UNSOLD"].includes(p.status));
  const categoryLabel = (category: "BIG_TIME" | "EPIC" | "SHOW_TIME") => category === "BIG_TIME" ? "BIG TIME" : category === "EPIC" ? "EPIC" : "SHOW TIME";
  const categoryColor = (category: "BIG_TIME" | "EPIC" | "SHOW_TIME") => category === "BIG_TIME" ? "text-amber-300" : category === "EPIC" ? "text-purple-300" : "text-sky-300";

  const filteredDirectory = useMemo(() => directory.filter(p => (p.name + " " + p.playerId).toLowerCase().includes(search.toLowerCase())), [directory, search]);
  const filteredPool = useMemo(() => (data?.pool || []).filter(p => (p.name + " " + p.playerId + " " + p.status).toLowerCase().includes(poolSearch.toLowerCase())), [data, poolSearch]);

  async function savePlayerPool() {
    if (!data) return;
    if (data.state.auctionStarted || data.state.auctionEnded) {
      setMessage("Player pool cannot be changed after the auction has started.");
      return;
    }
    setBusy(true);
    setMessage("Saving player pool…");
    const captains = data.teams
      .filter(team => Boolean(captainAssignments[team.id]))
      .map(team => ({ playerId: captainAssignments[team.id], teamId: team.id }));
    const body = {
      bigTimePlayerIds: bigTimePool.filter(id => !Object.values(captainAssignments).includes(id)),
      epicPlayerIds: epicPool.filter(id => !Object.values(captainAssignments).includes(id)),
      showTimePlayerIds: showTimePool.filter(id => !Object.values(captainAssignments).includes(id)),
      captains,
    };
    try {
      const response = await fetch(API + "/bid-auction/pool", {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(Array.isArray(result.message) ? result.message.join(" ") : result.message || `Save failed (HTTP ${response.status}).`);
      }
      setMessage(result.message || "Player pool saved successfully.");
      try {
        await refresh();
      } catch {
        setMessage("Player pool was saved, but the page could not refresh. Reload the page to see the saved list.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save player pool. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveTeamNames() {
    if (!data) return;
    for (const team of data.teams) {
      if (teamNames[team.id]?.trim() && teamNames[team.id].trim() !== team.teamName) {
        const ok = await request("teams/" + team.id, "PUT", { teamName: teamNames[team.id].trim() });
        if (!ok) return;
      }
    }
    setMessage("Team names saved.");
  }

  async function fullscreen() {
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); else await document.exitFullscreen(); }
    catch { setMessage("Fullscreen is unavailable in this browser."); }
  }

  return (
    <main className="min-h-screen bg-[#050914] text-white">
      <Navbar />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(180,130,35,0.13),_transparent_48%)]" />
      <div className="relative mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link href="/superadmin" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-amber-300"><ArrowLeft size={16}/> Superadmin dashboard</Link>
          <button onClick={fullscreen} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"><Maximize2 size={15}/> Fullscreen auction</button>
        </div>
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-400/20 bg-gradient-to-r from-[#111827] via-[#111827] to-[#211a0e] p-5 sm:p-7">
          <div><div className="mb-2 inline-flex items-center gap-2 rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1 text-[10px] font-black tracking-[.25em] text-red-300"><Radio size={12}/> SUPERADMIN LIVE AUCTION</div><h1 className="text-3xl font-black sm:text-5xl">THRILL SEEKERS <span className="text-amber-300">BID AUCTION</span></h1><p className="mt-2 text-sm text-slate-400">Manual bidding · Random player reveal · No timer</p></div>
          <div className="flex gap-3"><Stat label="SOLD" value={soldCount + " / 48"} icon={<Trophy/>}/><Stat label="POOL LEFT" value={availableCount.toString()} icon={<Users/>}/></div>
        </header>
        {message && <div className="mb-5 rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">{message}</div>}
        {loading ? <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-slate-400">Loading auction control room…</div> : data && <>
          <section className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
            <div className="space-y-4">
              <div className="mb-2 flex items-center justify-between"><h2 className="text-xl font-black sm:text-2xl">TEAM SQUADS & BUDGETS</h2><span className="text-xs text-slate-500">৳5,500 · 9–10 players · 2 Big Time + 3 Epic</span></div>
              <div className="grid gap-4 sm:grid-cols-2">
                {data.teams.map((team, index) => <article key={team.id} className="rounded-2xl border border-amber-300/15 bg-gradient-to-br from-[#172338] to-[#0c1320] p-4 shadow-lg">
                  <div className="flex items-start justify-between gap-2"><div><p className="text-[10px] font-black tracking-[.2em] text-amber-300">TEAM {String.fromCharCode(65 + index)}</p><h3 className="mt-1 text-lg font-black">{team.teamName}</h3></div><div className="text-right"><p className="text-[10px] text-slate-500">BUDGET LEFT</p><p className="text-xl font-black text-emerald-300">৳{team.remainingBudget.toLocaleString()}</p></div></div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400"><span>Spent ৳{(team.budget-team.remainingBudget).toLocaleString()}</span><span>Squad {team.signedPlayers.length}/{team.squadLimit} · BT {team.signedPlayers.filter(p=>p.category==="BIG_TIME").length}/2 · Epic {team.signedPlayers.filter(p=>p.category==="EPIC").length}/3</span></div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-amber-300" style={{width:(team.signedPlayers.length/team.squadLimit*100)+"%"}}/></div>
                  <div className="mt-3 space-y-2">{team.signedPlayers.length ? team.signedPlayers.map((p,i)=><div key={p.playerId} className="flex items-center justify-between rounded-lg bg-black/20 px-3 py-2 text-sm"><span className="min-w-0 truncate"><span className="mr-2 text-slate-500">{i+1}.</span><span className={p.category==="BIG_TIME"?"font-black text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.35)]":p.category==="EPIC"?"font-black text-purple-300":"text-sky-300"}>{p.name}</span>{p.category==="BIG_TIME" && <span className="ml-2 rounded-md border border-amber-300/40 bg-amber-300/15 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-amber-200">BIG TIME</span>}</span><span className="ml-2 shrink-0 font-bold text-amber-200">৳{p.purchasePrice}</span></div>) : <p className="rounded-lg bg-black/20 px-3 py-4 text-center text-xs text-slate-500">No players signed yet</p>}</div>
                  <div className="mt-3 text-[10px] text-slate-500">{team.squadLimit-team.signedPlayers.length} slots remaining</div>
                </article>)}
              </div>
            </div>

            <div className="rounded-3xl border border-amber-300/25 bg-gradient-to-br from-[#1b2434] via-[#111827] to-[#17130b] p-5 sm:p-7">
              <div className="flex items-center justify-between"><div><p className="text-[10px] font-black tracking-[.25em] text-amber-300">LIVE PLAYER AUCTION</p><h2 className="mt-1 text-2xl font-black">PLAYER ON THE BLOCK</h2></div><Gavel className="text-amber-300" size={30}/></div>
              <div className="my-6 rounded-2xl border border-white/10 bg-black/30 p-6 text-center">
                {data.currentPlayer ? <><p className="mb-2 text-[10px] font-bold tracking-[.25em] text-emerald-300">{liveStatus === "LIVE" ? "BIDDING LIVE" : "PLAYER SELECTED · READY TO START"}</p><h3 className={"text-3xl font-black sm:text-4xl "+(data.pool.find(p=>p.playerId===data.currentPlayer?.playerId)?.category==="BIG_TIME"?"text-amber-300 drop-shadow-[0_0_14px_rgba(252,211,77,0.4)]":data.pool.find(p=>p.playerId===data.currentPlayer?.playerId)?.category==="EPIC"?"text-purple-300 drop-shadow-[0_0_14px_rgba(192,132,252,0.3)]":"text-sky-300")}>{data.currentPlayer.name}</h3><p className={"mt-2 inline-flex rounded-full px-3 py-1 text-xs font-black "+(data.pool.find(p=>p.playerId===data.currentPlayer?.playerId)?.category==="BIG_TIME"?"border border-amber-300/40 bg-amber-300/15 text-amber-200":data.pool.find(p=>p.playerId===data.currentPlayer?.playerId)?.category==="EPIC"?"border border-purple-300/40 bg-purple-300/15 text-purple-200":"border border-sky-300/40 bg-sky-300/15 text-sky-200")}>{data.pool.find(p=>p.playerId===data.currentPlayer?.playerId)?.category==="BIG_TIME"?"★ BIG TIME PLAYER":data.pool.find(p=>p.playerId===data.currentPlayer?.playerId)?.category==="EPIC"?"◆ EPIC PLAYER":"SHOW TIME PLAYER"}</p><p className="mt-2 text-xs text-slate-500">{data.currentPlayer.playerId}</p></> : <><Dices className="mx-auto mb-3 text-amber-300" size={36}/><h3 className="text-xl font-black">READY FOR RANDOM PICK</h3><p className="mt-2 text-sm text-slate-500">No serial order — pick a random player from the saved pool.</p></>}
                {!data.currentPlayer && <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 text-left">
                  <div className="mb-2 flex items-center justify-between"><p className={"text-xs font-black "+categoryColor(auctionCategory)}>{categoryLabel(auctionCategory)} · PLAYERS LEFT</p><span className="text-xs text-slate-400">{categoryRemaining(auctionCategory).length} remaining</span></div>
                  <div className="max-h-36 space-y-1 overflow-y-auto">{categoryRemaining(auctionCategory).length ? categoryRemaining(auctionCategory).map(p=><div key={p.playerId} className="flex items-center justify-between gap-2 rounded-md bg-black/20 px-2 py-1.5 text-xs"><span className="truncate">{p.name}</span><span className="shrink-0 text-slate-500">{p.status}</span></div>) : <p className="py-2 text-center text-xs text-slate-500">No players left in this category.</p>}</div>
                </div>}
                <div className="mt-5"><p className="text-[10px] tracking-[.2em] text-slate-500">BASE PRICE / CURRENT BID</p><p className="text-4xl font-black text-amber-300">৳{data.currentPlayer ? data.state.currentBid : auctionCategory === "BIG_TIME" ? 1000 : auctionCategory === "EPIC" ? 500 : 100}</p>{data.state.leadingTeamId && <p className="mt-1 text-sm text-emerald-300">Leading: {data.teams.find(t=>t.id===data.state.leadingTeamId)?.teamName}</p>}</div>
              </div>
              <div className="mb-3 flex items-center gap-2"><span className="text-xs font-bold text-slate-400">CATEGORY</span>{(["BIG_TIME","EPIC","SHOW_TIME"] as const).map(category=><button key={category} onClick={()=>setAuctionCategory(category)} className={"rounded-lg border px-3 py-2 text-xs font-black "+(auctionCategory===category?(category==="BIG_TIME"?"border-amber-300 bg-amber-300/20 text-amber-200":category==="EPIC"?"border-purple-300 bg-purple-300/20 text-purple-200":"border-sky-300 bg-sky-300/20 text-sky-200"):"border-white/10 bg-white/5 text-slate-400")}>{category==="BIG_TIME"?"BIG TIME":category==="EPIC"?"EPIC":"SHOW TIME"}</button>)}</div><div className="flex flex-wrap gap-3">
                <button disabled={busy || data.state.auctionEnded || Boolean(data.state.currentPlayerId) || availableCount===0} onClick={()=>request("pick-random","POST",{category:auctionCategory})} className="flex-1 rounded-xl bg-amber-300 px-4 py-3 font-black text-black hover:bg-amber-200 disabled:opacity-40"><Dices className="mr-2 inline" size={17}/> PICK RANDOM PLAYER</button>
                <button disabled={busy || !data.currentPlayer || liveStatus!=="SELECTED" || data.state.auctionEnded} onClick={()=>request("start")} className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 font-black text-emerald-200 disabled:opacity-40">START AUCTION</button>
              </div>
              <div className="mt-5"><p className="mb-3 text-xs font-bold tracking-widest text-slate-400">BID FOR THIS PLAYER</p><div className="grid gap-2 sm:grid-cols-2">{data.teams.map(team=><div key={team.id} className="rounded-xl border border-white/10 bg-black/20 p-3"><div className="mb-2 flex items-center justify-between"><span className="font-bold">{team.teamName}</span><span className="text-xs text-emerald-300">৳{team.remainingBudget} left</span></div><div className="grid grid-cols-2 gap-2"><button disabled={busy || liveStatus!=="LIVE" || team.signedPlayers.length>=10} onClick={()=>request("bid","POST",{teamId:team.id,increment:50})} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-bold hover:bg-amber-300/20 disabled:opacity-30">+৳50</button><button disabled={busy || liveStatus!=="LIVE" || team.signedPlayers.length>=10} onClick={()=>request("bid","POST",{teamId:team.id,increment:100})} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-bold hover:bg-amber-300/20 disabled:opacity-30">+৳100</button><button disabled={busy || liveStatus!=="LIVE" || team.signedPlayers.length>=10} onClick={()=>request("bid","POST",{teamId:team.id,increment:200})} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-bold hover:bg-amber-300/20 disabled:opacity-30">+৳200</button><button disabled={busy || liveStatus!=="LIVE" || team.signedPlayers.length>=10} onClick={()=>request("bid","POST",{teamId:team.id,increment:300})} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-bold hover:bg-amber-300/20 disabled:opacity-30">+৳300</button></div></div>)}</div></div>
              <div className="mt-5 grid grid-cols-2 gap-3"><button disabled={busy || liveStatus!=="LIVE"} onClick={()=>setShowSoldPicker(true)} className="rounded-xl bg-emerald-600 px-4 py-3 font-black hover:bg-emerald-500 disabled:opacity-40"><CheckCircle2 className="mr-2 inline" size={17}/> SOLD</button><button disabled={busy || !data.currentPlayer || !["LIVE","SELECTED"].includes(liveStatus||"")} onClick={()=>request("unsold")} className="rounded-xl bg-rose-700 px-4 py-3 font-black hover:bg-rose-600 disabled:opacity-40"><XCircle className="mr-2 inline" size={17}/> UNSOLD</button></div>
              <button disabled={busy || soldCount===0 || data.state.auctionEnded} onClick={()=>request("undo-sale","POST")} className="mt-3 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-slate-300 hover:bg-white/10 disabled:opacity-40"><RotateCcw className="mr-2 inline" size={16}/> UNDO LAST SALE</button>
              <button disabled={busy || data.state.auctionEnded || data.teams.some(t=>t.signedPlayers.length<9 || t.signedPlayers.length>10 || t.signedPlayers.filter(p=>p.category==="BIG_TIME").length!==2 || t.signedPlayers.filter(p=>p.category==="EPIC").length!==3) || soldCount!==48 || Boolean(data.state.currentPlayerId)} onClick={()=>request("end")} className="mt-3 w-full rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm font-black text-amber-200 disabled:opacity-40">END AUCTION · LOCK FINAL SQUADS</button>
              {data.state.auctionEnded && <p className="mt-3 text-center text-sm font-bold text-emerald-300">Auction complete — squads are locked.</p>}
            </div>
          </section>

          <section className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#101827] p-5">
              <div className="mb-4 flex items-center gap-2"><Settings2 className="text-amber-300"/><h2 className="text-xl font-black">MANAGE TEAM NAMES</h2></div>
              <div className="grid gap-3 sm:grid-cols-2">{data.teams.map((team,i)=><label key={team.id} className="text-xs font-bold text-slate-400">TEAM {String.fromCharCode(65+i)}<input value={teamNames[team.id]||""} onChange={e=>setTeamNames(v=>({...v,[team.id]:e.target.value}))} disabled={data.state.auctionEnded} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm font-semibold text-white outline-none focus:border-amber-300/50 disabled:opacity-50"/></label>)}</div>
              <button disabled={busy || data.state.auctionEnded} onClick={saveTeamNames} className="mt-4 rounded-xl bg-amber-300 px-4 py-3 font-black text-black disabled:opacity-40"><Save className="mr-2 inline" size={16}/> SAVE TEAM NAMES</button>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#101827] p-5">
              <div className="mb-4 flex items-center gap-2"><Users className="text-amber-300"/><h2 className="text-xl font-black">MANAGE AUCTION PLAYER LIST</h2></div>
              <p className="mb-3 text-xs text-slate-500">Choose any players you want and assign any number of free captains. You can leave categories or teams empty. Pool edits lock once bidding begins.</p><div className="mb-4 grid gap-2 sm:grid-cols-2">{data.teams.map(team=><label key={team.id} className="text-xs font-bold text-emerald-300">{team.teamName} · FREE CAPTAIN<select value={captainAssignments[team.id]||""} onChange={e=>setCaptainAssignments(v=>({...v,[team.id]:e.target.value}))} disabled={data.state.auctionStarted||data.state.auctionEnded} className="mt-1 w-full rounded-lg border border-emerald-300/20 bg-black/30 p-2 text-white"><option value="">Select captain</option>{directory.filter(p=>!bigTimePool.includes(p.playerId) && !epicPool.includes(p.playerId) && !showTimePool.includes(p.playerId) && !Object.entries(captainAssignments).some(([assignedTeam,id])=>Number(assignedTeam)!==team.id && id===p.playerId)).map(p=><option key={p.playerId} value={p.playerId}>{p.name} ({p.playerId})</option>)}</select></label>)}</div>
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3"><Search size={16} className="text-slate-500"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search player name or ID…" className="w-full bg-transparent py-3 text-sm outline-none"/></div>
              <div className="max-h-64 space-y-1 overflow-y-auto pr-1">{filteredDirectory.map(player=><label key={player.playerId} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/5"><input type="checkbox" checked={selectedPool.includes(player.playerId)} disabled={data.state.auctionStarted || data.state.auctionEnded || data.pool.some(p=>p.playerId===player.playerId && p.status==="SOLD")} onChange={e=>setSelectedPool(v=>e.target.checked?[...v,player.playerId]:v.filter(id=>id!==player.playerId))} className="accent-amber-300"/><span className="min-w-0 flex-1 truncate text-sm">{player.name}</span><span className="text-xs text-slate-500">{player.playerId}</span></label>)}</div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-slate-400">Selected: {bigTimePool.length} Big Time · {epicPool.length} Epic · {showTimePool.length} Show Time · {Object.values(captainAssignments).filter(Boolean).length} captains</span><div className="flex flex-wrap gap-2"><button disabled={busy || data.state.auctionStarted || data.state.auctionEnded} onClick={()=>{setBigTimePool(v=>[...new Set([...v,...selectedPool])]);setEpicPool(v=>v.filter(id=>!selectedPool.includes(id)));setShowTimePool(v=>v.filter(id=>!selectedPool.includes(id)));}} className="rounded-xl border border-amber-300/30 px-3 py-3 text-xs font-black text-amber-200 disabled:opacity-40">SET CHECKED AS BIG TIME</button><button disabled={busy || data.state.auctionStarted || data.state.auctionEnded} onClick={()=>{setEpicPool(v=>[...new Set([...v,...selectedPool])]);setBigTimePool(v=>v.filter(id=>!selectedPool.includes(id)));setShowTimePool(v=>v.filter(id=>!selectedPool.includes(id)));}} className="rounded-xl border border-purple-300/30 px-3 py-3 text-xs font-black text-purple-200 disabled:opacity-40">SET CHECKED AS EPIC</button><button disabled={busy || data.state.auctionStarted || data.state.auctionEnded} onClick={()=>{setShowTimePool(v=>[...new Set([...v,...selectedPool])]);setBigTimePool(v=>v.filter(id=>!selectedPool.includes(id)));setEpicPool(v=>v.filter(id=>!selectedPool.includes(id)));}} className="rounded-xl border border-sky-300/30 px-3 py-3 text-xs font-black text-sky-200 disabled:opacity-40">SET CHECKED AS SHOW TIME</button><button disabled={busy || data.state.auctionStarted || data.state.auctionEnded} onClick={()=>{setBigTimePool(v=>v.filter(id=>!selectedPool.includes(id)));setShowTimePool(v=>v.filter(id=>!selectedPool.includes(id)));setEpicPool(v=>v.filter(id=>!selectedPool.includes(id)));setSelectedPool([]);}} className="rounded-xl border border-rose-300/30 px-3 py-3 text-xs font-black text-rose-200 disabled:opacity-40">REMOVE CHECKED</button></div><button disabled={busy || data.state.auctionStarted || data.state.auctionEnded} onClick={savePlayerPool} className="rounded-xl bg-amber-300 px-4 py-3 text-sm font-black text-black disabled:opacity-40"><Save className="mr-2 inline" size={16}/> {busy ? "SAVING…" : "SAVE PLAYER POOL"}</button></div>
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-white/10 bg-[#101827] p-5">
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-black">COMPLETE CATEGORY PLAYER LISTS</h2><span className="text-xs text-slate-500">Permanent roster · names remain after auction</span></div>
            <div className="grid gap-4 lg:grid-cols-3">{(["BIG_TIME","EPIC","SHOW_TIME"] as const).map(category=><div key={category} className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="mb-3 flex items-center justify-between"><h3 className={"font-black "+categoryColor(category)}>{categoryLabel(category)}</h3><span className="text-xs text-slate-500">{categoryPlayers(category).length} players</span></div>
              <div className="max-h-72 space-y-1 overflow-y-auto">{categoryPlayers(category).map(p=><div key={p.playerId} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2.5 py-2 text-xs"><span className="min-w-0 truncate">{p.name}</span><span className={"shrink-0 text-[10px] font-bold "+(p.status==="SOLD"?"text-emerald-300":p.status==="LIVE"?"text-red-300":p.status==="UNSOLD"?"text-rose-300":"text-slate-500")}>{p.status}</span></div>)}</div>
            </div>)}</div>
          </section>

          <section className="mt-8 rounded-2xl border border-white/10 bg-[#101827] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black">AUCTION POOL & SALE HISTORY</h2><div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3"><Search size={15} className="text-slate-500"/><input value={poolSearch} onChange={e=>setPoolSearch(e.target.value)} placeholder="Search pool…" className="bg-transparent py-2 text-sm outline-none"/></div></div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{filteredPool.map(player=><div key={player.playerId} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-black/20 px-3 py-3"><div className="min-w-0"><p className={"truncate text-sm "+(player.category==="BIG_TIME"?"font-black text-amber-300":player.category==="EPIC"?"font-black text-purple-300":player.category==="CAPTAIN"?"font-black text-emerald-300":"font-semibold text-sky-300")}>{player.name}{player.category==="BIG_TIME" ? <span className="ml-2 rounded-md border border-amber-300/40 bg-amber-300/15 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-amber-200">BIG TIME</span> : player.category==="EPIC" ? <span className="ml-2 rounded-md border border-purple-300/40 bg-purple-300/15 px-1.5 py-0.5 text-[9px] font-black text-purple-200">EPIC</span> : player.category==="CAPTAIN" ? <span className="ml-2 rounded-md border border-emerald-300/40 bg-emerald-300/15 px-1.5 py-0.5 text-[9px] font-black text-emerald-200">CAPTAIN · FREE</span> : <span className="ml-2 rounded-md border border-sky-300/40 bg-sky-300/15 px-1.5 py-0.5 text-[9px] font-black text-sky-200">SHOW TIME</span>}</p><p className="text-xs text-slate-500">{player.playerId}</p></div><span className={"shrink-0 rounded-full px-2 py-1 text-[10px] font-black "+(player.status==="SOLD"?"bg-emerald-500/15 text-emerald-300":player.status==="LIVE"?"bg-red-500/15 text-red-300":player.status==="UNSOLD"?"bg-rose-500/15 text-rose-300":"bg-white/10 text-slate-400")}>{player.category} · {player.status}{player.status==="SOLD"?" · ৳"+player.purchasePrice:""}</span></div>)}</div>
          </section>
        </>}
      </div>
      {showSoldPicker && data && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"><div className="w-full max-w-lg rounded-3xl border border-emerald-300/25 bg-[#111827] p-5 shadow-2xl sm:p-7"><div className="mb-4 flex items-start justify-between"><div><p className="text-xs font-black tracking-widest text-emerald-300">CONFIRM PLAYER SALE</p><h2 className="mt-1 text-2xl font-black">Assign to winning team</h2><p className="mt-2 text-sm text-slate-400">{data.currentPlayer?.name} · ৳{data.state.currentBid}</p></div><button onClick={()=>setShowSoldPicker(false)} className="rounded-lg bg-white/5 p-2"><XCircle size={18}/></button></div><div className="space-y-2">{data.teams.map(team=><button key={team.id} disabled={busy || team.signedPlayers.length>=10 || (team.signedPlayers.filter(p=>p.category==="BIG_TIME").length>=2 && data.pool.find(p=>p.playerId===data.currentPlayer?.playerId)?.category==="BIG_TIME") || (team.signedPlayers.filter(p=>p.category==="EPIC").length>=3 && data.pool.find(p=>p.playerId===data.currentPlayer?.playerId)?.category==="EPIC") || team.remainingBudget<data.state.currentBid} onClick={async()=>{const ok=await request("sold","POST",{teamId:team.id});if(ok)setShowSoldPicker(false);}} className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4 text-left hover:border-emerald-300/30 hover:bg-emerald-500/10 disabled:opacity-30"><div><p className="font-black">{team.teamName}</p><p className="mt-1 text-xs text-slate-400">Squad {team.signedPlayers.length}/10 · BT {team.signedPlayers.filter(p=>p.category==="BIG_TIME").length}/2 · Epic {team.signedPlayers.filter(p=>p.category==="EPIC").length}/3 · ৳{team.remainingBudget} remaining</p></div><span className="font-black text-emerald-300">SELL HERE →</span></button>)}</div><p className="mt-4 text-xs text-slate-500">Sale price is the current bid. The player and amount will be added to the selected squad.</p></div></div>}
    </main>
  );
}

function Stat({label,value,icon}:{label:string;value:string;icon:React.ReactNode}) {
  return <div className="rounded-2xl border border-amber-300/15 bg-black/25 px-4 py-3"><div className="flex items-center gap-2 text-amber-300">{icon}<span className="text-[10px] font-black tracking-widest text-slate-500">{label}</span></div><p className="mt-1 text-xl font-black">{value}</p></div>;
}
