"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FilePlus2 } from "lucide-react";
import { examenApi } from "@/lib/api";
import { useAction } from "@/lib/useApi";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import ExamenForm from "@/components/examen-form";
import { useToast } from "@/components/toast";

export default function NouvelExamen() {
  const router = useRouter();
  const toast = useToast();
  const { pending, run } = useAction(toast);

  async function creer(body) {
    const r = await run("creer", () => examenApi.creer(body), "Examen créé (brouillon)");
    if (r.ok) router.push(`/enseignant/examens/${r.data.id}`);
  }

  return (
    <>
      <PageHeader title="Nouvel examen" subtitle="L’examen est créé en brouillon : vous ajouterez ensuite les exercices."
        back={<Link href="/enseignant" className="mb-2 inline-flex items-center gap-1 text-sm text-brand-600 hover:underline"><ArrowLeft className="size-4" />Mes examens</Link>} />
      <Card className="max-w-3xl">
        <CardHeader title="Informations" icon={FilePlus2} />
        <div className="p-5"><ExamenForm onSubmit={creer} submitLabel="Créer l’examen" loading={pending === "creer"} /></div>
      </Card>
    </>
  );
}
