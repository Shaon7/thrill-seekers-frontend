"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const API = "https://thrill-seekers-backend-production.up.railway.app";
type Row = { team: { id: number; teamName: string; logoPath: string }; played: number; wins: number; draws: number; losses: number; points: number; goalsFor: number; goalsAgainst: number; goalDifference: number };

export default function TournamentStandings() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch(`${API}/tournament`, { cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject()).then(d => setRows(d.standings || [])).catch(() => setRows([])).finally(() => setLoading(false)); }, []);
  return <section className="mb-8 rounded-3xl border border-yellow-400/20 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-5 text-white sm:p-8">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-bold tracking-[0.2em] text-yellow-400">THRILL SEEKERS TOURNAMENT</p><h2 className="mt-1 text-2xl font-black sm:text-3xl">Double Round Robin</h2><p className="mt-1 text-sm text-zinc-400">Top 2 teams qualify for the Final</p></div>
      <Link href="/tournament" className="rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-4 py-2 text-sm font-bold text-yellow-300 hover:bg-yellow-400/20">See Details →</Link>
    </div>
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-white/5 text-xs uppercase tracking-wide text-zinc-400"><tr>{["#","Team","MP","W","D","L","GF","GA","GD","Pts"].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
        <tbody>{loading ? <tr><td colSpan={10} className="px-4 py-6 text-center text-zinc-400">Loading standings…</td></tr> : rows.map((r,i)=><tr key={r.team.id} className={`border-t border-white/5 ${i<2?"bg-yellow-400/[0.04]":""}`}><td className="px-3 py-3 font-bold">{i+1}{i<2?" ★":""}</td><td className="px-3 py-3"><div className="flex items-center gap-2"><img src={r.team.logoPath || "/team-logos/default.png"} alt="" className="h-7 w-7 object-contain" onError={e=>{e.currentTarget.style.display="none"}}/><span className="whitespace-nowrap font-semibold">{r.team.teamName}</span></div></td><td className="px-3 py-3">{r.played}</td><td className="px-3 py-3">{r.wins}</td><td className="px-3 py-3">{r.draws}</td><td className="px-3 py-3">{r.losses}</td><td className="px-3 py-3">{r.goalsFor}</td><td className="px-3 py-3">{r.goalsAgainst}</td><td className="px-3 py-3">{r.goalDifference>0?`+${r.goalDifference}`:r.goalDifference}</td><td className="px-3 py-3 font-black text-yellow-300">{r.points}</td></tr>)}</tbody>
      </table>
    </div>
  </section>;
}
