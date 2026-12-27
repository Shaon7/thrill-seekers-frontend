"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Navbar from "../../../components/Navbar";

const API="https://thrill-seekers-backend-production.up.railway.app";
type Team={id:number;teamName:string;slug?:string;logoPath?:string};
type Game={homePlayer:string;awayPlayer:string;result:"PENDING"|"HOME_WIN"|"AWAY_WIN"|"DRAW";homeScore:number|null;awayScore:number|null};
type Fixture={id:number;fixtureNumber:number;round:number;fixtureDate:string|null;homeTeam:Team;awayTeam:Team;homeSquad:string[];awaySquad:string[];homeSquadSubmitted:boolean;awaySquadSubmitted:boolean;games:Game[];matchOpen:boolean;matchmakingSaved:boolean;matchmakingPublished:boolean;status:string;manOfTheMatch:string|null};
export default function PlayerMatchDetails(){
 const params=useParams();const id=String(params.id||"");const [fixture,setFixture]=useState<Fixture|null>(null),[loading,setLoading]=useState(true),[notice,setNotice]=useState("");
 async function load(){const r=await fetch(API+"/tournament",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.message||"Match data unavailable.");const f=(d.fixtures||[]).find((x:Fixture)=>String(x.id)===id);if(!f)throw new Error("Fixture not found.");setFixture(f);setLoading(false);}
 useEffect(()=>{load().catch(e=>{setNotice(e.message||"Load failed");setLoading(false);});const refresh=window.setInterval(()=>{load().catch(e=>setNotice(e.message||"Refresh failed"));},10000);return()=>window.clearInterval(refresh);},[id]);
 const hw=fixture?.games?.filter(g=>g.result==="HOME_WIN").length||0,aw=fixture?.games?.filter(g=>g.result==="AWAY_WIN").length||0;
 async function downloadResultPoster() {
  if (!fixture) return;

  const width = 1800;
  const headerH = 290;
  const teamCardY = headerH - 12;
  const teamCardH = 164;
  const listStartY = teamCardY + teamCardH + 26;
  const rowH = 128;
  const rowGap = 14;
  const footerH = 96;
  const height = listStartY + 7 * (rowH + rowGap) + footerH;

  const fontSans = '"Inter", "Segoe UI", "Noto Sans Bengali", Arial, sans-serif';

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    setNotice("Image export is not supported.");
    return;
  }

  const drawRoundedRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  };

  // Base background
  ctx.fillStyle = "#070b16";
  ctx.fillRect(0, 0, width, height);

  // Header gradient + diagonal esports stripes
  const grad = ctx.createLinearGradient(0, 0, width, headerH + 60);
  grad.addColorStop(0, "#17294a");
  grad.addColorStop(0.55, "#0d1628");
  grad.addColorStop(1, "#2a1b12");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, headerH + 60);

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
  ctx.lineWidth = 10;
  for (let x = -height; x < width + height; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.45, height);
    ctx.stroke();
  }
  ctx.restore();

  // Left gold accent bar
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 0, 14, height);

  // Tournament Title (kept as previous)
  ctx.fillStyle = "#facc15";
  ctx.font = `700 32px ${fontSans}`;
  ctx.fillText("THRILL SEEKERS • eFOOTBALL", 80, 66);

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 62px ${fontSans}`;
  ctx.fillText("THS INTRA BID TOURNAMENT", 80, 142);

  ctx.fillStyle = "#93c5fd";
  ctx.font = `700 28px ${fontSans}`;
  ctx.fillText(
    `FIXTURE ${fixture.fixtureNumber} • ${fixture.fixtureDate || "DATE TBA"} • FINAL RESULT`,
    80,
    210
  );

  // Load team logos with fallback paths
  const loadLogo = async (team: Team): Promise<HTMLImageElement | null> => {
    const slug =
      team.slug ||
      team.teamName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const paths = [
      team.logoPath,
      `/team-logos/${slug}.jpg`,
      `/team-logos/${slug}.png`,
      `/team-logos/${slug}.jpeg`,
    ].filter((path): path is string => Boolean(path));

    for (const originalPath of [...new Set(paths)]) {
      const path = originalPath.startsWith("/")
        ? originalPath
        : `/${originalPath}`;

      const img = new Image();
      const loaded = await new Promise<boolean>((resolve) => {
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = path;
      });

      if (loaded) {
        try {
          await img.decode();
        } catch {
          // Continue with the loaded image.
        }
        return img;
      }
    }

    console.error("Team logo could not be loaded:", team.teamName, paths);
    return null;
  };

  const [homeLogo, awayLogo] = await Promise.all([
    loadLogo(fixture.homeTeam),
    loadLogo(fixture.awayTeam),
  ]);

  // Team scorecard card
  drawRoundedRect(70, teamCardY, width - 140, teamCardH, 28);
  ctx.fillStyle = "#101b2e";
  ctx.fill();
  ctx.strokeStyle = "#263956";
  ctx.lineWidth = 3;
  ctx.stroke();

  const drawLogoCircle = (
    img: HTMLImageElement | null,
    cx: number,
    cy: number,
    radius: number,
    ringColor: string
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#080e1a";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = ringColor;
    ctx.stroke();
    ctx.clip();

    if (img) {
      const size = radius * 1.75;
      const scale = Math.min(size / img.width, size / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    }
    ctx.restore();
  };

  drawLogoCircle(homeLogo, 148, teamCardY + teamCardH / 2, 52, "#38bdf8");
  drawLogoCircle(awayLogo, width - 148, teamCardY + teamCardH / 2, 52, "#facc15");

  // Home / Away labels + names
  ctx.fillStyle = "#60a5fa";
  ctx.font = `700 18px ${fontSans}`;
  ctx.fillText("HOME", 224, teamCardY + 46);

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 38px ${fontSans}`;
  ctx.fillText(fixture.homeTeam.teamName, 224, teamCardY + 106, 470);

  ctx.textAlign = "right";
  ctx.fillStyle = "#f87171";
  ctx.font = `700 18px ${fontSans}`;
  ctx.fillText("AWAY", width - 224, teamCardY + 46);

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 38px ${fontSans}`;
  ctx.fillText(fixture.awayTeam.teamName, width - 224, teamCardY + 106, 470);

  // Overall score (green on winning side)
  ctx.textAlign = "center";
  ctx.font = `900 74px ${fontSans}`;
  const scoreY = teamCardY + 108;

  ctx.fillStyle = homeWins > awayWins ? "#10b981" : "#f8fafc";
  ctx.fillText(String(homeWins), width / 2 - 115, scoreY);

  ctx.fillStyle = "#475569";
  ctx.fillText(":", width / 2, scoreY - 4);

  ctx.fillStyle = awayWins > homeWins ? "#10b981" : "#f8fafc";
  ctx.fillText(String(awayWins), width / 2 + 115, scoreY);
  ctx.textAlign = "left";

  // Match rows (reference pill style + special MOTM highlight)
  for (let i = 0; i < 7; i++) {
    const g = fixture.games[i];
    const y = listStartY + i * (rowH + rowGap);
    const x = 70;
    const w = width - 140;
    const radius = rowH / 2;

    const homeScore = g?.homeScore ?? 0;
    const awayScore = g?.awayScore ?? 0;
    const isPending = !g || g.result === "PENDING";
    const homeWon = !isPending && homeScore > awayScore;
    const awayWon = !isPending && awayScore > homeScore;

    const isMotm =
      Boolean(fixture.manOfTheMatch) &&
      (g?.homePlayer === fixture.manOfTheMatch || g?.awayPlayer === fixture.manOfTheMatch);

    // Row pill fill
    const rowGrad = ctx.createLinearGradient(x, y, x + w, y);
    if (isMotm) {
      rowGrad.addColorStop(0, "#2d2107");
      rowGrad.addColorStop(0.5, "#19181f");
      rowGrad.addColorStop(1, "#2d2107");
    } else {
      rowGrad.addColorStop(0, homeWon ? "#0d2926" : "#111b2b");
      rowGrad.addColorStop(0.5, "#0c1422");
      rowGrad.addColorStop(1, awayWon ? "#0d2926" : "#111b2b");
    }

    ctx.save();
    if (isMotm) {
      ctx.shadowColor = "rgba(250, 204, 21, 0.35)";
      ctx.shadowBlur = 22;
    }
    drawRoundedRect(x, y, w, rowH, radius);
    ctx.fillStyle = rowGrad;
    ctx.fill();
    ctx.restore();

    // Row border
    drawRoundedRect(x, y, w, rowH, radius);
    ctx.strokeStyle = isMotm ? "#facc15" : "rgba(148, 163, 184, 0.18)";
    ctx.lineWidth = isMotm ? 3.5 : 1.5;
    ctx.stroke();

    // Left circular match badge
    const badgeR = 42;
    const leftCx = x + 68;
    const cy = y + rowH / 2;

    ctx.beginPath();
    ctx.arc(leftCx, cy, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = isMotm ? "#facc15" : "#18263d";
    ctx.fill();
    ctx.fillStyle = isMotm ? "#090d16" : "#93c5fd";
    ctx.font = `900 28px ${fontSans}`;
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), leftCx, cy + 10);
    ctx.textAlign = "left";

    // Home player name
    const homeIsMotm = Boolean(fixture.manOfTheMatch) && g?.homePlayer === fixture.manOfTheMatch;
    const awayIsMotm = Boolean(fixture.manOfTheMatch) && g?.awayPlayer === fixture.manOfTheMatch;

    ctx.fillStyle = homeIsMotm ? "#fde047" : "#f1f5f9";
    ctx.font = `800 34px ${fontSans}`;
    ctx.fillText(g?.homePlayer || "Home player", x + 132, cy + 11, 530);

    // Center scoreline
    ctx.textAlign = "center";
    if (isPending) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = `900 38px ${fontSans}`;
      ctx.fillText("VS", width / 2, cy + 12);
    } else {
      ctx.font = `900 54px ${fontSans}`;
      ctx.fillStyle = homeWon ? "#10b981" : "#f8fafc";
      ctx.fillText(String(homeScore), width / 2 - 88, cy + 18);

      ctx.fillStyle = "#64748b";
      ctx.fillText("-", width / 2, cy + 15);

      ctx.fillStyle = awayWon ? "#10b981" : "#f8fafc";
      ctx.fillText(String(awayScore), width / 2 + 88, cy + 18);
    }

    // Special MOTM pill centered near top edge of the row
    if (isMotm) {
      const tagW = 148;
      const tagH = 26;
      drawRoundedRect(width / 2 - tagW / 2, y + 8, tagW, tagH, 13);
      ctx.fillStyle = "#facc15";
      ctx.fill();
      ctx.fillStyle = "#090d16";
      ctx.font = `900 15px ${fontSans}`;
      ctx.fillText("★ MOTM ★", width / 2, y + 26);
    }

    // Away player name (full right-side width up to pill padding)
    ctx.textAlign = "right";
    ctx.fillStyle = awayIsMotm ? "#fde047" : "#f1f5f9";
    ctx.font = `800 34px ${fontSans}`;
    ctx.fillText(g?.awayPlayer || "Away player", x + w - 54, cy + 11, 560);
    ctx.textAlign = "left";
  }

  // Footer
  const footerY = listStartY + 7 * (rowH + rowGap) + 12;
  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText(
    "THS INTRA BID TOURNAMENT • OFFICIAL MATCH RESULT",
    80,
    footerY + 34
  );

  if (fixture.manOfTheMatch) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#facc15";
    ctx.font = `800 22px ${fontSans}`;
    ctx.fillText(`MAN OF THE MATCH: ${fixture.manOfTheMatch}`, width - 80, footerY + 34);
    ctx.textAlign = "left";
  }

  // Download PNG
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );

  if (!blob) {
    setNotice("PNG image export failed.");
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ths-tournament-fixture-${fixture.fixtureNumber}-result.png`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

 return <main className="min-h-screen bg-[#070a11] text-white"><Navbar/><div className="mx-auto max-w-4xl px-4 py-8"><Link href="/tournament-player" className="text-sm text-yellow-300">← Back to Tournament</Link>{loading?<p className="py-12 text-slate-400">Loading match details…</p>:!fixture?<p className="py-8 text-red-300">{notice||"Match unavailable"}</p>:<><header className="my-6 rounded-3xl border border-emerald-400/20 bg-gradient-to-r from-[#102238] to-[#0b111d] p-6"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-black tracking-widest text-emerald-300">MATCH DETAILS • FIXTURE {fixture.fixtureNumber}</p><span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-black text-emerald-200">{fixture.status==="COMPLETED"?"RESULT FINAL":fixture.games.some(g=>g.result!=="PENDING")?"LIVE RESULT • "+fixture.games.filter(g=>g.result!=="PENDING").length+"/7":fixture.matchmakingPublished?"MATCHUPS PUBLISHED":"SQUAD SUBMISSION OPEN"}</span></div><h1 className="mt-3 text-2xl font-black sm:text-3xl">{fixture.homeTeam.teamName} <span className="text-yellow-300">VS</span> {fixture.awayTeam.teamName}</h1><p className="mt-2 text-sm text-slate-400">{fixture.fixtureDate||"Date TBA"} • Fixture {fixture.fixtureNumber}</p></header>{!fixture.matchmakingPublished&&fixture.status!=="COMPLETED"?<section className="rounded-2xl border border-white/10 bg-[#0c111c] p-5"><h2 className="text-lg font-black">Matchups not published yet</h2><p className="mt-2 text-sm text-slate-400">Your match is live. SuperAdmin will publish the seven player pairings after saving the matchmaking.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-blue-400/[.05] p-4"><p className="font-bold text-blue-200">{fixture.homeTeam.teamName}</p><p className="mt-1 text-xs text-slate-400">{fixture.homeSquadSubmitted?"Squad submitted":"Squad pending"}</p></div><div className="rounded-xl bg-red-400/[.05] p-4"><p className="font-bold text-red-200">{fixture.awayTeam.teamName}</p><p className="mt-1 text-xs text-slate-400">{fixture.awaySquadSubmitted?"Squad submitted":"Squad pending"}</p></div></div><Link href={`/tournament-player/match/${fixture.id}/squad`} className="mt-4 inline-flex rounded-xl bg-emerald-400 px-5 py-3 text-sm font-black text-black">Submit / Update My Squad</Link></section>:<><section className="mb-5 rounded-2xl border border-yellow-400/20 bg-yellow-400/[.05] p-5"><p className="text-xs font-black tracking-widest text-yellow-200">TEAM RESULT</p><div className="mt-2 flex items-center justify-center gap-8 text-center"><div className="flex-1"><p className="text-sm">{fixture.homeTeam.teamName}</p><p className="text-4xl font-black text-blue-300">{hw}</p></div><p className="text-xs text-slate-500">WINS</p><div className="flex-1"><p className="text-sm">{fixture.awayTeam.teamName}</p><p className="text-4xl font-black text-red-300">{aw}</p></div></div>{fixture.status==="COMPLETED"?<p className="mt-3 text-center text-sm font-bold text-emerald-200">{hw>aw?fixture.homeTeam.teamName+" won the fixture":aw>hw?fixture.awayTeam.teamName+" won the fixture":"Fixture drawn"}</p>:<p className="mt-3 text-center text-xs text-slate-400">{fixture.games.filter(g=>g.result!=="PENDING").length? "Live results • "+fixture.games.filter(g=>g.result!=="PENDING").length+"/7 games recorded • More results will appear as SuperAdmin saves them":"Matchups published • Waiting for the first result"}</p>}</section><section className="space-y-3"><h2 className="text-xl font-black">Published 7-v-7 Matchups</h2>{fixture.games.map((g,i)=><article key={i} className="grid grid-cols-[60px_1fr_auto_1fr] items-center gap-3 rounded-2xl border border-white/10 bg-[#101827] p-4"><span className="text-xs font-black text-yellow-300">GAME {i+1}</span><span className="text-sm font-semibold text-blue-100">{g.homePlayer}</span><span className="rounded-lg bg-black px-3 py-2 text-sm font-black text-white">{g.result!=="PENDING"?(g.homeScore??0)+" - "+(g.awayScore??0):"VS"}</span><span className="text-right text-sm font-semibold text-red-100">{g.awayPlayer}</span></article>)}</section>{fixture.manOfTheMatch?<p className="mt-4 rounded-xl border border-yellow-400/20 bg-yellow-400/[.05] p-4 text-sm text-yellow-200">★ Player of the Match: {fixture.manOfTheMatch}</p>:null}<button type="button" onClick={downloadResultPoster} disabled={!fixture.games.some(g=>g.result!=="PENDING")} className="mt-5 w-full rounded-xl border border-yellow-400/40 bg-yellow-400/[.05] px-5 py-3 text-sm font-black text-yellow-200 disabled:opacity-50">Download Match Result Poster (PNG)</button></>}</>}</div></main>;
}
