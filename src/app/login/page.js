"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, LogIn, Terminal, User } from "lucide-react";
import { homeFor, useAuth } from "@/lib/auth";
import { Button, Field, Input } from "@/components/ui";
import Logo from "@/components/logo";

const DEMO = [
  { username: "prof1", password: "prof123", label: "Karim Haddad", role: "Enseignant" },
  { username: "etudiant1", password: "etudiant123", label: "Ahmed Ben Salah", role: "Étudiant" },
  { username: "etudiant2", password: "etudiant123", label: "Sarra Trabelsi", role: "Étudiant" },
  { username: "etudiant3", password: "etudiant123", label: "Youssef Gharbi", role: "Étudiant" },
];

const LIGNES = [
  ["$ git switch -c feature/login", "ok"],
  ["$ git add .", "ok"],
  ['$ git commit -m "Premier commit"', "ok"],
  ["$ git log --online", "ko"],
];

export default function LoginPage() {
  const { ready, user, login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && user) router.replace(homeFor(user.role));
  }, [ready, user, router]);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const u = await login(form.username.trim(), form.password);
      router.replace(homeFor(u.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* panneau de presentation */}
      <section className="relative hidden overflow-hidden bg-brand-500 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 size-80 rounded-full bg-accent-500" />
        <div className="absolute -bottom-32 -left-20 size-96 rounded-full bg-brand-400/60" />
        <div className="relative"><Logo light /></div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight">
            Vos examens de TP,<br />
            <span className="text-accent-200">commande par commande.</span>
          </h1>
          <p className="mt-4 text-brand-50">
            Inscrivez-vous, tapez vos commandes Git dans le terminal de l’examen, et recevez votre note
            dès que l’enseignant clôture l’examen.
          </p>
          <div className="mt-8 rounded-2xl bg-terminal p-5 font-mono text-sm shadow-2xl ring-1 ring-white/10">
            <div className="mb-3 flex gap-1.5">
              <span className="size-3 rounded-full bg-red-400" /><span className="size-3 rounded-full bg-accent-400" /><span className="size-3 rounded-full bg-emerald-400" />
            </div>
            {LIGNES.map(([l, s]) => (
              <p key={l} className="flex items-center justify-between gap-4 py-0.5">
                <span className={s === "ok" ? "text-brand-200" : "text-accent-300"}>{l}</span>
                <span className={s === "ok" ? "text-emerald-400" : "text-red-400"}>{s === "ok" ? "✓" : "✗"}</span>
              </p>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-brand-100">Spring Boot · Eureka · Gateway · Keycloak · RabbitMQ</p>
      </section>

      {/* formulaire */}
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h2 className="text-2xl font-bold text-slate-900">Connexion</h2>
          <p className="mt-1 text-sm text-slate-500">Utilisez votre compte Keycloak (realm examtpgit).</p>

          <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
            <Field label="Identifiant">
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input className="pl-9" autoComplete="username" required value={form.username}
                       onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="etudiant1" />
              </div>
            </Field>
            <Field label="Mot de passe">
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input className="pl-9" type="password" autoComplete="current-password" required value={form.password}
                       onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
              </div>
            </Field>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Button type="submit" size="lg" icon={LogIn} loading={loading}>Se connecter</Button>
          </form>

          <div className="mt-8">
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <Terminal className="size-3.5" /> Comptes de démonstration
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DEMO.map((d) => {
                const actif = form.username === d.username;
                return (
                  <button key={d.username} type="button"
                          onClick={() => setForm({ username: d.username, password: d.password })}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            actif ? "border-brand-500 bg-brand-50" : "border-slate-200 hover:border-brand-300 hover:bg-brand-50/50"}`}>
                    <span>
                      <span className="block text-sm font-semibold text-slate-800">{d.username}</span>
                      <span className="block text-xs text-slate-500">{d.label}</span>
                    </span>
                    {actif ? <CheckCircle2 className="size-4 text-brand-500" /> : (
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        d.role === "Enseignant" ? "bg-accent-50 text-accent-800" : "bg-brand-50 text-brand-700"}`}>{d.role}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
