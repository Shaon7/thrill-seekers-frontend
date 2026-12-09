
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Trophy,
  AlertCircle,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://thrill-seekers-backend-production.up.railway.app";

const terms = [
  "Players must follow the official rules and instructions announced by the Thrill Seekers administration.",
  "All matches will be conducted according to COBEG rules.",
  "Rescheduling is not allowed, and match deadlines will be strictly maintained.",
  "Each Round Fixtures will be published 24 hours before the deadline.",
  "Some matches in each round will be streamed live.",
  "For any confusion or issues, players must contact the Match Admin.",
  "Players are not allowed to quit after the Tournament starts.",
];

export default function LeagueRegistrationPage() {
  const router = useRouter();

  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // =====================================================
  // CHECK EXISTING REGISTRATION
  // =====================================================

  useEffect(() => {
    let cancelled = false;

    const checkRegistration = async () => {
      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(
          `${API_URL}/league-registrations/me`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        if (response.status === 401 || response.status === 403) {
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          const errorText = await response.text();

          let errorMessage = "Unable to check registration status.";

          if (errorText.trim()) {
            try {
              const errorData = JSON.parse(errorText);
              errorMessage =
                errorData?.message || errorMessage;
            } catch {
              // Keep the default error message.
            }
          }

          throw new Error(
            Array.isArray(errorMessage)
              ? errorMessage.join(", ")
              : errorMessage
          );
        }

        // Handle empty response safely.
        const responseText = await response.text();

        let data = null;

        if (responseText.trim()) {
          try {
            data = JSON.parse(responseText);
          } catch {
            throw new Error(
              "The server returned an invalid registration response."
            );
          }
        }

        if (!cancelled) {
          setAlreadyRegistered(Boolean(data));
        }
      } catch (err) {
        console.error("Registration check error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void checkRegistration();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // =====================================================
  // CONFIRM REGISTRATION
  // =====================================================

  const handleConfirmRegistration = async () => {
    if (!agreed || submitting || alreadyRegistered) {
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("access_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/league-registrations`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const responseText = await response.text();

      let data: any = {};

      if (responseText.trim()) {
        try {
          data = JSON.parse(responseText);
        } catch {
          throw new Error(
            "The server returned an invalid response. Please try again."
          );
        }
      }

      if (!response.ok) {
        const message =
          data?.message || "Registration failed.";

        throw new Error(
          Array.isArray(message)
            ? message.join(", ")
            : message
        );
      }

      setAlreadyRegistered(true);

      if (data.alreadyRegistered) {
        setSuccess(
          "You are already registered for the upcoming Tournament."
        );
      } else {
        setSuccess(
          "Your registration has been confirmed successfully!"
        );
      }
    } catch (err) {
      console.error("Tournament registration error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =====================================================
  // PAGE DESIGN
  // =====================================================

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080808] text-white">
      <Navbar />

      {/* Background decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-yellow-400/[0.07] blur-[100px]" />
        <div className="absolute right-0 top-1/2 h-64 w-64 rounded-full bg-yellow-400/[0.03] blur-[100px]" />
      </div>

      <div className="relative mx-auto w-full max-w-3xl px-3 py-5 sm:px-6 sm:py-10">

        {/* Back button */}
        <button
          type="button"
          onClick={() => router.push("/home")}
          className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white sm:mb-7"
        >
          <ArrowLeft size={17} />
          Back to Home
        </button>

        {/* Main card */}
        <section className="overflow-hidden rounded-2xl border border-yellow-400/15 bg-[#101010] shadow-[0_20px_80px_rgba(0,0,0,0.45)] sm:rounded-3xl">

          {/* Header */}
          <div className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-yellow-400/[0.10] via-zinc-900 to-zinc-950 px-5 py-7 sm:px-9 sm:py-10">

            <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-yellow-400/10" />
            <div className="pointer-events-none absolute -right-2 -top-8 h-32 w-32 rounded-full border border-yellow-400/10" />

            <div className="relative">

              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-400 sm:h-14 sm:w-14 sm:rounded-2xl">
                <Trophy size={26} />
              </div>

              <p className="mt-5 text-[10px] font-black uppercase tracking-[0.25em] text-yellow-400 sm:text-xs">
                THRILL SEEKERS
              </p>

              <h1 className="mt-2 text-2xl font-black leading-tight tracking-tight sm:text-4xl">
                Tournament Registration
              </h1>

              <p className="mt-3 max-w-xl text-xs leading-6 text-zinc-400 sm:text-sm sm:leading-7">
                Get ready for the upcoming Tournament! Please read
                and agree to the following terms and conditions
                before confirming your registration.
              </p>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-yellow-400/15 bg-black/30 px-3 py-1.5">
                <ShieldCheck size={14} className="text-yellow-400" />
                <span className="text-[10px] font-semibold text-zinc-300 sm:text-xs">
                  Player Agreement
                </span>
              </div>

            </div>
          </div>

          {/* Terms */}
          <div className="px-4 py-6 sm:px-9 sm:py-8">

            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold sm:text-xl">
                  Terms & Conditions
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Please read all 7 rules carefully.
                </p>
              </div>

              <span className="shrink-0 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[10px] font-bold text-zinc-400 sm:text-xs">
                07 RULES
              </span>
            </div>

            <div className="space-y-3">
              {terms.map((term, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3.5 transition hover:border-yellow-400/15 hover:bg-white/[0.04] sm:gap-4 sm:p-4"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-yellow-400/15 bg-yellow-400/[0.08] text-xs font-black text-yellow-400 sm:h-9 sm:w-9">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <p className="pt-1 text-xs leading-6 text-zinc-300 sm:text-sm sm:leading-7">
                    {term}
                  </p>
                </div>
              ))}
            </div>

            {/* Divider */}
            <div className="my-7 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent sm:my-8" />

            {/* Loading */}
            {loading ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-8">
                <Loader2
                  size={25}
                  className="animate-spin text-yellow-400"
                />
                <p className="text-xs text-zinc-400 sm:text-sm">
                  Checking your registration status...
                </p>
              </div>
            ) : alreadyRegistered ? (

              /* Already registered */
              <div className="rounded-2xl border border-green-400/20 bg-green-400/[0.06] p-5 text-center sm:p-7">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-400/10 text-green-400">
                  <CheckCircle2 size={32} />
                </div>

                <h3 className="mt-4 text-lg font-black text-green-400 sm:text-xl">
                  Already Registered!
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-zinc-400 sm:text-sm">
                  You have already registered your interest in
                  participating in the upcoming Thrill Seekers Tournament.
                </p>

                <button
                  type="button"
                  onClick={() => router.push("/home")}
                  className="mt-5 min-h-11 w-full rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15 sm:w-auto"
                >
                  Back to Home
                </button>
              </div>

            ) : (

              /* Agreement and confirmation */
              <div>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-yellow-400/15 bg-yellow-400/[0.045] p-4 transition hover:bg-yellow-400/[0.07] sm:gap-4 sm:p-5">

                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(event) =>
                      setAgreed(event.target.checked)
                    }
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-yellow-400"
                  />

                  <span className="text-xs leading-6 text-zinc-200 sm:text-sm">
                    I have read, understood, and agree to all the
                    Terms & Conditions mentioned above.
                  </span>

                </label>

                <button
                  type="button"
                  onClick={handleConfirmRegistration}
                  disabled={!agreed || submitting}
                  className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-3.5 text-sm font-black text-black shadow-lg shadow-yellow-400/10 transition hover:bg-yellow-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none sm:min-h-14 sm:text-base"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Confirming Registration...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={19} />
                      Confirm Registration
                    </>
                  )}
                </button>

                {!agreed && (
                  <p className="mt-3 text-center text-[10px] text-zinc-600 sm:text-xs">
                    Please agree to the terms to continue.
                  </p>
                )}

              </div>
            )}

            {/* Error message */}
            {error && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4">
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-red-400"
                />
                <p className="text-xs leading-6 text-red-300 sm:text-sm">
                  {error}
                </p>
              </div>
            )}

            {/* Success message */}
            {success && (
              <div className="mt-5 rounded-xl border border-green-400/20 bg-green-400/[0.06] p-4 text-center">
                <CheckCircle2
                  size={25}
                  className="mx-auto text-green-400"
                />
                <p className="mt-2 text-sm font-bold text-green-400">
                  Registration Successful!
                </p>
                <p className="mt-2 text-xs leading-6 text-zinc-300">
                  {success}
                </p>

                <button
                  type="button"
                  onClick={() => router.push("/home")}
                  className="mt-4 min-h-11 w-full rounded-xl bg-green-400 px-5 py-3 text-sm font-bold text-black transition hover:bg-green-300 sm:w-auto"
                >
                  Back to Home
                </button>
              </div>
            )}

          </div>

          {/* Footer */}
          <div className="border-t border-white/[0.06] bg-black/20 px-5 py-4 text-center sm:px-9">
            <p className="text-[10px] font-semibold tracking-wide text-zinc-600 sm:text-xs">
              THRILL SEEKERS · PLAY FAIR. COMPETE HARD.
            </p>
          </div>

        </section>

      </div>
    </main>
  );
}
