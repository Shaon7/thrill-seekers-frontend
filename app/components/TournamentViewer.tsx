"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "./Navbar";

const API = "https://thrill-seekers-backend-production.up.railway.app";

type Team = { id: number; teamName: string; slug: string; logoPath: string; roster: string[] };
type Game = { homePlayer?: string; awayPlayer?: string; result: "HOME_WIN" | "AWAY_WIN" | "DRAW" | "PENDING"; homeScore?: number | null; awayScore?: number | null };
type Fixture = {
  id: number; fixtureNumber: number; round: number; fixtureDate: string | null; fixtureTime?: string | null;
  isFinal: boolean; homeTeamId: number; awayTeamId: number; homeTeam: Team; awayTeam: Team;
  games: Game[]; status: string; matchOpen?: boolean; matchmakingSaved?: boolean; matchmakingPublished?: boolean; homeSquadSubmitted?: boolean; awaySquadSubmitted?: boolean; homeSquad?: string[]; awaySquad?: string[]; manOfTheMatch?: string | null;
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

  return (
    <article className="h-full min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#142039] to-[#090d16] p-4 transition hover:border-yellow-400/30">
      <div className="mb-4 flex items-center justify-between gap-3 text-xs text-slate-400">
        <span className="font-bold tracking-wider">FIXTURE {fixture.fixtureNumber}</span>
        <span className="shrink-0 rounded-full border border-white/10 px-3 py-1">{fixture.fixtureDate || "DATE TBA"}</span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-400/5 p-2 sm:h-16 sm:w-16">
            <img src={teamLogo(fixture.homeTeam)} alt={fixture.homeTeam.teamName} className="h-full w-full object-contain" onError={(event) => { event.currentTarget.src = "/team-logos/" + fixture.homeTeam.slug + ".png"; }} />
          </div>
          <span className="text-[10px] font-black tracking-[.2em] text-blue-300">HOME</span>
          <span className="w-full break-words text-center text-xs font-bold leading-snug text-white sm:text-sm">{fixture.homeTeam.teamName}</span>
        </div>
        <div className="min-w-[54px] px-1 text-center">
          <p className="text-[10px] font-bold tracking-widest text-zinc-500">{complete ? "RESULT" : "VS"}</p>
          <p className="mt-1 whitespace-nowrap text-xl font-black text-yellow-300 sm:text-2xl">{complete ? homeWins + " - " + awayWins : "VS"}</p>
        </div>
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-400/20 bg-red-400/5 p-2 sm:h-16 sm:w-16">
            <img src={teamLogo(fixture.awayTeam)} alt={fixture.awayTeam.teamName} className="h-full w-full object-contain" onError={(event) => { event.currentTarget.src = "/team-logos/" + fixture.awayTeam.slug + ".png"; }} />
          </div>
          <span className="text-[10px] font-black tracking-[.2em] text-red-300">AWAY</span>
          <span className="w-full break-words text-center text-xs font-bold leading-snug text-white sm:text-sm">{fixture.awayTeam.teamName}</span>
        </div>
      </div>
      {fixture.manOfTheMatch ? <p className="mt-4 border-t border-white/10 pt-3 text-center text-xs font-semibold text-yellow-300">★ Player of the Match: {fixture.manOfTheMatch}</p> : null}
      <div className="mt-3 flex justify-center">
        <span className={"rounded-full px-3 py-1 text-[10px] font-bold tracking-wider " + (complete ? "bg-emerald-400/10 text-emerald-300" : "bg-white/5 text-zinc-400")}>{complete ? "COMPLETED" : "UPCOMING"}</span>
      </div>
    </article>
  );
}

