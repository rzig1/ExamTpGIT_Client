import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import ExamenDetail from "./examen-detail";

// L'id n'est connu qu'a la requete : le composant client lit params dans un Suspense
export default function Page({ params }) {
  return (
    <Suspense fallback={<Spinner />}>
      <ExamenDetail params={params} />
    </Suspense>
  );
}
