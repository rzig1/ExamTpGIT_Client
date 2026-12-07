"use client";

import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { alternatives } from "@/lib/format";
import { Button, Field, Input, Textarea } from "./ui";

const estCommandeGit = (s) => /^git\s+\S/.test(s.trim());

// Formulaire d'exercice (ExerciceRequest) : la solution est saisie comme une liste
// d'alternatives, envoyee au backend sous la forme "git a || git b".
export default function ExerciceForm({ initial, ordreParDefaut = 1, onSubmit, loading, onCancel }) {
  const [ordre, setOrdre] = useState(initial?.ordre ?? ordreParDefaut);
  const [enonce, setEnonce] = useState(initial?.enonce ?? "");
  const [points, setPoints] = useState(initial?.points ?? 4);
  const [alts, setAlts] = useState(() => {
    const a = alternatives(initial?.solution);
    return a.length ? a : [""];
  });

  const remplies = alts.map((a) => a.trim()).filter(Boolean);
  const invalide = remplies.find((a) => !estCommandeGit(a));

  function submit(e) {
    e.preventDefault();
    if (!remplies.length || invalide) return;
    onSubmit({ ordre: Number(ordre), enonce: enonce.trim(), points: Number(points), solution: remplies.join(" || ") });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
        <Field label="Numéro (ordre)">
          <Input type="number" min={1} required value={ordre} onChange={(e) => setOrdre(e.target.value)} />
        </Field>
        <Field label="Points">
          <Input type="number" min={0.25} max={20} step={0.25} required value={points} onChange={(e) => setPoints(e.target.value)} />
        </Field>
      </div>
      <Field label="Énoncé">
        <Textarea rows={3} required maxLength={1000} value={enonce} onChange={(e) => setEnonce(e.target.value)}
                  placeholder="Créez une branche feature/login et placez-vous dessus." />
      </Field>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-slate-700">Commandes acceptées</span>
        {alts.map((a, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-6 text-right font-mono text-xs text-slate-400">{i === 0 ? "$" : "||"}</span>
            <Input className="font-mono" value={a} placeholder={i === 0 ? "git switch -c feature/login" : "git checkout -b feature/login"}
                   onChange={(e) => setAlts(alts.map((x, j) => (j === i ? e.target.value : x)))} />
            {alts.length > 1 && (
              <button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      onClick={() => setAlts(alts.filter((_, j) => j !== i))} aria-label="Retirer cette alternative">
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" size="sm" variant="ghost" icon={Plus} onClick={() => setAlts([...alts, ""])}>
            Ajouter une alternative
          </Button>
          {invalide ? (
            <span className="text-xs text-red-600">« {invalide} » n’est pas une commande git</span>
          ) : (
            <span className="text-xs text-slate-500">Comparaison après normalisation (espaces, « ; » final).</span>
          )}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && <Button type="button" variant="secondary" onClick={onCancel}>Annuler</Button>}
        <Button type="submit" icon={Save} loading={loading} disabled={!remplies.length || !!invalide}>Enregistrer</Button>
      </div>
    </form>
  );
}
