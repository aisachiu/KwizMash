"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { api } from "@/lib/client";

type AuthStatus = {
  googleConfigured: boolean;
  googleEnabled: boolean;
  phoneEnabled: boolean;
  demoAuthEnabled: boolean;
};

export default function SignInPage() {
  const router = useRouter();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [email, setEmail] = useState("admin@kwizmash.local");
  const [name, setName] = useState("Prototype admin");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api<AuthStatus>("/api/auth-status")
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  async function demoSignIn(event: FormEvent) {
    event.preventDefault();
    setError("");
    const result = await signIn("demo", { email, name, callbackUrl: "/admin", redirect: false });
    if (result?.error) {
      setError("That account is not on the prototype allowlist.");
      return;
    }
    router.push("/admin");
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-6 px-5 py-12">
      <h1 className="text-4xl">Sign in</h1>
      <p className="text-[#f4efe4]/80">
        Guests join with a nickname only. Sign-in is for hosts and the super admin.
      </p>

      <button
        type="button"
        disabled={!status?.googleConfigured || !status.googleEnabled}
        onClick={() => signIn("google", { callbackUrl: "/admin" })}
        className="rounded-2xl bg-white px-5 py-4 font-bold text-[#12352c] disabled:opacity-50"
      >
        Continue with Google
      </button>
      {!status?.googleConfigured ? (
        <p className="text-sm text-[#f4efe4]/70">
          Google sign-in is preferred and wired, but this deploy has no Google client ID or secret yet.
        </p>
      ) : null}

      <form
        className="flex flex-col gap-3 rounded-3xl bg-black/20 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          setError("Phone sign-in is stubbed until an SMS provider is connected.");
        }}
      >
        <label className="text-sm font-semibold uppercase tracking-wide">
          Phone number
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-white/20 bg-black/20 px-4 py-3"
            placeholder="+852…"
            disabled={!status?.phoneEnabled}
          />
        </label>
        <button
          type="submit"
          className="rounded-2xl border border-white/30 px-4 py-3 font-bold disabled:opacity-50"
          disabled={!status?.phoneEnabled}
        >
          Text me a code
        </button>
        <p className="text-sm text-[#f4efe4]/70">
          Phone sign-in is feasible with SMS, and it stays off until Twilio-style credentials exist.
        </p>
      </form>

      {status?.demoAuthEnabled ? (
        <form onSubmit={demoSignIn} className="flex flex-col gap-3 rounded-3xl bg-black/20 p-5">
          <p className="font-semibold">Prototype demo sign-in</p>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="rounded-2xl border border-white/20 bg-black/20 px-4 py-3"
          />
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rounded-2xl border border-white/20 bg-black/20 px-4 py-3"
          />
          <button type="submit" className="rounded-2xl bg-[#f4c430] px-4 py-3 font-bold text-[#12352c]">
            Continue as demo user
          </button>
        </form>
      ) : null}
      {error ? <p className="text-[#ffb4b4]">{error}</p> : null}
    </main>
  );
}
