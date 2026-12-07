import { Suspense } from "react";
import AppShell from "@/components/app-shell";
import { Spinner } from "@/components/ui";

// AppShell lit l'URL (usePathname) et la session du navigateur : rendu dans un Suspense
export default function Layout({ children }) {
  return (
    <Suspense fallback={<Spinner />}>
      <AppShell role="ENSEIGNANT">{children}</AppShell>
    </Suspense>
  );
}
