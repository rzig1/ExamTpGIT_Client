"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, CalendarClock, Check, ChevronDown, Clock, FileEdit, Hourglass, ListChecks, Lock, Pencil,
  Plus, RotateCw, Send, Terminal, Trash2, Trophy, Users, X,
} from "lucide-react";
import { etudiantApi, examenApi, soumissionApi } from "@/lib/api";
import { useAction, useApi } from "@/lib/useApi";
import { alternatives, formatDate, formatDuree, formatNote } from "@/lib/format";
import {
  Badge, Button, Card, CardHeader, Cmd, ConfirmModal, EmptyState, ErrorBox, Modal, PageHeader, Spinner, Stat, cx,
} from "@/components/ui";
import { StatutExamen, StatutSoumission } from "@/components/status";
import { useToast } from "@/components/toast";
import ExamenForm from "@/components/examen-form";
import ExerciceForm from "@/components/exercice-form";

const ETAPES = [
  { statut: "BROUILLON", label: "Brouillon", icon: FileEdit },
  { statut: "PUBLIE", label: "Publié", icon: Send },
  { statut: "CLOTURE", label: "Clôturé et noté", icon: Lock },
];

export default function ExamenDetail({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { pending, run } = useAction(toast);
  const { data: examen, loading, error, reload, setData } = useApi(() => examenApi.examen(id), [id]);
  const [onglet, setOnglet] = useState("exercices");
  const [modal, setModal] = useState(null); // {type:"examen"|"exercice"|"publier"|"cloturer"|"supprimer"|"supprimerEx", exercice?}

  if (loading) return <Spinner />;
  if (error) return (
    <>
      <Retour />
      <ErrorBox error={error} onRetry={reload} />
    </>
  );

  const brouillon = examen.statut === "BROUILLON";
  const exercices = [...examen.exercices].sort((a, b) => a.ordre - b.ordre);
  const fermer = () => setModal(null);

  async function modifierExamen(body) {
    const r = await run("examen", () => examenApi.modifier(id, body), "Examen modifié");
    if (r.ok) { setData(r.data); fermer(); }
  }

  async function enregistrerExercice(body) {
    const ex = modal.exercice;
    const r = await run("exercice",
      () => (ex ? examenApi.modifierExercice(id, ex.id, body) : examenApi.ajouterExercice(id, body)),
      ex ? "Exercice modifié" : "Exercice ajouté");
    if (r.ok) { fermer(); reload({ silencieux: true }); }
  }

  async function supprimerExercice() {
    const r = await run("supprimerEx", () => examenApi.supprimerExercice(id, modal.exercice.id), "Exercice supprimé");
    if (r.ok) { fermer(); reload({ silencieux: true }); }
  }

  async function publier() {
    const r = await run("publier", () => examenApi.publier(id), "Examen publié : les étudiants peuvent s’inscrire");
    if (r.ok) { setData(r.data); fermer(); }
  }

  async function cloturer() {
    const r = await run("cloturer", () => examenApi.cloturer(id), "Examen clôturé : correction automatique lancée");
    if (r.ok) { setData(r.data); fermer(); setOnglet("copies"); }
  }

  async function supprimer() {
    const r = await run("supprimer", () => examenApi.supprimer(id), "Examen supprimé");
    if (r.ok) router.replace("/enseignant");
  }

  const etapeCourante = ETAPES.findIndex((e) => e.statut === examen.statut);

  return (
    <>
      <PageHeader
        back={<Retour />}
        title={examen.titre}
        subtitle={examen.description}
        actions={
          <>
            {brouillon && (
              <>
                <Button variant="dangerGhost" icon={Trash2} onClick={() => setModal({ type: "supprimer" })}>Supprimer</Button>
                <Button variant="secondary" icon={Pencil} onClick={() => setModal({ type: "examen" })}>Modifier</Button>
                <Button icon={Send} onClick={() => setModal({ type: "publier" })} disabled={!exercices.length}
                        title={exercices.length ? undefined : "Ajoutez au moins un exercice"}>Publier</Button>
              </>
            )}
            {examen.statut === "PUBLIE" && (
              <Button variant="accent" icon={Lock} onClick={() => setModal({ type: "cloturer" })}>Clôturer et noter</Button>
            )}
          </>
        }
      />

      {/* cycle de vie */}
      <Card className="mb-6 p-4">
        <ol className="flex flex-wrap items-center gap-2 sm:gap-0">
          {ETAPES.map((e, i) => {
            const fait = i < etapeCourante, courant = i === etapeCourante;
            return (
              <li key={e.statut} className="flex flex-1 items-center gap-2">
                <span className={cx("grid size-8 shrink-0 place-items-center rounded-full",
                  courant ? (e.statut === "CLOTURE" ? "bg-accent-500 text-white" : "bg-brand-500 text-white")
                    : fait ? "bg-brand-100 text-brand-600" : "bg-slate-100 text-slate-400")}>
                  {fait ? <Check className="size-4" /> : <e.icon className="size-4" />}
                </span>
                <span className={cx("text-sm font-semibold", courant ? "text-slate-900" : "text-slate-400")}>{e.label}</span>
                {i < ETAPES.length - 1 && <span className={cx("mx-3 hidden h-0.5 flex-1 rounded sm:block", fait ? "bg-brand-300" : "bg-slate-200")} />}
              </li>
            );
          })}
          <li className="ml-auto pl-4"><StatutExamen statut={examen.statut} /></li>
        </ol>
      </Card>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat compact label="Ouverture" value={formatDate(examen.dateDebut)} icon={CalendarClock} />
        <Stat compact label="Fermeture" value={formatDate(examen.dateFin)} icon={Clock} tone="slate" />
        <Stat label="Durée par étudiant" value={formatDuree(examen.dureeMinutes)} icon={Hourglass} tone="accent" />
        <Stat label={`${exercices.length} exercice(s)`} value={`${examen.pointsTotal} pts`} icon={ListChecks} tone="green" />
      </div>

      {/* onglets */}
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {[
          { key: "exercices", label: "Exercices", icon: Terminal },
          { key: "inscrits", label: "Inscrits", icon: Users },
          { key: "copies", label: "Copies et notes", icon: Trophy },
        ].map((t) => (
          <button key={t.key} onClick={() => setOnglet(t.key)}
                  className={cx("-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
                    onglet === t.key ? "border-brand-500 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800")}>
            <t.icon className="size-4" />{t.label}
          </button>
        ))}
      </div>

      {onglet === "exercices" && (
        <Exercices exercices={exercices} brouillon={brouillon}
          onAjouter={() => setModal({ type: "exercice" })}
          onModifier={(ex) => setModal({ type: "exercice", exercice: ex })}
          onSupprimer={(ex) => setModal({ type: "supprimerEx", exercice: ex })} />
      )}
      {onglet === "inscrits" && <Inscrits examenId={id} />}
      {onglet === "copies" && <Copies examen={examen} exercices={exercices} />}

      {/* fenetres */}
      <Modal open={modal?.type === "examen"} onClose={fermer} title="Modifier l’examen" size="lg">
        <ExamenForm initial={examen} onSubmit={modifierExamen} loading={pending === "examen"} />
      </Modal>
      <Modal open={modal?.type === "exercice"} onClose={fermer} title={modal?.exercice ? `Exercice ${modal.exercice.ordre}` : "Nouvel exercice"} size="lg">
        {modal?.type === "exercice" && (
          <ExerciceForm initial={modal.exercice} onCancel={fermer} onSubmit={enregistrerExercice} loading={pending === "exercice"}
            ordreParDefaut={(exercices.at(-1)?.ordre ?? 0) + 1} />
        )}
      </Modal>
      <ConfirmModal open={modal?.type === "supprimerEx"} onClose={fermer} onConfirm={supprimerExercice} loading={pending === "supprimerEx"}
        title="Supprimer l’exercice" variant="danger" confirmLabel="Supprimer">
        Supprimer l’exercice {modal?.exercice?.ordre} ?
      </ConfirmModal>
      <ConfirmModal open={modal?.type === "publier"} onClose={fermer} onConfirm={publier} loading={pending === "publier"}
        title="Publier l’examen" confirmLabel="Publier">
        Une fois publié, l’examen et ses {exercices.length} exercice(s) ne sont plus modifiables.
        Les étudiants pourront s’inscrire, puis le passer entre le {formatDate(examen.dateDebut)} et le {formatDate(examen.dateFin)}.
      </ConfirmModal>
      <ConfirmModal open={modal?.type === "cloturer"} onClose={fermer} onConfirm={cloturer} loading={pending === "cloturer"}
        title="Clôturer l’examen" variant="accent" confirmLabel="Clôturer et noter">
        Les copies encore en cours seront fermées, puis toutes les copies seront corrigées automatiquement
        (événement RabbitMQ envoyé à soumission-service). Cette action est définitive.
      </ConfirmModal>
      <ConfirmModal open={modal?.type === "supprimer"} onClose={fermer} onConfirm={supprimer} loading={pending === "supprimer"}
        title="Supprimer l’examen" variant="danger" confirmLabel="Supprimer">
        Supprimer définitivement « {examen.titre} » et ses exercices ?
      </ConfirmModal>
    </>
  );
}

function Retour() {
  return (
    <Link href="/enseignant" className="mb-2 inline-flex items-center gap-1 text-sm text-brand-600 hover:underline">
      <ArrowLeft className="size-4" />Mes examens
    </Link>
  );
}

function Exercices({ exercices, brouillon, onAjouter, onModifier, onSupprimer }) {
  return (
    <Card>
      <CardHeader title="Exercices" icon={Terminal}
        subtitle={brouillon ? "Modifiables tant que l’examen est en brouillon." : "L’examen est publié : les exercices sont figés."}
        actions={brouillon && <Button size="sm" icon={Plus} onClick={onAjouter}>Ajouter</Button>} />
      {exercices.length === 0 ? (
        <EmptyState icon={Terminal} title="Aucun exercice" action={brouillon && <Button icon={Plus} onClick={onAjouter}>Ajouter un exercice</Button>}>
          Chaque exercice demande une commande Git ; plusieurs réponses peuvent être acceptées.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-slate-100">
          {exercices.map((ex) => (
            <li key={ex.id} className="flex gap-4 px-5 py-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-500 text-sm font-bold text-white">{ex.ordre}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-slate-800">{ex.enonce}</p>
                  <Badge color="accent">{ex.points} pts</Badge>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-400">Solution :</span>
                  {alternatives(ex.solution).map((a, i) => (
                    <span key={i} className="flex items-center gap-1.5">
                      {i > 0 && <span className="font-mono text-xs text-slate-400">||</span>}
                      <Cmd tone="sol">{a}</Cmd>
                    </span>
                  ))}
                </div>
              </div>
              {brouillon && (
                <div className="flex shrink-0 items-start gap-1">
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-600" onClick={() => onModifier(ex)} aria-label="Modifier">
                    <Pencil className="size-4" />
                  </button>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => onSupprimer(ex)} aria-label="Supprimer">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Inscrits({ examenId }) {
  const { data, loading, error, reload } = useApi(() => etudiantApi.inscritsExamen(examenId), [examenId]);
  return (
    <Card>
      <CardHeader title="Étudiants inscrits" icon={Users} subtitle="Seuls les inscrits peuvent démarrer l’examen."
        actions={<Button size="sm" variant="ghost" icon={RotateCw} onClick={() => reload()}>Actualiser</Button>} />
      {loading ? <Spinner /> : error ? <div className="p-5"><ErrorBox error={error} onRetry={reload} /></div> :
        data.length === 0 ? <EmptyState icon={Users} title="Aucun inscrit pour l’instant" /> : (
          <ul className="divide-y divide-slate-100">
            {data.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-4 px-5 py-3">
                <span className="grid size-9 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-600">
                  {i.etudiant?.prenom?.slice(0, 1)}{i.etudiant?.nom?.slice(0, 1)}
                </span>
                <div className="flex-1">
                  <p className="font-semibold text-slate-800">{i.etudiant?.prenom} {i.etudiant?.nom}</p>
                  <p className="text-xs text-slate-500">@{i.etudiant?.username}</p>
                </div>
                <span className="text-xs text-slate-500">Inscrit le {formatDate(i.dateInscription)}</span>
              </li>
            ))}
          </ul>
        )}
    </Card>
  );
}

function Copies({ examen, exercices }) {
  const { data, loading, error, reload } = useApi(() => soumissionApi.copiesExamen(examen.id), [examen.id, examen.statut]);
  const [ouverte, setOuverte] = useState(null);
  const enCorrection = examen.statut === "CLOTURE" && data?.some((s) => s.statut !== "CORRIGEE");

  // la correction est asynchrone (RabbitMQ) : on recharge tant qu'elle n'est pas terminee
  useEffect(() => {
    if (!enCorrection) return;
    const t = setTimeout(() => reload({ silencieux: true }), 1500);
    return () => clearTimeout(t);
  }, [enCorrection, data, reload]);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const corrigees = data.filter((s) => s.statut === "CORRIGEE");
  const notes = corrigees.map((s) => s.note);
  const moyenne = notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : null;
  const parId = Object.fromEntries(exercices.map((e) => [e.id, e]));

  return (
    <>
      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Copies" value={data.length} icon={Users} />
        <Stat label="Rendues / corrigées" value={`${data.filter((s) => s.statut !== "EN_COURS").length} / ${corrigees.length}`} icon={Send} tone="slate" />
        <Stat label="Moyenne /20" value={formatNote(moyenne == null ? null : Math.round(moyenne * 100) / 100)} icon={Trophy} tone="accent" />
        <Stat label="Min – max" value={notes.length ? `${formatNote(Math.min(...notes))} – ${formatNote(Math.max(...notes))}` : "-"} icon={ListChecks} tone="green" />
      </div>
      {enCorrection && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-accent-200 bg-accent-50 px-4 py-3 text-sm text-accent-800">
          <RotateCw className="size-4 animate-spin" /> Correction automatique en cours (RabbitMQ)…
        </div>
      )}
      <Card>
        <CardHeader title="Copies" icon={Trophy}
          subtitle={examen.statut === "CLOTURE" ? "Notes calculées automatiquement à la clôture." : "Les notes seront calculées à la clôture de l’examen."}
          actions={<Button size="sm" variant="ghost" icon={RotateCw} onClick={() => reload()}>Actualiser</Button>} />
        {data.length === 0 ? <EmptyState icon={Trophy} title="Aucune copie">Aucun étudiant n’a encore démarré cet examen.</EmptyState> : (
          <ul className="divide-y divide-slate-100">
            {data.map((s) => (
              <li key={s.id}>
                <button className="flex w-full flex-wrap items-center gap-4 px-5 py-3 text-left hover:bg-slate-50"
                        onClick={() => setOuverte(ouverte === s.id ? null : s.id)} aria-expanded={ouverte === s.id}>
                  <span className="min-w-32 font-semibold text-slate-800">@{s.etudiantUsername}</span>
                  <StatutSoumission statut={s.statut} />
                  <span className="text-xs text-slate-500">
                    {s.dateSoumission ? `Rendue le ${formatDate(s.dateSoumission)}` : `Commencée le ${formatDate(s.dateDebut)}`}
                  </span>
                  <span className="ml-auto text-lg font-bold text-slate-900">
                    {s.note != null ? <>{formatNote(s.note)}<span className="text-sm font-medium text-slate-400">/20</span></> : <span className="text-sm text-slate-400">—</span>}
                  </span>
                  <ChevronDown className={cx("size-4 text-slate-400 transition-transform", ouverte === s.id && "rotate-180")} />
                </button>
                {ouverte === s.id && (
                  <div className="overflow-x-auto bg-slate-50/70 px-5 pb-4">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                          <th className="py-2 pr-3">Exercice</th><th className="py-2 pr-3">Commande tapée</th>
                          <th className="py-2 pr-3">Solution</th><th className="py-2 text-right">Points</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {s.reponses.map((r) => {
                          const ex = parId[r.exerciceId];
                          return (
                            <tr key={r.id} className="align-top">
                              <td className="py-2 pr-3 text-slate-600"><b>{ex?.ordre ?? "?"}.</b> {ex?.enonce}</td>
                              <td className="py-2 pr-3">
                                {r.commande ? <Cmd tone={r.correcte == null ? "default" : r.correcte ? "ok" : "ko"}>{r.commande}</Cmd>
                                  : <span className="text-xs italic text-slate-400">sans réponse</span>}
                              </td>
                              <td className="py-2 pr-3"><span className="flex flex-wrap gap-1">{alternatives(ex?.solution).map((a) => <Cmd key={a} tone="sol">{a}</Cmd>)}</span></td>
                              <td className="whitespace-nowrap py-2 text-right font-semibold">
                                {r.correcte == null ? <span className="text-slate-400">—</span> : (
                                  <span className={cx("inline-flex items-center gap-1", r.correcte ? "text-emerald-600" : "text-red-600")}>
                                    {r.correcte ? <Check className="size-4" /> : <X className="size-4" />}{r.pointsObtenus} / {ex?.points}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
