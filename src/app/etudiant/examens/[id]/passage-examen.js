"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, CloudOff, Loader2, Send, Timer, UserPlus } from "lucide-react";
import { etudiantApi, examenApi, soumissionApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { compteARebours, formatDate, parseDate } from "@/lib/format";
import { Badge, Button, Card, ConfirmModal, ErrorBox, Spinner, cx } from "@/components/ui";
import { useToast } from "@/components/toast";

// Un seul "demarrer" par examen, meme si React (mode strict) monte le composant deux fois
const demarrages = new Map();
function demarrer(examenId) {
  if (!demarrages.has(examenId)) {
    const p = soumissionApi.demarrer(examenId).finally(() => setTimeout(() => demarrages.delete(examenId), 2000));
    demarrages.set(examenId, p);
  }
  return demarrages.get(examenId);
}

const DELAI_SAUVEGARDE = 1200;

export default function PassageExamen({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();

  const [etat, setEtat] = useState({ loading: true, error: null });
  const [copie, setCopie] = useState(null);
  const [examen, setExamen] = useState(null);
  const [reponses, setReponses] = useState({}); // exerciceId -> commande
  const [sale, setSale] = useState(new Set()); // exercices modifies non enregistres
  const [sauvegarde, setSauvegarde] = useState("ok"); // ok | attente | encours | erreur
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [confirmer, setConfirmer] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const timer = useRef(null);
  const reponsesRef = useRef(reponses);
  const saleRef = useRef(sale);
  useEffect(() => { reponsesRef.current = reponses; saleRef.current = sale; });

  // 1. demarrer (ou reprendre) la copie, 2. lire le sujet sans solutions
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        // etudiant-service : evite un 403 de soumission-service si l'etudiant n'est pas inscrit
        if (user && !(await etudiantApi.verifier(user.username, id))) {
          if (!annule) setEtat({ loading: false, error: null, nonInscrit: true });
          return;
        }
        const { data: c, status } = await demarrer(id);
        const x = await examenApi.passage(id);
        if (annule) return;
        setCopie(c);
        setExamen(x);
        setReponses(Object.fromEntries(c.reponses.map((r) => [r.exerciceId, r.commande ?? ""])));
        setEtat({ loading: false, error: null });
        if (status === 201) toast("Examen démarré, bon courage !");
      } catch (error) {
        if (!annule) setEtat({ loading: false, error });
      }
    })();
    return () => { annule = true; };
  }, [id, toast, user]);

  // horloge du compte a rebours
  useEffect(() => {
    const t = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const limite = copie ? parseDate(copie.dateLimite).getTime() : 0;
  const restant = limite - maintenant;
  const tempsEcoule = copie && restant <= 0;

  const enregistrer = useCallback(async () => {
    clearTimeout(timer.current);
    const ids = [...saleRef.current];
    if (!copie || !ids.length) return true;
    setSauvegarde("encours");
    const envoye = Object.fromEntries(ids.map((i) => [i, reponsesRef.current[i]]));
    try {
      const c = await soumissionApi.enregistrer(copie.id,
        ids.map((exerciceId) => ({ exerciceId: Number(exerciceId), commande: envoye[exerciceId] })));
      setCopie(c);
      // reste "modifie" seulement ce qui a encore change pendant l'envoi
      const n = new Set(saleRef.current);
      ids.forEach((i) => { if (reponsesRef.current[i] === envoye[i]) n.delete(i); });
      setSale(n);
      setSauvegarde(n.size ? "attente" : "ok");
      return true;
    } catch (e) {
      setSauvegarde("erreur");
      toast(e.message, "error");
      return false;
    }
  }, [copie, toast]);

  function taper(exerciceId, valeur) {
    setReponses((r) => ({ ...r, [exerciceId]: valeur }));
    setSale((s) => new Set(s).add(String(exerciceId)));
    setSauvegarde("attente");
    clearTimeout(timer.current);
    timer.current = setTimeout(enregistrer, DELAI_SAUVEGARDE);
  }

  // avertir avant de quitter avec des reponses non enregistrees
  useEffect(() => {
    const avant = (e) => { if (saleRef.current.size) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", avant);
    return () => window.removeEventListener("beforeunload", avant);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function rendre() {
    setEnvoi(true);
    if (!tempsEcoule && !(await enregistrer())) { setEnvoi(false); return; }
    try {
      await soumissionApi.soumettre(copie.id);
      setSale(new Set());
      toast("Copie rendue ! La note sera disponible à la clôture.");
      router.replace("/etudiant/notes");
    } catch (e) {
      toast(e.message, "error");
      setEnvoi(false);
      setConfirmer(false);
    }
  }

  async function sInscrire() {
    setEtat({ loading: true, error: null });
    try {
      await etudiantApi.inscrire(id);
      toast("Inscription enregistrée");
      setEtat({ loading: false, error: null, inscrit: true });
    } catch (error) {
      setEtat({ loading: false, error });
    }
  }

  if (etat.loading) return <Spinner label="Démarrage de l’examen…" />;
  if (etat.inscrit) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card className="p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-emerald-500" />
          <p className="mt-3 font-semibold text-slate-900">Vous êtes inscrit.</p>
          <p className="mt-1 text-sm text-slate-500">Revenez à la liste des examens pour le commencer.</p>
          <Link href="/etudiant" className="mt-4 inline-block"><Button icon={ArrowLeft}>Mes examens</Button></Link>
        </Card>
      </div>
    );
  }
  if (etat.nonInscrit) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card className="p-6 text-center">
          <UserPlus className="mx-auto size-10 text-accent-500" />
          <p className="mt-3 font-semibold text-slate-900">Vous n’êtes pas inscrit à cet examen</p>
          <p className="mt-1 text-sm text-slate-500">Inscrivez-vous d’abord, puis démarrez l’examen depuis la liste.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/etudiant"><Button variant="secondary" icon={ArrowLeft}>Retour</Button></Link>
            <Button variant="accent" icon={UserPlus} onClick={sInscrire}>S’inscrire</Button>
          </div>
        </Card>
      </div>
    );
  }
  if (etat.error) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <ErrorBox error={etat.error} />
        <div className="mt-4 flex gap-2">
          <Link href="/etudiant"><Button variant="secondary" icon={ArrowLeft}>Retour aux examens</Button></Link>
          {etat.error.status === 409 && <Link href="/etudiant/notes"><Button>Voir mes copies</Button></Link>}
        </div>
      </div>
    );
  }

  const exercices = [...examen.exercices].sort((a, b) => a.ordre - b.ordre);
  const repondus = exercices.filter((e) => (reponses[e.id] ?? "").trim()).length;
  const urgent = restant < 5 * 60_000;
  const prompt = `${user?.username ?? "etudiant"}@examtpgit:~/tp$`;

  return (
    <>
      {/* barre fixe : temps restant, progression, sauvegarde */}
      <div className="sticky top-[61px] z-30 -mx-4 -mt-6 mb-6 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:-mt-10 lg:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full min-w-0 sm:w-auto sm:flex-1">
            <p className="truncate font-semibold text-slate-900">{examen.titre}</p>
            <p className="text-xs text-slate-500">{repondus}/{exercices.length} réponses · {examen.pointsTotal} pts</p>
          </div>
          <EtatSauvegarde etat={sauvegarde} />
          <span className={cx("flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-lg font-bold tabular-nums",
            tempsEcoule ? "bg-red-50 text-red-600" : urgent ? "bg-accent-50 text-accent-700" : "bg-brand-50 text-brand-700")}>
            <Timer className="size-5" />{compteARebours(restant)}
          </span>
          <Button variant="accent" icon={Send} className="ml-auto" onClick={() => setConfirmer(true)}>Rendre ma copie</Button>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500 transition-all" style={{ width: `${(repondus / exercices.length) * 100}%` }} />
        </div>
      </div>

      {tempsEcoule && (
        <div role="alert" className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="size-5" /> Temps écoulé depuis le {formatDate(copie.dateLimite)} : les réponses ne sont plus modifiables. Rendez votre copie.
        </div>
      )}
      {examen.description && <p className="mb-6 text-slate-600">{examen.description}</p>}

      <div className="flex flex-col gap-5">
        {exercices.map((ex) => {
          const valeur = reponses[ex.id] ?? "";
          const pasGit = valeur.trim() && !/^git(\s|$)/.test(valeur.trim());
          return (
            <Card key={ex.id} className="overflow-hidden">
              <div className="flex items-start gap-4 p-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-500 text-sm font-bold text-white">{ex.ordre}</span>
                <p className="flex-1 pt-1.5 text-slate-800">{ex.enonce}</p>
                <Badge color="accent">{ex.points} pts</Badge>
              </div>
              <label className="flex items-center gap-2 bg-terminal px-5 py-3.5 font-mono text-sm">
                <span className="hidden shrink-0 text-emerald-400 sm:inline">{prompt}</span>
                <span className="shrink-0 text-emerald-400 sm:hidden">$</span>
                <input
                  className="min-w-0 flex-1 bg-transparent text-brand-100 caret-accent-400 placeholder:text-slate-500 focus:outline-none disabled:opacity-60"
                  value={valeur} disabled={tempsEcoule} spellCheck={false} autoComplete="off" autoCapitalize="off"
                  placeholder="git …" aria-label={`Commande pour l’exercice ${ex.ordre}`}
                  onChange={(e) => taper(ex.id, e.target.value)}
                  onBlur={() => saleRef.current.size && enregistrer()}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); enregistrer(); } }}
                />
                {sale.has(String(ex.id)) ? <span className="size-2 rounded-full bg-accent-400" title="Non enregistré" />
                  : valeur.trim() ? <CheckCircle2 className="size-4 text-emerald-400" aria-label="Enregistré" /> : null}
              </label>
              {pasGit && <p className="bg-accent-50 px-5 py-1.5 text-xs text-accent-800">Attention : la réponse attendue est une commande qui commence par « git ».</p>}
            </Card>
          );
        })}
      </div>

      <ConfirmModal open={confirmer} onClose={() => setConfirmer(false)} onConfirm={rendre} loading={envoi}
        title="Rendre ma copie" variant="accent" confirmLabel="Rendre définitivement">
        Vous avez répondu à {repondus} exercice(s) sur {exercices.length}. Une fois rendue, la copie ne peut plus être modifiée.
        La note sera calculée automatiquement à la clôture de l’examen.
      </ConfirmModal>
    </>
  );
}

function EtatSauvegarde({ etat }) {
  const m = {
    ok: { icon: CheckCircle2, cls: "text-emerald-600", label: "Enregistré" },
    attente: { icon: Loader2, cls: "text-accent-600", label: "Modifié…", spin: false },
    encours: { icon: Loader2, cls: "text-brand-600", label: "Enregistrement…", spin: true },
    erreur: { icon: CloudOff, cls: "text-red-600", label: "Non enregistré" },
  }[etat];
  return (
    <span className={cx("hidden items-center gap-1 text-xs font-semibold sm:flex", m.cls)} aria-live="polite">
      <m.icon className={cx("size-4", m.spin && "animate-spin")} />{m.label}
    </span>
  );
}
