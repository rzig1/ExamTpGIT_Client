"use client";

import { useState } from "react";
import { Mail, Pencil, Search, Trash2, UserPlus, Users } from "lucide-react";
import { etudiantApi } from "@/lib/api";
import { useAction, useApi } from "@/lib/useApi";
import { Button, Card, ConfirmModal, EmptyState, ErrorBox, Input, Modal, PageHeader, Spinner } from "@/components/ui";
import { useToast } from "@/components/toast";
import EtudiantForm from "@/components/etudiant-form";

export default function Etudiants() {
  const { data, loading, error, reload } = useApi(() => etudiantApi.etudiants());
  const toast = useToast();
  const { pending, run } = useAction(toast);
  const [q, setQ] = useState("");
  const [modal, setModal] = useState(null); // {type:"creer"|"modifier"|"supprimer", etudiant?}
  const fermer = () => setModal(null);
  const choisi = modal?.etudiant;
  const liste = (data ?? []).filter((e) =>
    `${e.nom} ${e.prenom} ${e.username} ${e.email ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  async function enregistrer(body) {
    const r = await run("enregistrer",
      () => (choisi ? etudiantApi.modifier(choisi.id, body) : etudiantApi.creer(body)),
      choisi ? "Étudiant modifié" : "Étudiant créé : il peut se connecter");
    if (r.ok) { fermer(); reload({ silencieux: true }); }
  }

  async function supprimer() {
    const r = await run("supprimer", () => etudiantApi.supprimer(choisi.id), "Étudiant supprimé");
    fermer(); // en cas de refus (inscrit a un examen), le toast explique pourquoi
    if (r.ok) reload({ silencieux: true });
  }

  return (
    <>
      <PageHeader title="Étudiants" subtitle="Gérez les étudiants et leurs comptes de connexion."
        actions={<Button icon={UserPlus} onClick={() => setModal({ type: "creer" })}>Ajouter un étudiant</Button>} />
      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <Card>
          <div className="flex items-center gap-3 border-b border-slate-100 p-4">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input className="pl-9" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <span className="ml-auto text-sm text-slate-500">{liste.length} étudiant(s)</span>
          </div>
          {liste.length === 0 ? <EmptyState icon={Users} title="Aucun étudiant" /> : (
            <ul className="divide-y divide-slate-100">
              {liste.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-4 px-5 py-3">
                  <span className="grid size-10 place-items-center rounded-full bg-brand-50 font-bold text-brand-600">
                    {e.prenom.slice(0, 1)}{e.nom.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-800">{e.prenom} {e.nom}</p>
                    <p className="text-xs text-slate-500">@{e.username}</p>
                  </div>
                  {e.email && <span className="flex items-center gap-1 text-sm text-slate-500"><Mail className="size-4" />{e.email}</span>}
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" icon={Pencil} aria-label={`Modifier ${e.prenom} ${e.nom}`}
                            onClick={() => setModal({ type: "modifier", etudiant: e })}>Modifier</Button>
                    <Button size="sm" variant="dangerGhost" icon={Trash2} aria-label={`Supprimer ${e.prenom} ${e.nom}`}
                            onClick={() => setModal({ type: "supprimer", etudiant: e })}>Supprimer</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Modal open={modal?.type === "creer" || modal?.type === "modifier"} onClose={fermer}
             title={choisi ? `Modifier ${choisi.prenom} ${choisi.nom}` : "Ajouter un étudiant"}>
        <EtudiantForm initial={choisi} onSubmit={enregistrer} onCancel={fermer} loading={pending === "enregistrer"} />
      </Modal>
      <ConfirmModal open={modal?.type === "supprimer"} onClose={fermer} onConfirm={supprimer} loading={pending === "supprimer"}
        title="Supprimer l’étudiant" variant="danger" confirmLabel="Supprimer">
        {choisi?.prenom} {choisi?.nom} (@{choisi?.username}) ne pourra plus se connecter. Un étudiant inscrit à un examen
        ne peut pas être supprimé, pour conserver ses copies et ses notes.
      </ConfirmModal>
    </>
  );
}
