"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  Search,
  Trash2,
  Users,
} from "lucide-react";

type LeagueRegistration = {
  id: number;
  playerId: string;
  registeredAt: string;
  player?: {
    playerId: string;
    name: string;
    email?: string;
    deviceName?: string;
  } | null;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://thrill-seekers-backend-production.up.railway.app";

export default function LeagueRegistrationsPage() {
  const router = useRouter();

  const [registrations, setRegistrations] = useState<LeagueRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingPlayerId, setRemovingPlayerId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const userType = localStorage.getItem("userType")?.toLowerCase() || "";
    const token = localStorage.getItem("access_token");

    if (userType !== "superadmin") {
      router.replace("/division");
      return;
    }

    if (!token) {
      router.replace("/login");
      return;
    }

    void loadRegistrations();
  }, [router]);

  const loadRegistrations = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("access_token");
      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/league-registrations`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      const data = await response.json().catch(() => []);
      if (!response.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || "Failed to load league registrations.",
        );
      }

      setRegistrations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Load league registrations error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load league registrations.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveRegistration = async (playerId: string) => {
    const confirmed = window.confirm(
      `Remove ${playerId} from the league interest list? This will not remove the player from any division.`,
    );
    if (!confirmed) return;

    try {
      setRemovingPlayerId(playerId);
      setError("");

      const token = localStorage.getItem("access_token");
      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/league-registrations/${encodeURIComponent(playerId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || "Failed to remove registration.",
        );
      }

      setRegistrations((current) =>
        current.filter((item) => item.playerId !== playerId),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to remove registration.",
      );
    } finally {
      setRemovingPlayerId(null);
    }
  };

  const filteredRegistrations = useMemo(() => {
    const value = search.trim().toLowerCase();
    if (!value) return registrations;

    return registrations.filter((item) => {
      const name = item.player?.name || "";
      return (
        item.playerId.toLowerCase().includes(value) ||
        name.toLowerCase().includes(value) ||
        (item.player?.email || "").toLowerCase().includes(value)
      );
    });
  }, [registrations, search]);

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Unknown date";
    return date.toLocaleString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <main className="min-h-screen bg-[#080808] text-white">
      <Navbar />

      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <button
          type="button"
          onClick={() => router.push("/division")}
          className="mb-6 flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Divisions
        </button>

        <section className="mb-6 rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-5 shadow-2xl sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
                Super Admin
              </p>
              <h1 className="mt-2 text-2xl font-black sm:text-3xl">
                League Registrations
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
                Players listed here have expressed interest in participating in the upcoming league.
                Registration is global and is not linked to any division.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-cyan-400/15 bg-cyan-400/5 px-4 py-3">
              <Users size={20} className="text-cyan-300" />
              <div>
                <p className="text-xl font-black text-white">
                  {registrations.length}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Interested players
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/60 shadow-xl">
          <div className="flex flex-col gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h2 className="text-lg font-bold">Players willing to participate</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Add selected players to divisions manually from the division roster manager.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or THS ID..."
                className="w-full rounded-xl border border-white/10 bg-black/30 py-3 pl-9 pr-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-cyan-400/40"
              />
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3">
              <Loader2 size={28} className="animate-spin text-cyan-300" />
              <p className="text-sm text-zinc-500">Loading registrations...</p>
            </div>
          ) : filteredRegistrations.length === 0 ? (
            <div className="p-10 text-center">
              <Users size={30} className="mx-auto text-zinc-600" />
              <p className="mt-3 font-semibold text-zinc-300">
                {registrations.length === 0
                  ? "No one has registered yet."
                  : "No matching players found."}
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Registered players will appear here. This list is not separated by division.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {filteredRegistrations.map((registration) => (
                <article
                  key={registration.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-sm font-black text-cyan-300">
                      {registration.player?.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {registration.player?.name || "Unknown Player"}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {registration.playerId}
                        {registration.player?.email
                          ? ` · ${registration.player.email}`
                          : ""}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-zinc-600">
                        <CalendarDays size={12} />
                        Registered {formatDate(registration.registeredAt)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleRemoveRegistration(registration.playerId)}
                    disabled={removingPlayerId === registration.playerId}
                    className="flex shrink-0 items-center justify-center gap-2 self-end rounded-xl border border-red-400/15 bg-red-400/5 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                    title="Remove from interest list only; division membership is unaffected"
                  >
                    {removingPlayerId === registration.playerId ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    Remove from list
                  </button>
                </article>
              ))}
            </div>
          )}

          <div className="border-t border-white/10 p-5 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-zinc-500">
                This list only records interest. It never assigns players or changes any division roster.
              </p>
              <button
                type="button"
                onClick={() => router.push("/division")}
                className="rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-bold text-black transition hover:bg-yellow-300"
              >
                Go to Divisions
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
