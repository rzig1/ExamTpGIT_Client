"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock, CheckCircle2, ClipboardList, Hourglass, ListChecks, LogOut, PlayCircle, Send, Trophy, UserPlus,
} from "lucide-react";
import { etudiantApi, examenApi, soumissionApi } from "@/lib/api";
import { useAction, useApi } from "@/lib/useApi";
import { formatDate, formatDuree, formatNote, phaseExamen } from "@/lib/format";
import { Badge, Button, Card, ConfirmModal, EmptyState, ErrorBox, PageHeader, Spinner, Stat } from "@/components/ui";
import { PhaseExamen, StatutSoumission } from "@/components/status";
import { useToast } from "@/components/toast";

const SECTIONS = [
  { phase: "OUVERT", titre: "Ouverts maintenant" },
  { phase: "A_VENIR", titre: "À venir" },
  { phase: "TERMINE", titre: "Période terminée (en attente de clôture)" },
];

export default function EspaceEtudiant() {
  const router = useRouter();
  const toast = useToast();
  const { pending, run } = useAction(toast);
  const [aDemarrer, setADemarrer] = useState(null);
  const { data, loading, error, reload } = useApi(async () => {
    const [profil, examens, inscriptions, copies] = await Promise.all([
      etudiantApi.me(), examenApi.disponibles(), etudiantApi.mesInscriptions(), soumissionApi.mesSoumissions(),
    ]);
    return { profil, examens, inscriptions, copies };
  });

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const { profil, examens, inscriptions, copies } = data;
  const inscrit = new Set(inscriptions.map((i) => i.examenId));
  const copieDe = Object.fromEntries(copies.map((c) => [c.examenId, c]));
  const corrigees = copies.filter((c) => c.statut === "CORRIGEE");
  const moyenne = corrigees.length ? corrigees.reduce((a, c) => a + c.note, 0) / corrigees.length : null;

  async function inscrire(x) {
    const r = await run(`i${x.id}`, () => etudiantApi.inscrire(x.id), `Inscription à « ${x.titre} » enregistrée`);
    if (r.ok) reload({ silencieux: true });
  }
  async function desinscrire(x) {
    const r = await run(`d${x.id}`, () => etudiantApi.desinscrire(x.id), `Désinscription de « ${x.titre} »`);
    if (r.ok) reload({ silencieux: true });
  }

  return (
    <>
      <PageHeader title={`Bonjour ${profil.prenom} 👋`}
        subtitle="Inscrivez-vous aux examens publiés, puis passez-les pendant leur période d’ouverture." />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Examens disponibles" value={examens.length} icon={ClipboardList} />
        <Stat label="Mes inscriptions" value={inscriptions.length} icon={UserPlus} tone="accent" />
        <Stat label="Moyenne /20" value={formatNote(moyenne == null ? null : Math.round(moyenne * 100) / 100)} icon={Trophy} tone="green"
              hint={`${corrigees.length} copie(s) corrigée(s)`} />
      </div>

      {examens.length === 0 && (
        <Card><EmptyState icon={ClipboardList} title="Aucun examen publié pour le moment" /></Card>
      )}

      {SECTIONS.map(({ phase, titre }) => {
        const liste = examens.filter((x) => phaseExamen(x) === phase);
        if (!liste.length) return null;
        return (
          <section key={phase} className="mb-8">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{titre}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {liste.map((x) => {
                const estInscrit = inscrit.has(x.id);
                const copie = copieDe[x.id];
                return (
                  <Card key={x.id} className={phase === "OUVERT" ? "p-5 ring-1 ring-brand-200" : "p-5"}>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-slate-900">{x.titre}</h3>
                      <PhaseExamen statut={phase} />
                    </div>
                    {x.description && <p className="mt-1 text-sm text-slate-500">{x.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><CalendarClock className="size-3.5" />{formatDate(x.dateDebut)} → {formatDate(x.dateFin)}</span>
                      <span className="flex items-center gap-1"><Hourglass className="size-3.5" />{formatDuree(x.dureeMinutes)}</span>
                      <span className="flex items-center gap-1"><ListChecks className="size-3.5" />{x.nbExercices} exercices · {x.pointsTotal} pts</span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {estInscrit ? <Badge color="green" icon={CheckCircle2}>Inscrit</Badge> : <Badge>Non inscrit</Badge>}
                      {copie && <StatutSoumission statut={copie.statut} />}
                      <div className="ml-auto flex gap-2">
                        {!estInscrit && phase !== "TERMINE" && (
                          <Button size="sm" variant="accent" icon={UserPlus} loading={pending === `i${x.id}`} onClick={() => inscrire(x)}>S’inscrire</Button>
                        )}
                        {estInscrit && phase === "A_VENIR" && (
                          <Button size="sm" variant="dangerGhost" icon={LogOut} loading={pending === `d${x.id}`} onClick={() => desinscrire(x)}>Se désinscrire</Button>
                        )}
                        {estInscrit && phase === "OUVERT" && !copie && (
                          <Button size="sm" icon={PlayCircle} onClick={() => setADemarrer(x)}>Commencer</Button>
                        )}
                        {copie?.statut === "EN_COURS" && phase === "OUVERT" && (
                          <Link href={`/etudiant/examens/${x.id}`}><Button size="sm" variant="accent" icon={PlayCircle}>Reprendre</Button></Link>
                        )}
                        {copie && copie.statut !== "EN_COURS" && (
                          <Link href="/etudiant/notes"><Button size="sm" variant="secondary" icon={Send}>Ma copie</Button></Link>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}

      <ConfirmModal open={!!aDemarrer} onClose={() => setADemarrer(null)} confirmLabel="Commencer maintenant"
        onConfirm={() => router.push(`/etudiant/examens/${aDemarrer.id}`)} title={`Commencer « ${aDemarrer?.titre} »`}>
        Le compte à rebours de {formatDuree(aDemarrer?.dureeMinutes)} démarre dès maintenant
        (sans dépasser la fermeture de l’examen, le {formatDate(aDemarrer?.dateFin)}).
        Vos réponses sont enregistrées automatiquement.
      </ConfirmModal>
    </>
  );
}
