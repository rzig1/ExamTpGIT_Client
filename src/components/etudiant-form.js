"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { Button, Field, Input } from "./ui";

// Formulaire d'etudiant : creation (EtudiantRequest) ou modification (EtudiantModificationRequest).
// En modification, le username est fixe et un mot de passe vide reste inchange.
export default function EtudiantForm({ initial, onSubmit, loading, onCancel }) {
  const [f, setF] = useState(() => ({
    username: initial?.username ?? "",
    nom: initial?.nom ?? "",
    prenom: initial?.prenom ?? "",
    email: initial?.email ?? "",
    motDePasse: "",
  }));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const body = { nom: f.nom.trim(), prenom: f.prenom.trim(), email: f.email.trim(), motDePasse: f.motDePasse || null };
    onSubmit(initial ? body : { username: f.username, ...body });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Prénom">
        <Input required maxLength={100} value={f.prenom} onChange={set("prenom")} />
      </Field>
      <Field label="Nom">
        <Input required maxLength={100} value={f.nom} onChange={set("nom")} />
      </Field>
      <Field label="Email" className="sm:col-span-2">
        <Input type="email" required maxLength={150} value={f.email} onChange={set("email")} placeholder="prenom.nom@examtpgit.tn" />
      </Field>
      <Field label="Nom d’utilisateur" hint={initial ? "Non modifiable." : "3 à 50 caractères : minuscules, chiffres, point, tiret."}>
        <Input required disabled={!!initial} value={f.username} autoComplete="off" autoCapitalize="off" spellCheck={false}
               pattern="[a-z0-9][a-z0-9._\-]{2,49}" title="3 à 50 caractères : minuscules, chiffres, point, tiret"
               onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase() })} />
      </Field>
      <Field label={initial ? "Nouveau mot de passe" : "Mot de passe"} hint={initial ? "Laisser vide pour ne pas le changer." : "6 caractères minimum."}>
        <Input type="password" required={!initial} minLength={6} maxLength={100} autoComplete="new-password"
               value={f.motDePasse} onChange={set("motDePasse")} />
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Annuler</Button>
        <Button type="submit" icon={Save} loading={loading}>{initial ? "Enregistrer" : "Créer l’étudiant"}</Button>
      </div>
    </form>
  );
}
