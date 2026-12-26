"use client";

import { useEffect, useState } from "react";

const API = "https://thrill-seekers-backend-production.up.railway.app";
type Row = { team: { id: number; teamName: string; logoPath?: string; slug?: string }; played: number; wins: number; draws: number; losses: number; points: number; goalsFor: number; goalsAgainst: number; goalDifference: number };\n\nconst teamLogo = (team: Row["team"]) => {\n  const name = team.teamName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");\n  const slug = team.slug || ({ "inferno-vii": "inferno-vii", "deadly-sins": "deadly-sins", "undisputed-ultras": "undisputed-ultras", "tarek-tia-fc": "tarek-tia-fc", "presidents-parameters": "presidents-parameters" } as Record<string,string>)[name] || name;\n  return `/team-logos/${slug}.jpg`;\n};

export default function TournamentStandings() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch(`${API}/tournament`, { cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject()).then(d => setRows(d.standings || [])).catch(() => setRows([])).finally(() => setLoading(false)); }, []);
  return <section className="mb-8 overflow-hidden rounded-2xl border border-yellow-400/20 bg-zinc-950 p-4 text-white sm:p-6"><div className="mb-4"><p className="text-xs font-bold tracking-[.18em] text-yellow-400">THRILL SEEKERS</p><h2 className="mt-1 text-2xl font-black sm:text-3xl">Tournament League Table</h2><p className="mt-2 text-sm text-zinc-400">Top 2 teams qualify for the Final</p></div>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-white/5 text-xs uppercase tracking-wide text-zinc-400"><tr>{["#","Team","MP","W","D","L","GF","GA","GD","Pts"].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
        <tbody>{loading ? <tr><td colSpan={10} className="px-4 py-6 text-center text-zinc-400">Loading tournament table…</td></tr> : rows.map((r,i)=><tr key={r.team.id} className={`border-t border-white/5 ${i<2?"bg-blue-950/35":""}`}><td className="px-3 py-3 font-bold"><div className={`-ml-3 border-l-4 pl-2 ${i<2?"border-blue-500 text-blue-300":"border-transparent"}`}>{i+1}</div></td><td className="px-3 py-3"><div className="flex items-center gap-2"><img src={teamLogo(r.team)} alt="" className="h-9 w-9 object-contain" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src="/team-logos/inferno-vii.jpg";}}/><span className="whitespace-nowrap font-semibold">{r.team.teamName}</span></div></td><td className="px-3 py-3">{r.played}</td><td className="px-3 py-3">{r.wins}</td><td className="px-3 py-3">{r.draws}</td><td className="px-3 py-3">{r.losses}</td><td className="px-3 py-3">{r.goalsFor}</td><td className="px-3 py-3">{r.goalsAgainst}</td><td className="px-3 py-3">{r.goalDifference>0?`+${r.goalDifference}`:r.goalDifference}</td><td className="px-3 py-3 font-black text-yellow-300">{r.points}</td></tr>)}</tbody>
      </table>
    </div>
  </section>;
}
