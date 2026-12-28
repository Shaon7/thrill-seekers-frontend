"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Navbar from "../../../components/Navbar";

const API = "https://thrill-seekers-backend-production.up.railway.app";
type Team={id:number;teamName:string;slug?:string;logoPath?:string;roster:string[]};
type Game={homePlayer:string;awayPlayer:string;result:"PENDING"|"HOME_WIN"|"AWAY_WIN"|"DRAW";homeScore:number|null;awayScore:number|null};
type Fixture={id:number;fixtureNumber:number;fixtureDate:string|null;homeTeam:Team;awayTeam:Team;homeSquad:string[];awaySquad:string[];games:Game[];manOfTheMatch:string|null;matchmakingPublished:boolean;status:string};
export default function TournamentResultPage(){
 const params=useParams();const id=String(params.id||"");
 const [fixture,setFixture]=useState<Fixture|null>(null);const [games,setGames]=useState<Game[]>([]);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const [motm,setMotm]=useState("");
 const token=typeof window!=="undefined"?localStorage.getItem("access_token")||"":"";
 async function load(){const r=await fetch(API+"/tournament/admin-data",{cache:"no-store",headers:{Authorization:"Bearer "+token}});const d=await r.json();if(!r.ok)throw new Error(d.message||"Could not load fixture.");const f=(d.fixtures||[]).find((x:Fixture)=>String(x.id)===id);if(!f)throw new Error("Fixture not found.");setFixture(f);setGames(f.games?.length===7?f.games:Array.from({length:7},()=>({homePlayer:"",awayPlayer:"",result:"PENDING",homeScore:null,awayScore:null})));setMotm(f.manOfTheMatch||"");setLoading(false);}
 useEffect(()=>{load().catch(e=>{setNotice(e.message||"Load failed");setLoading(false);});},[id]);
 function update(index:number,key:"homePlayer"|"awayPlayer"|"homeScore"|"awayScore",value:string){setGames(prev=>prev.map((g,i)=>{if(i!==index)return g;const next={...g,[key]:key.endsWith("Score")?(value===""?null:Number(value)):value};const hs=key==="homeScore"?next.homeScore:g.homeScore,as=key==="awayScore"?next.awayScore:g.awayScore;return {...next,result:hs===null||as===null?"PENDING":hs>as?"HOME_WIN":hs<as?"AWAY_WIN":"DRAW"};}));}
 const homeWins=games.filter(g=>g.result==="HOME_WIN").length,awayWins=games.filter(g=>g.result==="AWAY_WIN").length,draws=games.filter(g=>g.result==="DRAW").length;
 const eligiblePlayers=Array.from(new Set(games.filter(g=>g.result!=="PENDING").flatMap(g=>[g.homePlayer,g.awayPlayer]).filter(Boolean)));
 async function submit(){if(!fixture)return;const entered=games.filter(g=>g.result!=="PENDING"&&g.homeScore!==null&&g.awayScore!==null);if(!entered.length){setNotice("Enter the scores for at least one individual game before saving.");return;}setBusy(true);setNotice("");try{const r=await fetch(API+`/tournament/fixtures/${fixture.id}`,{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({games,manOfTheMatch:motm||null})});const d=await r.json();if(!r.ok)throw new Error(d.message||"Result save failed.");const f=(d.fixtures||[]).find((x:Fixture)=>x.id===fixture.id);if(f){setFixture(f);setGames(f.games);setMotm(f.manOfTheMatch||"");}const completed=f?.games?.filter((g:Game)=>g.result!=="PENDING").length||entered.length;setNotice(completed===7?"All seven results are saved. Fixture is completed and standings updated.":`Saved result(s). ${completed}/7 individual games are now recorded; you can enter the rest later.`);}catch(e){setNotice(e instanceof Error?e.message:"Result save failed.");}finally{setBusy(false);}}

async function downloadResultPoster() {
  if (!fixture) return;

  const width = 1800;
  const headerH = 290;
  const teamCardY = headerH - 12;
  const teamCardH = 164;
  const listStartY = teamCardY + teamCardH + 26;
  const rowH = 128;
  const rowGap = 14;
  const rowsTotalH = 7 * rowH + 6 * rowGap;
  const footerGap = 34;
  const footerBarH = 76;
  const bottomPadding = 56;
  const height = listStartY + rowsTotalH + footerGap + footerBarH + bottomPadding;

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
    const g = games[i];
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
      Boolean(motm) &&
      (g?.homePlayer === motm || g?.awayPlayer === motm);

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
    const homeIsMotm = Boolean(motm) && g?.homePlayer === motm;
    const awayIsMotm = Boolean(motm) && g?.awayPlayer === motm;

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

  // Footer card with clean bottom spacing
  const footerY = listStartY + rowsTotalH + footerGap;
  drawRoundedRect(70, footerY, width - 140, footerBarH, 24);
  ctx.fillStyle = "#0d1627";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText(
    "THS INTRA BID TOURNAMENT • OFFICIAL MATCH RESULT",
    104,
    footerY + 46
  );

  if (motm) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#facc15";
    ctx.font = `800 22px ${fontSans}`;
    ctx.fillText(`MAN OF THE MATCH: ${motm}`, width - 104, footerY + 46);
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
 return <main className="min-h-screen bg-[#070a11] text-white"><Navbar/><div className="mx-auto max-w-5xl px-4 py-8"><Link href="/tournament" className="text-sm text-yellow-300">← Back to SuperAdmin Tournament</Link>{loading?<p className="py-12 text-slate-400">Loading result form…</p>:!fixture?<p className="py-8 text-red-300">{notice||"Fixture unavailable"}</p>:<><header className="my-6 rounded-3xl border border-orange-400/20 bg-gradient-to-r from-[#2a1b12] to-[#0d111b] p-6"><p className="text-xs font-black tracking-widest text-orange-300">SUPERADMIN RESULT ENTRY • FIXTURE {fixture.fixtureNumber}</p><h1 className="mt-2 text-3xl font-black">{fixture.homeTeam.teamName} <span className="text-yellow-300">VS</span> {fixture.awayTeam.teamName}</h1><p className="mt-2 text-sm text-slate-400">Saved matchmaking is preloaded. Enter scores for any games that have been played, then save those results. You can return later to enter the remaining games.</p></header><section className="mb-5 rounded-2xl border border-yellow-400/20 bg-yellow-400/[.05] p-5"><p className="text-xs font-black tracking-widest text-yellow-200">LIVE TEAM SCORE PREVIEW</p><div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-center"><div className="flex-1"><p className="text-sm text-slate-300">{fixture.homeTeam.teamName}</p><p className="text-4xl font-black text-blue-300">{homeWins}</p></div><div><p className="text-xs text-slate-500">WINS</p><p className="text-xl font-black text-white">{draws} <span className="text-xs font-normal text-slate-400">draws</span></p></div><div className="flex-1"><p className="text-sm text-slate-300">{fixture.awayTeam.teamName}</p><p className="text-4xl font-black text-red-300">{awayWins}</p></div></div><p className="mt-3 text-center text-xs text-slate-400">4 or more wins earns 3 league points • 3–3 gives each team 1 point</p></section><section className="space-y-3">{games.map((g,i)=><div key={i} className="rounded-2xl border border-white/10 bg-[#101827] p-4"><p className="mb-3 text-xs font-black text-yellow-300">INDIVIDUAL GAME {i+1}</p><div className="grid gap-3 md:grid-cols-[1fr_100px_auto_100px_1fr] md:items-center"><select value={g.homePlayer} onChange={e=>update(i,"homePlayer",e.target.value)} className="min-w-0 rounded-xl border border-white/10 bg-black p-3 text-sm"><option value="">Home player</option>{fixture.homeTeam.roster.map(p=><option key={p} value={p}>{p}</option>)}</select><input type="number" min="0" value={g.homeScore??""} onChange={e=>update(i,"homeScore",e.target.value)} placeholder="Home score" className="rounded-xl border border-white/10 bg-black p-3 text-center text-sm"/><span className="text-center font-black text-yellow-300">VS</span><input type="number" min="0" value={g.awayScore??""} onChange={e=>update(i,"awayScore",e.target.value)} placeholder="Away score" className="rounded-xl border border-white/10 bg-black p-3 text-center text-sm"/><select value={g.awayPlayer} onChange={e=>update(i,"awayPlayer",e.target.value)} className="min-w-0 rounded-xl border border-white/10 bg-black p-3 text-sm"><option value="">Away player</option>{fixture.awayTeam.roster.map(p=><option key={p} value={p}>{p}</option>)}</select></div><p className="mt-2 text-right text-xs font-bold text-slate-400">{g.result==="HOME_WIN"?"HOME WIN":g.result==="AWAY_WIN"?"AWAY WIN":g.result==="DRAW"?"DRAW":"ENTER SCORES"}</p></div>)}</section><section className="mt-5 rounded-2xl border border-yellow-400/30 bg-gradient-to-r from-[#211b0c] to-[#0c111c] p-5"><p className="text-xs font-black tracking-widest text-yellow-300">MAN OF THE MATCH</p><p className="mt-2 text-sm text-slate-400">Choose one player from the individual games with saved scores.</p><select value={motm} onChange={e=>setMotm(e.target.value)} className="mt-3 w-full rounded-xl border border-yellow-400/20 bg-black p-3 text-white"><option value="">Select Man of the Match</option>{eligiblePlayers.map(p=><option key={p} value={p}>{p}</option>)}</select><p className="mt-2 text-xs text-yellow-200">This player will be highlighted on the downloadable result poster.</p></section><button disabled={busy} onClick={submit} className="mt-6 rounded-xl bg-orange-400 px-6 py-3 font-black text-black disabled:opacity-50">{busy?"Submitting…":fixture.status==="COMPLETED"?"Result Already Submitted":"Save Entered Results"}</button>{notice?<p className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[.05] p-3 text-sm text-emerald-200">{notice}</p>:null}<button onClick={downloadResultPoster} disabled={!games.some(g=>g.result!=="PENDING")} className="mt-4 rounded-xl border border-yellow-400/40 px-6 py-3 font-black text-yellow-200 disabled:opacity-50">Download Match Result Poster (PNG)</button></>}</div></main>;
}
