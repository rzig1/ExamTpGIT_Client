"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarClock, ChevronRight, ClipboardList, FilePlus2, ListChecks, Lock, Send } from "lucide-react";
import { examenApi } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatDate, formatDuree } from "@/lib/format";
import { Button, Card, EmptyState, ErrorBox, PageHeader, Spinner, Stat, cx } from "@/components/ui";
import { StatutExamen } from "@/components/status";

const FILTRES = [
  { key: "TOUS", label: "Tous" },
  { key: "BROUILLON", label: "Brouillons" },
  { key: "PUBLIE", label: "Publiés" },
  { key: "CLOTURE", label: "Clôturés" },
];

export default function MesExamens() {
  const { data: examens, loading, error, reload } = useApi(() => examenApi.mesExamens());
  const [filtre, setFiltre] = useState("TOUS");

  const compte = (s) => examens?.filter((x) => x.statut === s).length ?? 0;
  const liste = (examens ?? []).filter((x) => filtre === "TOUS" || x.statut === filtre);

  return (
    <>
      <PageHeader title="Mes examens" subtitle="Créez vos examens de commandes Git, publiez-les puis clôturez-les pour noter les copies."
        actions={<Link href="/enseignant/examens/nouveau"><Button variant="accent" icon={FilePlus2}>Nouvel examen</Button></Link>} />

      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Examens" value={examens.length} icon={ClipboardList} />
            <Stat label="Brouillons" value={compte("BROUILLON")} icon={ListChecks} tone="slate" />
            <Stat label="Publiés" value={compte("PUBLIE")} icon={Send} tone="brand" />
            <Stat label="Clôturés" value={compte("CLOTURE")} icon={Lock} tone="accent" />
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {FILTRES.map((f) => (
              <button key={f.key} onClick={() => setFiltre(f.key)}
                      className={cx("rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                        filtre === f.key ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700")}>
                {f.label}
              </button>
            ))}
          </div>

          {liste.length === 0 ? (
            <Card><EmptyState title="Aucun examen" action={<Link href="/enseignant/examens/nouveau"><Button icon={FilePlus2}>Créer un examen</Button></Link>}>
              Commencez par créer un examen, ajoutez des exercices puis publiez-le.
            </EmptyState></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {liste.map((x) => (
                <Link key={x.id} href={`/enseignant/examens/${x.id}`} className="group">
                  <Card className="h-full p-5 transition-shadow group-hover:shadow-md group-hover:ring-1 group-hover:ring-brand-200">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{x.titre}</h3>
                      <StatutExamen statut={x.statut} />
                    </div>
                    {x.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{x.description}</p>}
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><CalendarClock className="size-3.5" />{formatDate(x.dateDebut)}</span>
                      <span>{formatDuree(x.dureeMinutes)}</span>
                      <span>{x.exercices.length} exercice(s) · {x.pointsTotal} pts</span>
                      <ChevronRight className="ml-auto size-4 text-slate-300 group-hover:text-brand-500" />
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
