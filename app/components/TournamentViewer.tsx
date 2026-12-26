"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "./Navbar";

const API = "https://thrill-seekers-backend-production.up.railway.app";

type Team = { id: number; teamName: string; slug: string; logoPath: string; roster: string[] };
type Game = { result: "HOME_WIN" | "AWAY_WIN" | "DRAW" | "PENDING"; homeScore?: number | null; awayScore?: number | null };
type Fixture = {
  id: number; fixtureNumber: number; round: number; fixtureDate: string | null;
  isFinal: boolean; homeTeamId: number; awayTeamId: number; homeTeam: Team; awayTeam: Team;
  games: Game[]; status: string; manOfTheMatch?: string | null;
};
type Standing = {
  team: Team; played: number; wins: number; draws: number; losses: number;
  points: number; goalsFor: number; goalsAgainst: number; goalDifference: number;
};

function teamLogo(team: Team) {
  return "/team-logos/" + team.slug + ".jpg";
}

function FixtureCard({ fixture }: { fixture: Fixture }) {
  const homeWins = (fixture.games || []).filter((game) => game.result === "HOME_WIN").length;
  const awayWins = (fixture.games || []).filter((game) => game.result === "AWAY_WIN").length;
  const complete = fixture.status === "COMPLETED";
  const matchday = fixture.round === 1
    ? Math.ceil(fixture.fixtureNumber / 2)
    : 5 + Math.ceil((fixture.fixtureNumber - 10) / 2);

  return (
    <article className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#142039] to-[#090d16] p-4 transition hover:border-yellow-400/30">
      <div className="mb-4 flex items-center justify-between gap-2 text-xs text-slate-400">
        <span>{fixture.isFinal ? "GRAND FINAL" : "MATCHDAY " + matchday + " • FIXTURE " + fixture.fixtureNumber}</span>
        <span className="rounded-full border border-white/10 px-3 py-1">{fixture.fixtureDate || "DATE TBA"}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-400/5 p-2">
            <img src={teamLogo(fixture.homeTeam)} alt={fixture.homeTeam.teamName} className="h-full w-full object-contain" onError={(event) => { event.currentTarget.src = "/team-logos/" + fixture.homeTeam.slug + ".png"; }} />
          </div>
          <span className="text-[10px] font-black tracking-[.2em] text-blue-300">HOME</span>
          <span className="break-words text-sm font-bold text-white">{fixture.homeTeam.teamName}</span>
        </div>
        <div className="px-1 text-center">
          <p className="text-[10px] font-bold tracking-widest text-zinc-500">{complete ? "RESULT" : "VS"}</p>
          <p className="mt-1 text-2xl font-black text-yellow-300">{complete ? homeWins + " - " + awayWins : "VS"}</p>
        </div>
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-red-400/20 bg-red-400/5 p-2">
            <img src={teamLogo(fixture.awayTeam)} alt={fixture.awayTeam.teamName} className="h-full w-full object-contain" onError={(event) => { event.currentTarget.src = "/team-logos/" + fixture.awayTeam.slug + ".png"; }} />
          </div>
          <span className="text-[10px] font-black tracking-[.2em] text-red-300">AWAY</span>
          <span className="break-words text-sm font-bold text-white">{fixture.awayTeam.teamName}</span>
        </div>
      </div>
      {fixture.manOfTheMatch ? <p className="mt-4 border-t border-white/10 pt-3 text-center text-xs font-semibold text-yellow-300">★ Player of the Match: {fixture.manOfTheMatch}</p> : null}
      <div className="mt-3 flex justify-center">
        <span className={"rounded-full px-3 py-1 text-[10px] font-bold tracking-wider " + (complete ? "bg-emerald-400/10 text-emerald-300" : "bg-white/5 text-zinc-400")}>{complete ? "COMPLETED" : "UPCOMING"}</span>
      </div>
    </article>
  );
}

