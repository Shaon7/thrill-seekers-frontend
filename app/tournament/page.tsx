"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";

const API = "https://thrill-seekers-backend-production.up.railway.app";
const normalizeLogoPath = (path:string, slug:string) => {
 const value=(path||`/team-logos/${slug}.jpg`).trim();
 return value.startsWith("/team-logos/") && value.toLowerCase().endsWith(".png") ? value.slice(0,-4)+".jpg" : value;
};
type Team = { id:number; teamName:string; slug:string; logoPath:string; roster:string[] };
type Game = { homePlayer:string; awayPlayer:string; result:"HOME_WIN"|"AWAY_WIN"|"DRAW"|"PENDING"; homeScore:number|null; awayScore:number|null };
type Fixture = { id:number; fixtureNumber:number; round:number; fixtureDate:string|null; matchOpen?:boolean; matchmakingSaved?:boolean; matchmakingPublished?:boolean; homeSquad?:string[]; awaySquad?:string[]; isFinal:boolean; homeTeamId:number; awayTeamId:number; homeTeam:Team; awayTeam:Team; games:Game[]; manOfTheMatch:string|null; status:string };
type Row = { team:Team; played:number; wins:number; draws:number; losses:number; points:number; goalsFor:number; goalsAgainst:number; goalDifference:number };
export default function TournamentPage(){
 const [teams,setTeams]=useState<Team[]>([]),[fixtures,setFixtures]=useState<Fixture[]>([]),[standings,setStandings]=useState<Row[]>([]),[selected,setSelected]=useState<Fixture|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [admin,setAdmin]=useState(false);
 const [teamDraft,setTeamDraft]=useState<Record<number,{teamName:string;roster:string;logoPath:string}>>({});
 const [games,setGames]=useState<Game[]>(Array.from({length:7},()=>({homePlayer:"",awayPlayer:"",result:"PENDING",homeScore:null,awayScore:null})));
 const [motm,setMotm]=useState("");
 const [finalHome,setFinalHome]=useState(""),[finalAway,setFinalAway]=useState("");
 const [playerDraft,setPlayerDraft]=useState<Record<number,string>>({});
 const [showAddMatch,setShowAddMatch]=useState(false),[matchHome,setMatchHome]=useState(""),[matchAway,setMatchAway]=useState(""),[matchRound,setMatchRound]=useState("1") ,[matchDate,setMatchDate]=useState(""),[selectedDate,setSelectedDate]=useState("");
 const token=typeof window!=="undefined"?localStorage.getItem("access_token")||"": "";
 async function load(){setLoading(true);try{const adminNow=(localStorage.getItem("userType")||"").toLowerCase()==="superadmin";const r=await fetch(`${API}/tournament${adminNow?"/admin-data":""}`,{cache:"no-store",headers:adminNow&&token?{Authorization:`Bearer ${token}`}:{}});if(!r.ok)throw new Error("Tournament data could not be loaded. Run the SQL migration and retry.");const d=await r.json();setTeams(d.teams||[]);setFixtures(d.fixtures||[]);setStandings(d.standings||[]);setTeamDraft(Object.fromEntries((d.teams||[]).map((t:Team)=>[t.id,{teamName:t.teamName,logoPath:normalizeLogoPath(t.logoPath,t.slug),roster:(t.roster||[]).join("\n")}])) as Record<number,{teamName:string;logoPath:string;roster:string}>);}catch(e){setMessage(e instanceof Error?e.message:"Load failed");}finally{setLoading(false);}}
 useEffect(()=>{setAdmin((localStorage.getItem("userType")||"").toLowerCase()==="superadmin");load();},[]);
 async function send(path:string,method:string,body?:unknown){setBusy(true);setMessage("");try{const r=await fetch(`${API}/tournament${path}`,{method,headers:{"Content-Type":"application/json",...(token?{Authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.message||"Request failed");setMessage("Saved successfully.");await load();return d;}catch(e){setMessage(e instanceof Error?e.message:"Request failed");return null;}finally{setBusy(false);}}
 function openFixture(f:Fixture){setSelected(f);setGames(f.games?.length===7?f.games:Array.from({length:7},()=>({homePlayer:"",awayPlayer:"",result:"PENDING",homeScore:null,awayScore:null})));setMotm(f.manOfTheMatch||"");setSelectedDate(f.fixtureDate||"");}
 const gameScore=(f:Fixture)=>[f.games.filter(g=>g.result==="HOME_WIN").length,f.games.filter(g=>g.result==="AWAY_WIN").length];
 async function downloadFixtures(){
  if(!fixtures.length){setMessage("No fixtures available to download.");return;}
  const width=2400,headerH=300,dayH=260,footerH=100,height=headerH+10*dayH+footerH;
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d");if(!ctx){setMessage("Image export is not supported.");return;}
  ctx.fillStyle="#070b16";ctx.fillRect(0,0,width,height);
  const gradient=ctx.createLinearGradient(0,0,width,headerH);gradient.addColorStop(0,"#17294a");gradient.addColorStop(1,"#080d19");ctx.fillStyle=gradient;ctx.fillRect(0,0,width,headerH);
  ctx.fillStyle="#facc15";ctx.fillRect(0,0,14,height);
  ctx.fillStyle="#facc15";ctx.font="bold 42px Arial";ctx.fillText("THRILL SEEKERS • eFOOTBALL",90,75);
  ctx.fillStyle="#fff";ctx.font="900 78px Arial";ctx.fillText("THS INTRA BID TOURNAMENT",90,165);
  ctx.fillStyle="#93c5fd";ctx.font="bold 36px Arial";ctx.fillText("DOUBLE ROUND ROBIN  |  5 TEAMS  |  20 FIXTURES",90,235);
  const logoCache=new Map<number,HTMLImageElement|null>();
  await Promise.all(teams.map(team=>new Promise<void>(resolve=>{const img=new Image();img.onload=()=>{logoCache.set(team.id,img);resolve();};img.onerror=()=>{logoCache.set(team.id,null);resolve();};img.src=normalizeLogoPath(team.logoPath,team.slug);})));
  const drawFixture=(f:Fixture,x:number,y:number,w:number)=>{
   ctx.fillStyle="#101b2e";ctx.fillRect(x,y,w,dayH-28);ctx.strokeStyle="#263956";ctx.lineWidth=3;ctx.strokeRect(x,y,w,dayH-28);
   ctx.fillStyle="#94a3b8";ctx.font="bold 24px Arial";ctx.fillText("FIXTURE "+f.fixtureNumber,x+24,y+38);
   ctx.fillStyle="#facc15";ctx.textAlign="right";ctx.fillText(f.fixtureDate||"TBA",x+w-24,y+38);ctx.textAlign="left";
   const lx=x+30,rx=x+w-30,ly=y+70,sz=100,hl=logoCache.get(f.homeTeam.id),al=logoCache.get(f.awayTeam.id);
   if(hl)ctx.drawImage(hl,lx,ly,sz,sz);if(al)ctx.drawImage(al,rx-sz,ly,sz,sz);
   ctx.fillStyle="#60a5fa";ctx.font="bold 18px Arial";ctx.fillText("HOME",lx,ly+sz+28);
   ctx.fillStyle="#f87171";ctx.textAlign="right";ctx.fillText("AWAY",rx,ly+sz+28);ctx.textAlign="left";
   ctx.fillStyle="#f8fafc";ctx.font="bold 30px Arial";ctx.fillText(f.homeTeam.teamName,lx+sz+20,ly+58,w*.31);
   ctx.textAlign="right";ctx.fillText(f.awayTeam.teamName,rx-sz-20,ly+58,w*.31);ctx.textAlign="left";
   ctx.fillStyle="#facc15";ctx.font="900 38px Arial";ctx.textAlign="center";ctx.fillText("VS",x+w/2,y+135);ctx.textAlign="left";
   ctx.fillStyle="#94a3b8";ctx.font="20px Arial";ctx.fillText((f.status==="COMPLETED"?"COMPLETED":"SCHEDULED"),x+24,y+dayH-55);
  };
  for(let md=1;md<=10;md++){const y=headerH+(md-1)*dayH;ctx.fillStyle=md%2===0?"#243650":"#17243a";ctx.fillRect(70,y,width-140,44);ctx.fillStyle="#facc15";ctx.font="bold 26px Arial";ctx.fillText("MATCHDAY "+md,92,y+31);
   const dayFixtures=fixtures.filter(f=>(f.round===1?Math.ceil(f.fixtureNumber/2):5+Math.ceil((f.fixtureNumber-10)/2))===md).sort((a,b)=>a.fixtureNumber-b.fixtureNumber);
   dayFixtures.slice(0,2).forEach((f,i)=>drawFixture(f,70+i*((width-180)/2+20),(y+55),(width-180)/2));
   if(!dayFixtures.length){ctx.fillStyle="#64748b";ctx.font="24px Arial";ctx.fillText("Fixture details unavailable",100,y+130);}
  }
  ctx.fillStyle="#64748b";ctx.font="22px Arial";ctx.fillText("All dates TBA until officially announced • THS INTRA BID TOURNAMENT",90,height-38);
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob){setMessage("PNG image export failed.");return;}
  const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="ths-intra-bid-tournament-fixtures.png";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 async function downloadStandings(){
 const w=1800,rh=112,hh=100,th=190,p=72,h=th+hh+standings.length*rh+130,cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");if(!x)return;
 x.fillStyle="#070b16";x.fillRect(0,0,w,h);
 // subtle tournament poster-style header
 const grad=x.createLinearGradient(0,0,w,th);grad.addColorStop(0,"#111b35");grad.addColorStop(.55,"#101827");grad.addColorStop(1,"#172b4d");x.fillStyle=grad;x.fillRect(0,0,w,th);
 x.fillStyle="#facc15";x.fillRect(0,0,12,h);
 x.fillStyle="#facc15";x.font="bold 30px Arial";x.fillText("THS INTRA BID TOURNAMENT • eFOOTBALL",p,58);
 x.fillStyle="#ffffff";x.font="900 62px Arial";x.fillText("TOURNAMENT LEAGUE TABLE",p,130);
 x.fillStyle="#93c5fd";x.font="bold 25px Arial";x.fillText("TOP 2 QUALIFY FOR THE FINAL",w-p-500,130);
 x.fillStyle="#1e293b";x.fillRect(p,th,w-2*p,hh);
 const starts=[p,p+85,p+560,p+690,p+800,p+910,p+1020,p+1140,p+1260,p+1400],labels=["POS","TEAM","MP","W","D","L","GF","GA","GD","PTS"];
 x.fillStyle="#cbd5e1";x.font="bold 24px Arial";labels.forEach((a,i)=>x.fillText(a,starts[i]+14,th+62));
 for(let i=0;i<standings.length;i++){const a=standings[i],y=th+hh+i*rh;
 x.fillStyle=i<2?"#102c53":i%2?"#0d1422":"#111b2b";x.fillRect(p,y,w-2*p,rh);
 if(i<2){x.fillStyle="#3b82f6";x.fillRect(p,y,10,rh);x.fillStyle="#2563eb";x.fillRect(w-p-250,y+25,220,62);x.fillStyle="#fff";x.font="bold 22px Arial";x.fillText("QUALIFIED",w-p-220,y+64);}
 x.fillStyle=i<2?"#93c5fd":"#e5e7eb";x.font="bold 30px Arial";x.fillText(String(i+1).padStart(2,"0"),starts[0]+15,y+68);
 const im=new Image();im.src=normalizeLogoPath(a.team.logoPath,a.team.slug);await new Promise<void>(z=>{im.onload=()=>z();im.onerror=()=>z();});if(im.naturalWidth)x.drawImage(im,starts[1]+12,y+22,68,68);
 x.fillStyle="#fff";x.font="bold 30px Arial";x.fillText(a.team.teamName,starts[1]+100,y+66,360);
 const vals=[a.played,a.wins,a.draws,a.losses,a.goalsFor,a.goalsAgainst,a.goalDifference>0?"+"+a.goalDifference:a.goalDifference,a.points];
 vals.forEach((v,j)=>{x.fillStyle=j===7?"#facc15":"#e5e7eb";x.font=j===7?"bold 34px Arial":"27px Arial";x.fillText(String(v),starts[j+2]+14,y+67);});
 }
 const fy=th+hh+standings.length*rh+35;x.fillStyle="#93c5fd";x.font="bold 23px Arial";x.fillText("BLUE ZONE = QUALIFIED FOR FINAL",p,fy);
 x.fillStyle="#64748b";x.font="20px Arial";x.fillText("THS INTRA BID TOURNAMENT • Official Standings",p,fy+42);
 const blob=await new Promise<Blob|null>(z=>cv.toBlob(z,"image/png"));if(!blob){setMessage("Image download failed.");return;}
 const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="ths-intra-bid-tournament-table.png";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }

 return <main className="min-h-screen bg-[#080808] text-white"><Navbar/><div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
 <div className="mb-8 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-[.2em] text-yellow-400">THRILL SEEKERS</p><h1 className="text-3xl font-black sm:text-4xl">THS INTRA BID TOURNAMENT</h1><p className="mt-2 text-zinc-400">Double Round Robin • 5 teams • 20 league fixtures • 7v7</p></div><div className="flex gap-2"><Link href="/tournament-details" className="rounded-xl border border-blue-400/30 px-4 py-2 text-sm text-blue-200">Public Tournament Page</Link><Link href="/" className="rounded-xl border border-white/10 px-4 py-2 text-sm">Home</Link></div></div>
 {message&&<div className="mb-5 rounded-xl border border-yellow-400/20 bg-yellow-400/10 p-3 text-sm text-yellow-200">{message}</div>}
 <section className="mb-8 rounded-3xl border border-yellow-400/20 bg-zinc-950 p-5 sm:p-7"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-black sm:text-3xl">THS INTRA BID TOURNAMENT</h2><p className="mt-2 text-sm text-zinc-400">League Table • Top 2 qualify for Final</p></div><button onClick={downloadStandings} disabled={!standings.length} className="rounded-xl bg-yellow-400 px-5 py-3 text-sm font-black text-black shadow-lg shadow-yellow-400/10 disabled:opacity-50">Download Table Image (PNG)</button></div><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="text-xs text-zinc-400"><tr>{["Rank","Team","MP","W","D","L","GF","GA","GD","Pts"].map(x=><th className="px-3 py-3" key={x}>{x}</th>)}</tr></thead><tbody>{standings.map((r,i)=><tr key={r.team.id} className={i<2?"border-t border-blue-500/30 bg-blue-950/50":"border-t border-white/5"}><td className="px-3 py-3">{i+1}{i<2?<span className="ml-1 text-blue-300">★</span>:""}</td><td className="px-3 py-3 font-semibold"><div className="flex items-center gap-3"><img src={normalizeLogoPath(r.team.logoPath,r.team.slug)} alt="" className="h-8 w-8 shrink-0 object-contain" onError={e=>{e.currentTarget.src=`/team-logos/${r.team.slug}.jpg`;}}/><span>{r.team.teamName}</span></div></td><td className="px-3 py-3">{r.played}</td><td className="px-3 py-3">{r.wins}</td><td className="px-3 py-3">{r.draws}</td><td className="px-3 py-3">{r.losses}</td><td className="px-3 py-3">{r.goalsFor}</td><td className="px-3 py-3">{r.goalsAgainst}</td><td className="px-3 py-3">{r.goalDifference>0?`+${r.goalDifference}`:r.goalDifference}</td><td className="px-3 py-3 font-black text-yellow-300">{r.points}</td></tr>)}</tbody></table></div></section>
 <section className="mb-8 rounded-3xl border border-white/10 bg-zinc-950 p-5 sm:p-7"><h2 className="mb-4 text-2xl font-bold">Teams & Squad</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{teams.map(t=><div key={t.id} className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><div className="mb-3 flex items-center gap-3"><img src={normalizeLogoPath(t.logoPath,t.slug)} alt={`${t.teamName} logo`} className="h-12 w-12 object-contain" onError={e=>{e.currentTarget.src=`/team-logos/${t.slug}.jpg`;}}/><div><h3 className="font-bold">{t.teamName}</h3><p className="text-xs text-zinc-500">{t.roster?.length||0}/10 registered</p></div></div>{admin?<><input className="mb-2 w-full rounded-lg border border-white/10 bg-black p-2 text-sm" value={teamDraft[t.id]?.teamName||t.teamName} onChange={e=>setTeamDraft(v=>({...v,[t.id]:{...v[t.id],teamName:e.target.value}}))} placeholder="Team name"/><input className="mb-2 w-full rounded-lg border border-white/10 bg-black p-2 text-sm" value={teamDraft[t.id]?.logoPath||t.logoPath} onChange={e=>setTeamDraft(v=>({...v,[t.id]:{...v[t.id],logoPath:e.target.value}}))} placeholder="Logo path"/><div className="mb-3 space-y-2"><p className="text-xs font-semibold text-zinc-400">Players ({t.roster?.length||0}/10)</p>{(t.roster||[]).map((p,i)=><div key={p} className="flex items-center justify-between rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm"><span>{i+1}. {p}</span><button disabled={busy} onClick={()=>send(`/teams/${t.id}`,"PUT",{roster:t.roster.filter(x=>x!==p)})} className="text-xs text-red-300 hover:text-red-100">Remove</button></div>)}<div className="flex gap-2"><input className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black p-2 text-sm" value={playerDraft[t.id]||""} onChange={e=>setPlayerDraft(v=>({...v,[t.id]:e.target.value}))} placeholder="Enter one player name"/><button disabled={busy||!playerDraft[t.id]?.trim()||(t.roster||[]).length>=10} onClick={()=>{const name=playerDraft[t.id].trim();if(t.roster.includes(name)){setMessage("That player is already added to this team.");return;}send(`/teams/${t.id}`,"PUT",{roster:[...(t.roster||[]),name]}).then(result=>{if(result)setPlayerDraft(v=>({...v,[t.id]:""}));});}} className="rounded-lg bg-yellow-400 px-3 py-2 text-sm font-bold text-black">Add Player</button></div></div><button disabled={busy} onClick={()=>send(`/teams/${t.id}`,"PUT",{teamName:teamDraft[t.id]?.teamName,logoPath:teamDraft[t.id]?.logoPath})} className="rounded-lg border border-white/15 px-3 py-2 text-sm font-bold">Save Team Name & Logo</button></>:<ol className="list-decimal pl-5 text-sm text-zinc-300">{(t.roster||[]).map(p=><li key={p}>{p}</li>)}</ol>}</div>)}</div></section>
 <section className="mb-8 rounded-3xl border border-white/10 bg-zinc-950 p-5 sm:p-7">
  <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div>
      <p className="text-xs font-bold tracking-[.2em] text-yellow-400">THRILL SEEKERS</p>
      <h2 className="text-2xl font-black">THS INTRA BID TOURNAMENT — Fixtures</h2>
      <p className="mt-1 text-sm text-zinc-400">Double Round Robin • 20 fixtures • All dates TBA until announced</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={downloadFixtures} disabled={fixtures.length === 0} className="rounded-xl border border-yellow-400/40 px-4 py-2 text-sm font-bold text-yellow-300 disabled:opacity-50">Download Fixtures</button>
      {admin && <button type="button" disabled={busy} onClick={() => setShowAddMatch(current => !current)} className="rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-black">{showAddMatch ? "Cancel" : "Add Match"}</button>}
    </div>
  </header>

  {admin && showAddMatch ? (
    <div className="mb-5 grid gap-3 rounded-2xl border border-yellow-400/20 bg-black/40 p-4 sm:grid-cols-2">
      <label className="text-sm">Home Team
        <select className="mt-2 w-full rounded-xl bg-zinc-900 p-3" value={matchHome} onChange={event => setMatchHome(event.target.value)}>
          <option value="">Select home team</option>
          {teams.map(team => <option key={team.id} value={team.id}>{team.teamName}</option>)}
        </select>
      </label>
      <label className="text-sm">Away Team
        <select className="mt-2 w-full rounded-xl bg-zinc-900 p-3" value={matchAway} onChange={event => setMatchAway(event.target.value)}>
          <option value="">Select away team</option>
          {teams.map(team => <option key={team.id} value={team.id}>{team.teamName}</option>)}
        </select>
      </label>
      <label className="text-sm">Round
        <select className="mt-2 w-full rounded-xl bg-zinc-900 p-3" value={matchRound} onChange={event => setMatchRound(event.target.value)}>
          <option value="1">Round 1</option>
          <option value="2">Round 2</option>
        </select>
      </label>
      <label className="text-sm">Match Date
        <input type="date" className="mt-2 w-full rounded-xl bg-zinc-900 p-3" value={matchDate} onChange={event => setMatchDate(event.target.value)} />
      </label>
      <button type="button" disabled={busy || !matchHome || !matchAway || matchHome === matchAway} onClick={() => {
        send("/fixtures", "POST", {
          homeTeamId: Number(matchHome),
          awayTeamId: Number(matchAway),
          round: Number(matchRound),
          fixtureDate: matchDate || null
        }).then(result => {
          if (result) {
            setShowAddMatch(false);
            setMatchHome("");
            setMatchAway("");
            setMatchDate("");
          }
        });
      }} className="rounded-xl bg-yellow-400 px-4 py-3 font-bold text-black sm:col-span-2">Create Match</button>
    </div>
  ) : null}

  {loading ? (
    <p className="text-zinc-400">Loading fixtures…</p>
  ) : fixtures.length === 0 ? (
    <p className="text-zinc-400">Fixtures have not been generated yet. Run the fixture SQL or generate them from the backend.</p>
  ) : (
    <div className="grid gap-3 md:grid-cols-2">
      {fixtures.map(fixture => {
        const [homeWins, awayWins] = gameScore(fixture);
        const matchday = fixture.round === 1
          ? Math.ceil(fixture.fixtureNumber / 2)
          : 5 + Math.ceil((fixture.fixtureNumber - 10) / 2);
        return (
          <div key={fixture.id} className="space-y-2">
            <button type="button" onClick={() => openFixture(fixture)} className="w-full rounded-2xl border border-white/10 bg-gradient-to-br from-[#121b2d] to-[#080b12] p-4 text-left transition hover:border-yellow-400/30">
              <div className="mb-3 flex justify-between text-xs text-zinc-500">
                <span>Matchday {matchday} • Fixture {fixture.fixtureNumber}</span>
                <span className="rounded-full border border-white/10 px-2 py-1">{fixture.status === "COMPLETED" ? "Completed" : fixture.fixtureDate || "DATE TBA"}</span>
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <div className="flex flex-col items-center gap-2 text-center">
                  <img src={`/team-logos/${fixture.homeTeam.slug}.jpg`} alt="" className="h-12 w-12 object-contain" onError={event => { event.currentTarget.src = `/team-logos/${fixture.homeTeam.slug}.png`; }} />
                  <span className="text-xs text-blue-300">HOME</span><span className="font-bold">{fixture.homeTeam.teamName}</span>
                </div>
                <span className="text-xl font-black text-yellow-300">{fixture.status === "COMPLETED" ? `${homeWins} - ${awayWins}` : "VS"}</span>
                <div className="flex flex-col items-center gap-2 text-center">
                  <img src={`/team-logos/${fixture.awayTeam.slug}.jpg`} alt="" className="h-12 w-12 object-contain" onError={event => { event.currentTarget.src = `/team-logos/${fixture.awayTeam.slug}.png`; }} />
                  <span className="text-xs text-red-300">AWAY</span><span className="font-bold">{fixture.awayTeam.teamName}</span>
                </div>
              </div>
              {fixture.manOfTheMatch ? <p className="mt-3 text-xs text-yellow-300">★ MOTM: {fixture.manOfTheMatch}</p> : null}
            </button>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs">
              <span className={fixture.matchOpen ? "font-bold text-emerald-300" : "text-zinc-400"}>{fixture.matchOpen ? "SQUAD SUBMISSION OPEN" : fixture.status === "COMPLETED" ? "MATCH COMPLETED" : "NOT STARTED"}</span>
              {admin && fixture.status !== "COMPLETED" && !fixture.matchOpen ? <button disabled={busy} onClick={() => send(`/fixtures/${fixture.id}/start`,"POST")} className="rounded-lg bg-emerald-400 px-3 py-2 font-black text-black">Start Match</button> : null}
              {fixture.matchOpen && <span className="text-emerald-200">Home squad: {(fixture.homeSquad||[]).length}/7 • Away squad: {(fixture.awaySquad||[]).length}/7</span>}
              {admin && fixture.matchOpen && !fixture.matchmakingSaved && (fixture.homeSquad||[]).length===7 && (fixture.awaySquad||[]).length===7 ? <Link href={`/tournament/matchmaking/${fixture.id}`} className="rounded-lg bg-blue-400 px-3 py-2 font-black text-black">Start Matchmaking</Link> : null}
              {admin && fixture.matchmakingSaved && !fixture.matchmakingPublished && fixture.status!=="COMPLETED" ? <button disabled={busy} onClick={()=>send(`/fixtures/${fixture.id}/kickoff`,"POST")} className="rounded-lg bg-yellow-400 px-3 py-2 font-black text-black">Kickoff / Publish</button> : null}
              {admin && fixture.matchmakingPublished && fixture.status!=="COMPLETED" ? <Link href={`/tournament/result/${fixture.id}`} className="rounded-lg bg-orange-400 px-3 py-2 font-black text-black">Submit Result</Link> : null}
              {fixture.status==="COMPLETED" ? <span className="font-bold text-emerald-300">RESULT SUBMITTED</span> : null}
            </div>
            {admin && ((fixture.homeSquad||[]).length>0 || (fixture.awaySquad||[]).length>0) ? <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-blue-400/20 bg-blue-400/[.04] p-3"><p className="mb-2 text-xs font-bold text-blue-200">{fixture.homeTeam.teamName} — Submitted Squad</p><ol className="list-decimal pl-5 text-xs text-zinc-300">{(fixture.homeSquad||[]).map((name,i)=><li key={name+i}>{name}</li>)}</ol></div>
              <div className="rounded-xl border border-red-400/20 bg-red-400/[.04] p-3"><p className="mb-2 text-xs font-bold text-red-200">{fixture.awayTeam.teamName} — Submitted Squad</p><ol className="list-decimal pl-5 text-xs text-zinc-300">{(fixture.awaySquad||[]).map((name,i)=><li key={name+i}>{name}</li>)}</ol></div>
            </div> : null}
          </div>
        );
      })}
    </div>
  )}
</section>
 {selected&&<section className="rounded-3xl border border-yellow-400/20 bg-zinc-950 p-5 sm:p-7"><div className="mb-4 flex items-start justify-between gap-3"><div><p className="text-xs text-yellow-400">MATCH CARD • {selected.isFinal?"FINAL":`ROUND ${selected.round}`}</p><h2 className="text-2xl font-black">{selected.homeTeam.teamName} vs {selected.awayTeam.teamName}</h2></div><button onClick={()=>setSelected(null)} className="rounded-lg border border-white/10 px-3 py-2">Close</button></div>{admin?<div className="mb-5 rounded-2xl border border-blue-400/20 bg-blue-400/[.04] p-4"><p className="mb-3 text-sm font-black text-blue-200">MATCH DATE</p><label className="text-xs text-zinc-300">Date<input type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)} className="mt-1 w-full rounded-lg bg-black p-3 text-sm"/></label><button disabled={busy} onClick={()=>send(`/fixtures/${selected.id}`,"PUT",{games:selected.games,fixtureDate:selectedDate||null})} className="mt-3 rounded-lg border border-blue-400/30 px-4 py-2 text-sm font-bold text-blue-200">Save Match Schedule</button><div className="mt-3 grid gap-2 sm:grid-cols-2"><div className="rounded-lg bg-black/30 p-3 text-xs"><p className="font-bold text-blue-200">{selected.homeTeam.teamName} Squad</p><ol className="mt-2 list-decimal pl-5 text-zinc-300">{(selected.homeSquad||[]).map((name,i)=><li key={name+i}>{name}</li>)}</ol>{!(selected.homeSquad||[]).length?<p className="mt-1 text-zinc-500">No squad submitted yet.</p>:null}</div><div className="rounded-lg bg-black/30 p-3 text-xs"><p className="font-bold text-red-200">{selected.awayTeam.teamName} Squad</p><ol className="mt-2 list-decimal pl-5 text-zinc-300">{(selected.awaySquad||[]).map((name,i)=><li key={name+i}>{name}</li>)}</ol>{!(selected.awaySquad||[]).length?<p className="mt-1 text-zinc-500">No squad submitted yet.</p>:null}</div></div></div>:null}{admin?<><div className="grid gap-3">{games.map((g,i)=><div key={i} className="grid gap-2 rounded-xl border border-white/10 p-3 md:grid-cols-[1fr_1fr_140px]"><p className="text-xs text-zinc-500 md:col-span-3">Individual Match {i+1}</p><select className="rounded-lg bg-black p-2" value={g.homePlayer} onChange={e=>setGames(v=>v.map((x,j)=>j===i?{...x,homePlayer:e.target.value}:x))}><option value="">Home team player</option>{(selected.homeSquad?.length?selected.homeSquad:selected.homeTeam.roster).map(p=><option key={p}>{p}</option>)}</select><select className="rounded-lg bg-black p-2" value={g.awayPlayer} onChange={e=>setGames(v=>v.map((x,j)=>j===i?{...x,awayPlayer:e.target.value}:x))}><option value="">Away team player</option>{(selected.awaySquad?.length?selected.awaySquad:selected.awayTeam.roster).map(p=><option key={p}>{p}</option>)}</select><select className="rounded-lg bg-black p-2" value={g.result} onChange={e=>setGames(v=>v.map((x,j)=>j===i?{...x,result:e.target.value as Game["result"]}:x))}><option value="PENDING">Select result</option><option value="HOME_WIN">Home wins</option><option value="AWAY_WIN">Away wins</option><option value="DRAW">Draw</option></select></div>)}</div><label className="mt-4 block text-sm">Man of the Match<select className="mt-2 w-full rounded-xl bg-black p-3" value={motm} onChange={e=>setMotm(e.target.value)}><option value="">Choose player (optional)</option>{games.flatMap(g=>[g.homePlayer,g.awayPlayer]).filter(Boolean).map((p,i)=><option key={p+`-${i}`}>{p}</option>)}</select></label><button disabled={busy} onClick={()=>send(`/fixtures/${selected.id}`,"PUT",{games,manOfTheMatch:motm})} className="mt-4 rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black">Submit / Update Match Result</button></>:<div className="grid gap-3">{selected.games.map((g,i)=><div key={i} className="flex justify-between rounded-xl border border-white/10 p-3"><span>{g.homePlayer||"Home player"}</span><strong>{g.result==="HOME_WIN"?"1–0":g.result==="AWAY_WIN"?"0–1":g.result==="DRAW"?"0–0":"—"}</strong><span>{g.awayPlayer||"Away player"}</span></div>)}<p className="text-yellow-300">Man of the Match: {selected.manOfTheMatch||"Not selected"}</p></div>}</section>}
 <p className="mt-8 text-center text-xs text-zinc-500">Individual match wins are counted as GF/GA. Fixture win = 3 league points, draw = 1 each. Standings order: Pts → GD → GF → GA.</p>
 </div></main>;
}
