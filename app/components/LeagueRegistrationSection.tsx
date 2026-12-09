"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Lock } from "lucide-react";

type CountdownState = {
  status: "upcoming" | "live" | "closed";
  hours: string;
  minutes: string;
  seconds: string;
};

function FlipUnit({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center">
      {/* Clean, solid white card with no middle line or side hinges */}
      <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-yellow-400/35 bg-gradient-to-b from-white to-zinc-100 shadow-[0_8px_18px_-4px_rgba(0,0,0,0.65)] sm:h-[76px] sm:w-[76px]">
        <span className="font-mono text-2xl font-black tracking-tight text-zinc-950 tabular-nums sm:text-3xl">
          {value}
        </span>
      </div>

      <span className="mt-2 text-[11px] font-extrabold tracking-widest text-yellow-200/80 uppercase sm:text-xs">
        {label}
      </span>
    </div>
  );
}

export default function LeagueRegistrationSection() {
  const router = useRouter();
  const [timeLeft, setTimeLeft] = useState<CountdownState | null>(null);

  useEffect(() => {
    // Locked to Bangladesh Standard Time (UTC+6)
    // Tomorrow: Dec 10, 2026 at 12:00 AM BDT (24-hour registration window)
    const openTime = new Date("2026-12-10T00:00:00+06:00").getTime();
    const closeTime = openTime + 24 * 60 * 60 * 1000;

    const formatParts = (diff: number, status: CountdownState["status"]): CountdownState => {
      const safeDiff = Math.max(0, diff);
      return {
        status,
        hours: String(Math.floor(safeDiff / (1000 * 60 * 60))).padStart(2, "0"),
        minutes: String(Math.floor((safeDiff / (1000 * 60)) % 60)).padStart(2, "0"),
        seconds: String(Math.floor((safeDiff / 1000) % 60)).padStart(2, "0"),
      };
    };

    const updateTimer = () => {
      const now = Date.now();
      if (now < openTime) {
        setTimeLeft(formatParts(openTime - now, "upcoming"));
      } else if (now >= openTime && now < closeTime) {
        setTimeLeft(formatParts(closeTime - now, "live"));
      } else {
        setTimeLeft(formatParts(0, "closed"));
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, []);

  const isLive = timeLeft?.status === "live";

  const statusSubtitle =
    timeLeft?.status === "live"
      ? "Registration is Live — Closes In"
      : timeLeft?.status === "closed"
        ? "Registration Has Closed"
        : "Registration Opens In";

  return (
    <section className="mb-6 flex w-full justify-center sm:mb-8">
      <div className="w-full max-w-md rounded-3xl border border-yellow-400/35 bg-gradient-to-b from-yellow-400/15 via-yellow-400/10 to-zinc-950/80 p-5 shadow-[0_0_35px_-8px_rgba(250,204,21,0.22)] backdrop-blur-md sm:p-6">
        {/* 1. Card Title */}
        <div className="mb-5 text-center">
          <h2 className="text-lg font-extrabold tracking-tight text-yellow-200 sm:text-xl">
            Tournament Registration
          </h2>

          <p className="mt-1 text-xs font-semibold tracking-wide text-yellow-300/80 sm:text-sm">
            {statusSubtitle}
          </p>
        </div>

        {/* 2. Clean 3-Box White Countdown (HRS / MINS / SECS) */}
        {timeLeft && (
          <div className="mb-6 flex items-start justify-center gap-3.5 sm:gap-5">
            <FlipUnit value={timeLeft.hours} label="HRS" />
            <FlipUnit value={timeLeft.minutes} label="MINS" />
            <FlipUnit value={timeLeft.seconds} label="SECS" />
          </div>
        )}

        {/* 3. Register Button */}
        <button
          type="button"
          disabled={!isLive}
          onClick={() => isLive && router.push("/league-registration")}
          className="group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-2xl border border-yellow-400/40 bg-gradient-to-r from-yellow-400/20 via-yellow-400/15 to-amber-500/10 px-5 py-4 shadow-[0_0_25px_-5px_rgba(250,204,21,0.2)] transition-all duration-300 enabled:hover:-translate-y-0.5 enabled:hover:border-yellow-400/75 enabled:hover:bg-yellow-400/25 enabled:hover:shadow-[0_0_30px_-5px_rgba(250,204,21,0.35)] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {isLive && (
            <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-yellow-300/15 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          )}

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-400/20 text-yellow-400 ring-1 ring-yellow-400/35 transition-transform duration-300 group-enabled:group-hover:scale-105">
            <CalendarDays size={21} />
          </div>

          <div className="flex flex-1 items-center justify-center gap-4">
            <span className="text-lg font-extrabold tracking-wide text-yellow-300 sm:text-xl">
              Register
            </span>

            {isLive && (
              <span className="relative flex h-3.5 w-3.5 shrink-0" title="Registration Live">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.85)]" />
              </span>
            )}
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-yellow-400/15 text-base font-bold text-yellow-400 transition-all duration-300 group-enabled:group-hover:translate-x-1 group-enabled:group-hover:bg-yellow-400 group-enabled:group-hover:text-zinc-950">
            {isLive ? "→" : <Lock size={16} />}
          </span>
        </button>
      </div>
    </section>
  );
}