"use client";

import { FormEvent, useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { api } from "@/lib/client";
import type { AccountRecord, AdminSettings, GroupRecord } from "@/lib/types";

type AdminPayload = {
  settings: AdminSettings;
  capabilities: { googleConfigured: boolean; phoneConfigured: boolean };
  storageMode: string;
  unfinished: string[];
};

export default function AdminPage() {
  const { data: session, status } = useSession();
  const [payload, setPayload] = useState<AdminPayload | null>(null);
  const [error, setError] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [groupName, setGroupName] = useState("");

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    api<AdminPayload>("/api/admin")
      .then((next) => {
        if (!cancelled) {
          setPayload(next);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load admin");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  async function save(settings: AdminSettings) {
    const next = await api<{ settings: AdminSettings }>("/api/admin", {
      method: "PUT",
      body: JSON.stringify(settings),
    });
    setPayload((current) => (current ? { ...current, settings: next.settings } : current));
  }

  async function addAccount(event: FormEvent) {
    event.preventDefault();
    if (!payload || !accountEmail.includes("@")) return;
    const account: AccountRecord = {
      email: accountEmail.trim().toLowerCase(),
      name: accountEmail.split("@")[0],
      role: "host",
      authMethods: ["google", "demo"],
    };
    await save({ ...payload.settings, accounts: [...payload.settings.accounts, account] });
    setAccountEmail("");
  }

  async function addGroup(event: FormEvent) {
    event.preventDefault();
    if (!payload || !groupName.trim()) return;
    const group: GroupRecord = {
      id: groupName.trim().toLowerCase().replace(/\s+/g, "-"),
      name: groupName.trim(),
      memberEmails: [],
    };
    await save({ ...payload.settings, groups: [...payload.settings.groups, group] });
    setGroupName("");
  }

  if (status === "loading") return <main className="p-8">Checking sign-in…</main>;
  if (status !== "authenticated") {
    return (
      <main className="mx-auto max-w-lg px-5 py-12">
        <h1 className="text-3xl">Admin</h1>
        <p className="mt-3">Sign in with the super admin account to open this stub.</p>
        <a href="/sign-in" className="mt-4 inline-block underline">
          Go to sign in
        </a>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-6 px-5 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl">Super admin</h1>
          <p className="mt-2 text-[#f4efe4]/75">
            Signed in as {session?.user?.email}. Role rules are still a stub.
          </p>
        </div>
        <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="underline">
          Sign out
        </button>
      </div>
      {error ? <p className="text-[#ffb4b4]">{error}</p> : null}
      {payload ? (
        <>
          <section className="rounded-3xl bg-black/20 p-5">
            <h2 className="text-2xl">Games and auth</h2>
            <label className="mt-3 flex items-center gap-2">
              <input
                type="checkbox"
                checked={payload.settings.tapQuizEnabled}
                onChange={(event) =>
                  save({ ...payload.settings, tapQuizEnabled: event.target.checked })
                }
              />
              Tap Quiz enabled
            </label>
            <label className="mt-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={payload.settings.googleEnabled}
                onChange={(event) =>
                  save({ ...payload.settings, googleEnabled: event.target.checked })
                }
              />
              Google sign-in enabled
            </label>
            <label className="mt-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={payload.settings.phoneEnabled}
                onChange={(event) =>
                  save({ ...payload.settings, phoneEnabled: event.target.checked })
                }
              />
              Phone sign-in enabled (stub)
            </label>
            <label className="mt-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={payload.settings.demoAuthEnabled}
                onChange={(event) =>
                  save({ ...payload.settings, demoAuthEnabled: event.target.checked })
                }
              />
              Demo sign-in enabled
            </label>
            <p className="mt-3 text-sm text-[#f4efe4]/70">Storage: {payload.storageMode}</p>
          </section>

          <section className="rounded-3xl bg-black/20 p-5">
            <h2 className="text-2xl">Accounts</h2>
            <ul className="mt-3 space-y-2">
              {payload.settings.accounts.map((account) => (
                <li key={account.email}>
                  {account.name} · {account.email} · {account.role}
                </li>
              ))}
            </ul>
            <form onSubmit={addAccount} className="mt-3 flex gap-2">
              <input
                value={accountEmail}
                onChange={(event) => setAccountEmail(event.target.value)}
                placeholder="host@example.com"
                className="flex-1 rounded-2xl border border-white/20 bg-black/20 px-3 py-2"
              />
              <button type="submit" className="rounded-2xl bg-[#f4c430] px-3 py-2 font-bold text-[#12352c]">
                Add
              </button>
            </form>
          </section>

          <section className="rounded-3xl bg-black/20 p-5">
            <h2 className="text-2xl">Groups</h2>
            <ul className="mt-3 space-y-2">
              {payload.settings.groups.map((group) => (
                <li key={group.id}>{group.name}</li>
              ))}
            </ul>
            <form onSubmit={addGroup} className="mt-3 flex gap-2">
              <input
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                placeholder="Cousins"
                className="flex-1 rounded-2xl border border-white/20 bg-black/20 px-3 py-2"
              />
              <button type="submit" className="rounded-2xl bg-[#f4c430] px-3 py-2 font-bold text-[#12352c]">
                Add group
              </button>
            </form>
          </section>

          <section className="rounded-3xl bg-black/20 p-5">
            <h2 className="text-2xl">Unfinished</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#f4efe4]/80">
              {payload.unfinished.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </main>
  );
}
