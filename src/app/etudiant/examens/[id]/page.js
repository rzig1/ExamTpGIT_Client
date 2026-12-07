import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import PassageExamen from "./passage-examen";

// L'id n'est connu qu'a la requete : le composant client lit params dans un Suspense
export default function Page({ params }) {
  return (
    <Suspense fallback={<Spinner />}>
      <PassageExamen params={params} />
    </Suspense>
  );
}
