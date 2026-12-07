"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { fromInput, inputIn, toInput } from "@/lib/format";
import { Button, Field, Input, Textarea } from "./ui";

// Formulaire de creation / modification d'un examen (ExamenRequest)
export default function ExamenForm({ initial, onSubmit, submitLabel = "Enregistrer", loading }) {
  const [f, setF] = useState(() => ({
    titre: initial?.titre ?? "",
    description: initial?.description ?? "",
    dateDebut: initial ? toInput(initial.dateDebut) : inputIn(60),
    dateFin: initial ? toInput(initial.dateFin) : inputIn(180),
    dureeMinutes: initial?.dureeMinutes ?? 60,
  }));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const fenetre = f.dateDebut && f.dateFin ? (new Date(f.dateFin) - new Date(f.dateDebut)) / 60000 : 0;
  const erreurDates = fenetre <= 0 ? "La fin doit être après le début"
    : Number(f.dureeMinutes) > fenetre ? `La durée dépasse la période (${Math.round(fenetre)} min)` : null;

  function submit(e) {
    e.preventDefault();
    if (erreurDates) return;
    onSubmit({
      titre: f.titre.trim(),
      description: f.description.trim() || null,
      dateDebut: fromInput(f.dateDebut),
      dateFin: fromInput(f.dateFin),
      dureeMinutes: Number(f.dureeMinutes),
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Titre" className="sm:col-span-2">
        <Input required maxLength={200} value={f.titre} onChange={set("titre")} placeholder="TP 5 – Rebase et cherry-pick" />
      </Field>
      <Field label="Description" className="sm:col-span-2">
        <Textarea rows={3} maxLength={1000} value={f.description} onChange={set("description")}
                  placeholder="Objectifs du TP, consignes…" />
      </Field>
      <Field label="Ouverture">
        <Input type="datetime-local" required value={f.dateDebut} onChange={set("dateDebut")} />
      </Field>
      <Field label="Fermeture" error={erreurDates}>
        <Input type="datetime-local" required value={f.dateFin} onChange={set("dateFin")} />
      </Field>
      <Field label="Durée pour l'étudiant (minutes)" hint="Le compte à rebours démarre quand l’étudiant commence (5 à 600 min).">
        <Input type="number" min={5} max={600} required value={f.dureeMinutes} onChange={set("dureeMinutes")} />
      </Field>
      <div className="flex items-end justify-end sm:col-span-2">
        <Button type="submit" icon={Save} loading={loading} disabled={!!erreurDates}>{submitLabel}</Button>
      </div>
    </form>
  );
}