function SquadCard({ team, index }: { team: Team; index: number }) {
  const roster = Array.isArray(team.roster) ? team.roster : [];
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-white/10 bg-[#0d1524] shadow-xl shadow-black/20 transition duration-300 hover:-translate-y-1 hover:border-yellow-400/30">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-yellow-300 to-red-500" />
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl transition group-hover:bg-yellow-400/10" />
      <div className="relative border-b border-white/10 bg-gradient-to-br from-[#172743] to-[#0d1524] p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/30 p-3 shadow-lg">
            <img src={teamLogo(team)} alt={team.teamName + " logo"} className="h-full w-full object-contain" onError={(event) => { event.currentTarget.src = "/team-logos/" + team.slug + ".png"; }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black tracking-[.25em] text-yellow-300">TEAM " + String(index + 1).padStart(2, "0") + "</p>
            <h3 className="mt-1 break-words text-xl font-black leading-tight text-white">{team.teamName}</h3>
            <p className="mt-2 text-xs text-slate-400">{roster.length} / 10 squad players</p>
          </div>
        </div>
      </div>
      <div className="relative p-5">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-xs font-black tracking-[.2em] text-slate-300">OFFICIAL SQUAD</h4>
          <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-bold text-slate-400">{roster.length} PLAYERS</span>
        </div>
        {roster.length ? (
          <ol className="grid gap-2 sm:grid-cols-2">
            {roster.map((rawName, playerIndex) => {
              const captain = /\(C\)\s*$/i.test(rawName);
              const playerName = rawName.replace(/\s*\(C\)\s*$/i, "").trim();
              return (
                <li key={rawName + playerIndex} className={"flex min-w-0 items-center gap-2 rounded-xl border px-3 py-3 " + (captain ? "border-yellow-400/30 bg-yellow-400/[.07]" : "border-white/[.07] bg-black/20")}>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[.06] text-[10px] font-black text-slate-400">{String(playerIndex + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1 break-words text-sm font-semibold text-slate-200">{playerName}</span>
                  {captain ? <span className="rounded-md bg-yellow-400 px-1.5 py-1 text-[9px] font-black text-black">C</span> : null}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 bg-black/20 px-4 py-7 text-center">
            <p className="text-sm font-semibold text-slate-400">Squad not announced yet</p>
            <p className="mt-1 text-xs text-slate-600">Team players will appear here once published.</p>
          </div>
        )}
        <div className="mt-4 flex items-center justify-between border-t border-white/[.07] pt-3 text-[10px] font-bold tracking-wider text-slate-500">
          <span>THRILL SEEKERS</span><span>INTRA BID TOURNAMENT</span>
        </div>
      </div>
    </article>
  );
}

export default function TournamentViewer({ audience = "public" }: { audience?: "public" | "player" }) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(API + "/tournament", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Tournament details are unavailable right now.");
        return response.json();
      })
      .then((data) => {
        setTeams(data.teams || []);
        setFixtures(data.fixtures || []);
        setStandings(data.standings || []);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load tournament data."))
      .finally(() => setLoading(false));
  }, []);

  const leagueFixtures = fixtures.filter((fixture) => !fixture.isFinal);
  const finalFixtures = fixtures.filter((fixture) => fixture.isFinal);

  const downloadFixtures = async () => {
    if (!leagueFixtures.length) return;
    const width = 1800;
    const rowHeight = 190;
    const height = 250 + leagueFixtures.length * rowHeight;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#070b16";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#facc15";
    context.fillRect(0, 0, 12, height);
    context.fillStyle = "#facc15";
    context.font = "bold 30px Arial";
    context.fillText("THRILL SEEKERS • eFOOTBALL", 70, 65);
    context.fillStyle = "#ffffff";
    context.font = "bold 58px Arial";
    context.fillText("THS INTRA BID TOURNAMENT", 70, 135);
    context.fillStyle = "#94a3b8";
    context.font = "24px Arial";
    context.fillText("DOUBLE ROUND ROBIN • 5 TEAMS • 20 FIXTURES", 70, 190);
    leagueFixtures.forEach((fixture, index) => {
      const y = 230 + index * rowHeight;
      context.fillStyle = "#111c30";
      context.fillRect(70, y, width - 140, rowHeight - 12);
      context.fillStyle = "#facc15";
      context.font = "bold 20px Arial";
      context.fillText("FIXTURE " + fixture.fixtureNumber + " • ROUND " + fixture.round, 95, y + 35);
      context.fillStyle = "#ffffff";
      context.font = "bold 30px Arial";
      context.fillText(fixture.homeTeam.teamName + "  VS  " + fixture.awayTeam.teamName, 95, y + 95);
      context.fillStyle = "#94a3b8";
      context.font = "20px Arial";
      context.fillText(fixture.fixtureDate || "DATE TBA", 95, y + 145);
    });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "ths-intra-bid-tournament-fixtures.png";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <main className="min-h-screen bg-[#070a11] text-white">
      {audience === "player" ? <Navbar /> : null}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="relative mb-8 overflow-hidden rounded-3xl border border-yellow-400/20 bg-gradient-to-r from-[#111b32] via-[#0c1424] to-[#152a48] p-6 sm:p-10">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-yellow-400/10 blur-3xl" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[.25em] text-yellow-400">THRILL SEEKERS • eFOOTBALL</p>
              <h1 className="mt-3 text-3xl font-black sm:text-5xl">{audience === "player" ? "PLAYER TOURNAMENT HUB" : "THRILL SEEKERS TOURNAMENT"}</h1>
              <p className="mt-4 text-sm text-slate-300">Double Round Robin • 5 Teams • 20 League Fixtures • 7v7</p>
              <p className="mt-2 text-xs text-slate-400">{audience === "player" ? "Tournament information, squads, standings and match results." : "Official public tournament information, teams and announced squads."}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {audience === "player" ? <Link href="/tournament-details" className="rounded-xl border border-blue-300/30 px-4 py-2 text-sm text-blue-200">Public Page</Link> : null}
              <Link href="/" className="rounded-xl border border-white/15 px-4 py-2 text-sm">Website Home</Link>
            </div>
          </div>
        </header>

        {error ? <p className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">{error}</p> : null}

        <section className="mb-8 rounded-3xl border border-white/10 bg-[#0c111c] p-5 sm:p-7">
          <div className="mb-5">
            <p className="text-xs font-bold tracking-widest text-blue-300">LEAGUE STANDINGS</p>
            <h2 className="mt-1 text-2xl font-black sm:text-3xl">Tournament Table</h2>
            <p className="mt-2 text-sm text-slate-400">Top two teams qualify for the Final. Qualification is confirmed only after the league is completed.</p>
          </div>
          {loading ? <p className="text-slate-400">Loading table…</p> : standings.length === 0 ? <p className="text-slate-400">Standings will appear when tournament data is available.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-xs text-slate-400"><tr>{["Pos", "Team", "MP", "W", "D", "L", "GF", "GA", "GD", "Pts"].map((label) => <th key={label} className="px-3 py-3 text-left">{label}</th>)}</tr></thead>
                <tbody>{standings.map((row, index) => (
                  <tr key={row.team.id} className={index < 2 ? "border-t border-blue-500/30 bg-blue-950/40" : "border-t border-white/5"}>
                    <td className="px-3 py-4 font-bold">{index + 1}</td>
                    <td className="px-3 py-4"><div className="flex items-center gap-3"><img src={teamLogo(row.team)} alt="" className="h-9 w-9 object-contain" onError={(event) => { event.currentTarget.src = "/team-logos/" + row.team.slug + ".png"; }} /><span className="font-semibold">{row.team.teamName}</span></div></td>
                    <td className="px-3 py-4">{row.played}</td><td className="px-3 py-4">{row.wins}</td><td className="px-3 py-4">{row.draws}</td><td className="px-3 py-4">{row.losses}</td><td className="px-3 py-4">{row.goalsFor}</td><td className="px-3 py-4">{row.goalsAgainst}</td><td className="px-3 py-4">{row.goalDifference > 0 ? "+" + row.goalDifference : row.goalDifference}</td><td className="px-3 py-4 font-black text-yellow-300">{row.points}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mb-8 rounded-3xl border border-blue-500/20 bg-[#0c111c] p-5 sm:p-7">
          <p className="text-xs font-bold tracking-widest text-blue-300">CURRENT TABLE LEADERS</p>
          <h2 className="mt-1 text-2xl font-black">Finalist Candidates</h2>
          <p className="mb-5 mt-2 text-sm text-slate-400">(Based on current standings — not confirmed finalists)</p>
          {standings.length >= 2 ? <div className="grid gap-4 sm:grid-cols-2">{standings.slice(0, 2).map((row, index) => (
            <div key={row.team.id} className="flex items-center gap-4 rounded-2xl border border-blue-400/25 bg-blue-950/30 p-5">
              <span className="text-2xl font-black text-blue-300">{index + 1}</span>
              <img src={teamLogo(row.team)} alt="" className="h-14 w-14 object-contain" onError={(event) => { event.currentTarget.src = "/team-logos/" + row.team.slug + ".png"; }} />
              <div><p className="text-xs text-blue-300">CANDIDATE {index + 1}</p><h3 className="text-lg font-black">{row.team.teamName}</h3><p className="text-sm text-slate-400">{row.points} points • {row.played} played</p></div>
            </div>
          ))}</div> : <p className="text-sm text-slate-400">Candidates will appear as standings become available.</p>}
        </section>

        <section className="mb-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-bold tracking-widest text-yellow-300">MEET THE TEAMS</p><h2 className="mt-1 text-2xl font-black sm:text-3xl">Teams & Official Squads</h2><p className="mt-2 text-sm text-slate-400">Explore every team, its badge and announced squad. Captains are marked with a C badge.</p></div>
            <span className="rounded-full border border-yellow-400/20 bg-yellow-400/5 px-4 py-2 text-xs font-bold text-yellow-200">{teams.length} TEAMS</span>
          </div>
          {loading ? <p className="text-slate-400">Loading teams and squads…</p> : teams.length ? <div className="grid gap-5 lg:grid-cols-2">{teams.map((team, index) => <SquadCard key={team.id} team={team} index={index} />)}</div> : <p className="rounded-2xl border border-white/10 bg-[#0c111c] p-5 text-slate-400">Team information will appear here once published.</p>}
        </section>

        <section className="mb-8 rounded-3xl border border-white/10 bg-[#0c111c] p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-xs font-bold tracking-widest text-yellow-300">HOME & AWAY FIXTURES</p><h2 className="mt-1 text-2xl font-black sm:text-3xl">League Fixtures</h2><p className="mt-2 text-sm text-slate-400">Each team plays every other team twice, home and away.</p></div>
            <button type="button" onClick={downloadFixtures} disabled={!leagueFixtures.length} className="rounded-xl bg-yellow-400 px-5 py-3 text-sm font-black text-black disabled:opacity-50">Download Fixtures (PNG)</button>
          </div>
          {loading ? <p className="text-slate-400">Loading fixtures…</p> : leagueFixtures.length ? <div className="grid gap-3 md:grid-cols-2">{leagueFixtures.map((fixture) => <FixtureCard key={fixture.id} fixture={fixture} />)}</div> : <p className="text-slate-400">Fixture schedule is coming soon.</p>}
        </section>

        {finalFixtures.length ? <section className="mb-8 rounded-3xl border border-yellow-400/20 bg-gradient-to-br from-[#211b0c] to-[#0c111c] p-5 sm:p-7">
          <p className="text-xs font-black tracking-widest text-yellow-300">CHAMPIONSHIP DECIDER</p><h2 className="mb-5 mt-1 text-2xl font-black">The Final</h2><div className="grid gap-3 md:grid-cols-2">{finalFixtures.map((fixture) => <FixtureCard key={fixture.id} fixture={fixture} />)}</div>
        </section> : null}

        <footer className="py-8 text-center text-xs text-slate-500">THS INTRA BID TOURNAMENT • Standings, squads and results are displayed from official tournament data.</footer>
      </div>
    </main>
  );
}