function SquadSubmission({ fixture, token, onSubmitted }: { fixture: Fixture; token: string; onSubmitted: () => void }) {
  const [teamId, setTeamId] = useState(String(fixture.homeTeamId));
  const [players, setPlayers] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const currentSquad = Number(teamId) === fixture.homeTeamId ? fixture.homeSquad || [] : fixture.awaySquad || [];
  async function submit() {
    const list = players.split(/\\r?\\n|,/).map(name => name.trim()).filter(Boolean);
    if (!list.length) { setNotice("Enter player names, one per line."); return; }
    setBusy(true); setNotice("");
    try {
      const response = await fetch(API + `/tournament/fixtures/${fixture.id}/squad`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ teamId: Number(teamId), players: list }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Squad submission failed.");
      setNotice("Squad submitted successfully."); setPlayers(""); onSubmitted();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Squad submission failed."); }
    finally { setBusy(false); }
  }
  return <div className="mt-3 rounded-xl border border-emerald-400/20 bg-emerald-400/[.04] p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-black text-emerald-200">SQUAD SUBMISSION OPEN</p><span className="rounded-full bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-300">{currentSquad.length ? "SQUAD RECEIVED" : "AWAITING SQUAD"}</span></div>
    {currentSquad.length ? <p className="mb-3 text-xs text-slate-400">Current submitted squad: {currentSquad.join(", ")}</p> : null}
    <label className="mb-2 block text-xs font-semibold text-slate-300">Submit for team
      <select value={teamId} onChange={e => setTeamId(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#080d16] p-2 text-sm"><option value={fixture.homeTeamId}>{fixture.homeTeam.teamName} (Home)</option><option value={fixture.awayTeamId}>{fixture.awayTeam.teamName} (Away)</option></select>
    </label>
    <textarea value={players} onChange={e => setPlayers(e.target.value)} rows={5} placeholder="Enter squad player names, one per line (up to 10)." className="w-full rounded-lg border border-white/10 bg-[#080d16] p-3 text-sm text-white placeholder:text-slate-500" />
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] text-slate-500">Players or captains can submit. You can resubmit while the match is open.</p><button type="button" disabled={busy || !token} onClick={submit} className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-black text-black disabled:opacity-50">{busy ? "Submitting…" : "Submit Squad"}</button></div>
    {notice ? <p className="mt-2 text-xs text-emerald-200">{notice}</p> : null}
  </div>;
}

function MatchdayGroup({ matchday, fixtures, audience, token, onSubmitted }: { matchday: number; fixtures: Fixture[]; audience: "public" | "player"; token: string; onSubmitted: () => void }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-yellow-400/20 bg-[#101a2c] p-3 sm:p-4">
      <div className="mb-3 flex items-center gap-3 rounded-xl border border-yellow-400/20 bg-yellow-400/[.07] px-4 py-3">
        <span className="rounded-lg bg-yellow-400 px-2.5 py-1 text-xs font-black text-black">{String(matchday).padStart(2, "0")}</span>
        <h3 className="text-sm font-black tracking-[.16em] text-yellow-200 sm:text-base">MATCHDAY {matchday}</h3>
        <span className="ml-auto text-[10px] font-semibold text-slate-400">{fixtures.length} {fixtures.length === 1 ? "FIXTURE" : "FIXTURES"}</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {fixtures.map((fixture) => <div key={fixture.id}><FixtureCard fixture={fixture} />{audience === "player" ? <Link href={`/tournament-player/match/${fixture.id}`} className="mt-2 block rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-center text-xs font-bold text-yellow-200 transition hover:border-yellow-400/30">View Match Details / Matchups / Result</Link> : null}</div>)}
      </div>
    </section>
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
            <p className="text-[10px] font-black tracking-[.25em] text-yellow-300">TEAM {String(index + 1).padStart(2, "0")}</p>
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
  const [token, setToken] = useState("");
  const loadTournament = () => fetch(API + "/tournament", { cache: "no-store" }).then(response => { if (!response.ok) throw new Error("Tournament details are unavailable right now."); return response.json(); }).then(data => { setTeams(data.teams || []); setFixtures(data.fixtures || []); setStandings(data.standings || []); });

  useEffect(() => {
    if (audience === "player") setToken(localStorage.getItem("access_token") || "");
    loadTournament().catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load tournament data.")).finally(() => setLoading(false));
  }, [audience]);

  const leagueFixtures = fixtures.filter((fixture) => !fixture.isFinal);
  const finalFixtures = fixtures.filter((fixture) => fixture.isFinal);

  const downloadFixtures = async () => {
    if (!leagueFixtures.length) return;
    const width = 2400;
    const headerH = 300;
    const dayH = 220;
    const footerH = 100;
    const cardH = 160;
    const height = headerH + 10 * dayH + footerH;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#070b16";
    ctx.fillRect(0, 0, width, height);
    const gradient = ctx.createLinearGradient(0, 0, width, headerH);
    gradient.addColorStop(0, "#17294a");
    gradient.addColorStop(1, "#080d19");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, headerH);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 0, 14, height);
    ctx.fillStyle = "#facc15";
    ctx.font = "bold 42px Arial";
    ctx.fillText("THRILL SEEKERS • eFOOTBALL", 90, 75);
    ctx.fillStyle = "#fff";
    ctx.font = "900 78px Arial";
    ctx.fillText("THS INTRA BID TOURNAMENT", 90, 165);
    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 36px Arial";
    ctx.fillText("DOUBLE ROUND ROBIN  |  5 TEAMS  |  20 FIXTURES", 90, 235);

    const logoCache = new Map<number, HTMLImageElement | null>();
    await Promise.all(teams.map((team) => new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => { logoCache.set(team.id, img); resolve(); };
      img.onerror = () => { logoCache.set(team.id, null); resolve(); };
      img.src = teamLogo(team);
    })));

    const drawFixture = (fixture: Fixture, x: number, y: number, w: number, shade: string) => {
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, cardH);
      ctx.strokeStyle = "#263956";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, cardH);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 24px Arial";
      ctx.fillText("FIXTURE " + fixture.fixtureNumber, x + 24, y + 34);
      ctx.fillStyle = "#facc15";
      ctx.textAlign = "right";
      ctx.fillText("DATE: " + (fixture.fixtureDate || "TBA"), x + w - 24, y + 34);
      ctx.textAlign = "left";

      const size = 76;
      const logoY = y + 50;
      const leftLogoX = x + 26;
      const rightLogoX = x + w - 26 - size;
      const homeLogo = logoCache.get(fixture.homeTeam.id);
      const awayLogo = logoCache.get(fixture.awayTeam.id);
      if (homeLogo) ctx.drawImage(homeLogo, leftLogoX, logoY, size, size);
      if (awayLogo) ctx.drawImage(awayLogo, rightLogoX, logoY, size, size);

      const homeTextX = leftLogoX + size + 18;
      const awayTextX = rightLogoX - 18;
      const centerX = x + w / 2;
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 30px Arial";
      ctx.textAlign = "left";
      ctx.fillText(fixture.homeTeam.teamName, homeTextX, logoY + 45, Math.max(120, centerX - homeTextX - 100));
      ctx.textAlign = "right";
      ctx.fillText(fixture.awayTeam.teamName, awayTextX, logoY + 45, Math.max(120, awayTextX - centerX - 100));

      ctx.fillStyle = "#facc15";
      ctx.font = "900 36px Arial";
      ctx.textAlign = "center";
      ctx.fillText("VS", centerX, logoY + 48);
      ctx.textAlign = "left";

    };

    for (let matchday = 1; matchday <= 10; matchday++) {
      const y = headerH + (matchday - 1) * dayH;
      const dayShade = matchday % 2 === 0 ? "#17283f" : "#122137";
      ctx.fillStyle = dayShade;
      ctx.fillRect(70, y, width - 140, dayH);

      ctx.fillStyle = "#facc15";
      ctx.font = "bold 26px Arial";
      ctx.fillText("MATCHDAY " + matchday, 92, y + 31);

      const dayFixtures = leagueFixtures
        .filter((fixture) => (fixture.round === 1
          ? Math.ceil(fixture.fixtureNumber / 2)
          : 5 + Math.ceil((fixture.fixtureNumber - 10) / 2)) === matchday)
        .sort((a, b) => a.fixtureNumber - b.fixtureNumber);

      const cardY = y + 42;
      const cardW = (width - 180) / 2;
      dayFixtures.slice(0, 2).forEach((fixture, index) => {
        drawFixture(fixture, 70 + index * (cardW + 40), cardY, cardW, matchday % 2 === 0 ? "#101d30" : "#0d192b");
      });
      if (!dayFixtures.length) {
        ctx.fillStyle = "#64748b";
        ctx.font = "24px Arial";
        ctx.fillText("Fixture details unavailable", 100, y + 130);
      }
    }

    ctx.fillStyle = "#64748b";
    ctx.font = "22px Arial";
    ctx.fillText("All dates TBA until officially announced • THS INTRA BID TOURNAMENT", 90, height - 38);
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

        {audience === "player" ? <section className="mb-8 rounded-3xl border border-emerald-400/20 bg-[#0c111c] p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-black tracking-widest text-emerald-300">LIVE MATCH CENTER</p><h2 className="mt-1 text-2xl font-black sm:text-3xl">Live Matches</h2><p className="mt-2 text-sm text-slate-400">Two fixtures can run at once. Open a match to see its status, published matchups and results.</p></div><span className="rounded-full bg-emerald-400/10 px-4 py-2 text-xs font-black text-emerald-200">{fixtures.filter(f=>f.matchOpen&&f.status!=="COMPLETED").length} LIVE</span></div>
          {fixtures.filter(f=>f.matchOpen&&f.status!=="COMPLETED").length ? <div className="grid gap-4 lg:grid-cols-2">{fixtures.filter(f=>f.matchOpen&&f.status!=="COMPLETED").map(fixture=><article key={fixture.id} className="rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-[#102238] to-[#090d16] p-4"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-black tracking-widest text-emerald-300">LIVE • FIXTURE {fixture.fixtureNumber}</span><span className="text-xs text-slate-400">{fixture.fixtureDate||"DATE TBA"}</span></div><div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2"><div className="text-center"><img src={teamLogo(fixture.homeTeam)} alt="" className="mx-auto h-14 w-14 object-contain"/><p className="mt-2 text-xs font-bold">{fixture.homeTeam.teamName}</p><p className="mt-1 text-[10px] text-blue-300">{fixture.homeSquadSubmitted?"Squad submitted":"Awaiting squad"}</p></div><span className="font-black text-yellow-300">VS</span><div className="text-center"><img src={teamLogo(fixture.awayTeam)} alt="" className="mx-auto h-14 w-14 object-contain"/><p className="mt-2 text-xs font-bold">{fixture.awayTeam.teamName}</p><p className="mt-1 text-[10px] text-red-300">{fixture.awaySquadSubmitted?"Squad submitted":"Awaiting squad"}</p></div></div><div className="mt-4 grid grid-cols-2 gap-2"><Link href={`/tournament-player/match/${fixture.id}/squad`} className="rounded-xl bg-emerald-400 px-3 py-3 text-center text-xs font-black text-black">{fixture.matchmakingSaved?"Squad Submission Closed":"Submit Squad"}</Link><Link href={`/tournament-player/match/${fixture.id}`} className="rounded-xl border border-white/15 px-3 py-3 text-center text-xs font-bold text-white">Match Details</Link></div><p className="mt-3 text-center text-[10px] text-slate-500">{fixture.matchmakingPublished?"Matchups published • Click details to see player pairings":"Matchups will appear after SuperAdmin kickoff"}</p></article>)}</div> : <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center"><p className="font-semibold text-slate-400">No live fixtures at the moment</p><p className="mt-1 text-xs text-slate-600">SuperAdmin will open match submission when a fixture starts.</p></div>}
        </section> : null}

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
          {loading ? <p className="text-slate-400">Loading fixtures…</p> : leagueFixtures.length ? <div className="space-y-5">{Array.from({ length: 10 }, (_, index) => index + 1).map((matchday) => {
            const dayFixtures = leagueFixtures.filter((fixture) => (fixture.round === 1
              ? Math.ceil(fixture.fixtureNumber / 2)
              : 5 + Math.ceil((fixture.fixtureNumber - 10) / 2)) === matchday).sort((a, b) => a.fixtureNumber - b.fixtureNumber);
            return dayFixtures.length ? <MatchdayGroup key={matchday} matchday={matchday} fixtures={dayFixtures} audience={audience} token={token} onSubmitted={() => loadTournament().catch(() => setError("Could not refresh tournament data."))} /> : null;
          })}</div> : <p className="text-slate-400">Fixture schedule is coming soon.</p>}
        </section>

        {finalFixtures.length ? <section className="mb-8 rounded-3xl border border-yellow-400/20 bg-gradient-to-br from-[#211b0c] to-[#0c111c] p-5 sm:p-7">
          <p className="text-xs font-black tracking-widest text-yellow-300">CHAMPIONSHIP DECIDER</p><h2 className="mb-5 mt-1 text-2xl font-black">The Final</h2><div className="grid gap-3 md:grid-cols-2">{finalFixtures.map((fixture) => <FixtureCard key={fixture.id} fixture={fixture} />)}</div>
        </section> : null}

        <footer className="py-8 text-center text-xs text-slate-500">THS INTRA BID TOURNAMENT • Standings, squads and results are displayed from official tournament data.</footer>
      </div>
    </main>
  );
}
