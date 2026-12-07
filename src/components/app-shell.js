"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ClipboardList, FilePlus2, GraduationCap, LogOut, Menu, ShieldX, Trophy, Users, X } from "lucide-react";
import { homeFor, useAuth } from "@/lib/auth";
import { Button, Spinner, cx } from "./ui";
import Logo from "./logo";

const NAV = {
  ENSEIGNANT: [
    { href: "/enseignant", label: "Mes examens", icon: ClipboardList, exact: true },
    { href: "/enseignant/examens/nouveau", label: "Nouvel examen", icon: FilePlus2 },
    { href: "/enseignant/etudiants", label: "Étudiants", icon: Users },
  ],
  ETUDIANT: [
    { href: "/etudiant", label: "Examens", icon: ClipboardList, exact: true },
    { href: "/etudiant/notes", label: "Mes copies et notes", icon: Trophy },
  ],
};

const ROLE_LABEL = { ENSEIGNANT: "Enseignant", ETUDIANT: "Étudiant" };

// Mise en page des espaces connectes + garde de role
export default function AppShell({ role, children }) {
  const { ready, user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  if (!ready || !user) return <Spinner />;

  if (user.role !== role) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <ShieldX className="size-10 text-red-500" />
        <div>
          <p className="text-lg font-semibold">Accès réservé : {ROLE_LABEL[role]}</p>
          <p className="text-sm text-slate-500">Vous êtes connecté en tant que {ROLE_LABEL[user.role]}.</p>
        </div>
        <Button onClick={() => router.replace(homeFor(user.role))}>Aller à mon espace</Button>
      </div>
    );
  }

  const isActive = (item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href));

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV[role].map((item) => (
        <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
              className={cx(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive(item) ? "bg-brand-500 text-white shadow-sm shadow-brand-500/30" : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
              )}>
          <item.icon className="size-4.5" />
          {item.label}
        </Link>
      ))}
    </nav>
  );

  const profil = (
    <div className="m-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-full bg-accent-500 text-sm font-bold text-white">
          {(user.name ?? user.username).slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-800">{user.name}</p>
          <p className="flex items-center gap-1 truncate text-xs text-slate-500">
            <GraduationCap className="size-3.5" /> {ROLE_LABEL[user.role]} · {user.username}
          </p>
        </div>
      </div>
      <Button variant="secondary" size="sm" icon={LogOut} className="mt-3 w-full"
              onClick={async () => { await logout(); router.replace("/login"); }}>
        Se déconnecter
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-white lg:flex">
      {/* barre laterale (bureau) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="px-5 py-5"><Logo /></div>
        {nav}
        {profil}
      </aside>

      {/* barre du haut (mobile) */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" onClick={() => setOpen(true)} aria-label="Ouvrir le menu">
          <Menu className="size-5" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="flex h-full w-72 flex-col bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-5">
              <Logo />
              <button className="rounded-lg p-1 text-slate-500 hover:bg-slate-100" onClick={() => setOpen(false)} aria-label="Fermer le menu">
                <X className="size-5" />
              </button>
            </div>
            {nav}
            {profil}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 bg-gradient-to-b from-brand-50/50 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
