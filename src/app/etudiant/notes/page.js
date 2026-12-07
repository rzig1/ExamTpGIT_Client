"use client";

import { useState } from "react";
import { Check, ChevronDown, Clock, Trophy, X } from "lucide-react";
import { soumissionApi } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatDate, formatNote } from "@/lib/format";
import { Card, Cmd, EmptyState, ErrorBox, PageHeader, Spinner, cx } from "@/components/ui";
import { StatutSoumission } from "@/components/status";

function couleurNote(n) {
  if (n >= 14) return "from-emerald-500 to-emerald-400";
  if (n >= 10) return "from-brand-500 to-brand-400";
  return "from-accent-600 to-accent-400";
}

export default function MesNotes() {
  const { data, loading, error, reload } = useApi(() => soumissionApi.mesSoumissions());
  const [ouverte, setOuverte] = useState(null);

  return (
    <>
      <PageHeader title="Mes copies et notes" subtitle="La note et la correction apparaissent quand l’enseignant clôture l’examen." />
      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? (
        <Card><EmptyState icon={Trophy} title="Aucune copie">Vos copies apparaîtront ici après avoir commencé un examen.</EmptyState></Card>
      ) : (
        <div className="flex flex-col gap-4">
          {data.map((s) => {
            const corrigee = s.statut === "CORRIGEE";
            const justes = s.reponses.filter((r) => r.correcte).length;
            return (
              <Card key={s.id} className="overflow-hidden">
                <button className="flex w-full flex-wrap items-center gap-4 p-5 text-left"
                        onClick={() => setOuverte(ouverte === s.id ? null : s.id)} aria-expanded={ouverte === s.id}>
                  <div className={cx("grid size-16 shrink-0 place-items-center rounded-2xl text-white shadow-md",
                    corrigee ? `bg-gradient-to-br ${couleurNote(s.note)}` : "bg-slate-100 text-slate-400")}>
                    {corrigee ? <span className="text-xl font-extrabold">{formatNote(s.note)}</span> : <Clock className="size-6" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{s.examenTitre}</p>
                    <p className="text-xs text-slate-500">
                      {s.dateSoumission ? `Rendue le ${formatDate(s.dateSoumission)}` : `Commencée le ${formatDate(s.dateDebut)}`}
                      {corrigee && ` · ${justes}/${s.reponses.length} commandes justes`}
                    </p>
                  </div>
                  <StatutSoumission statut={s.statut} />
                  {corrigee && <span className="text-sm font-semibold text-slate-500">/20</span>}
                  <ChevronDown className={cx("size-4 text-slate-400 transition-transform", ouverte === s.id && "rotate-180")} />
                </button>
                {ouverte === s.id && (
                  <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                    {!corrigee && (
                      <p className="mb-3 text-sm text-slate-500">
                        {s.statut === "EN_COURS" ? "Copie en cours : terminez-la depuis la page Examens." : "Copie rendue : la correction sera visible après la clôture."}
                      </p>
                    )}
                    <ol className="flex flex-col gap-2">
                      {s.reponses.map((r, i) => (
                        <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-2.5 ring-1 ring-slate-200">
                          <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
                          {r.commande ? <Cmd tone={!corrigee ? "default" : r.correcte ? "ok" : "ko"}>{r.commande}</Cmd>
                            : <span className="text-xs italic text-slate-400">sans réponse</span>}
                          {corrigee && (
                            <span className={cx("ml-auto inline-flex items-center gap-1 text-sm font-semibold", r.correcte ? "text-emerald-600" : "text-red-600")}>
                              {r.correcte ? <Check className="size-4" /> : <X className="size-4" />}{r.pointsObtenus} pt(s)
                            </span>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
