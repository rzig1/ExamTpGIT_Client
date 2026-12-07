/** @type {import('next').NextConfig} */

// Adresses du backend ExamTPGit (modifiables par variables d'environnement, voir .env.example)
const GATEWAY_URL = process.env.GATEWAY_URL ?? "http://localhost:8888";
const KEYCLOAK_URL = process.env.KEYCLOAK_URL ?? "http://localhost:8080";

const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Les pages chargent leurs donnees dans le navigateur (apres la connexion Keycloak) :
  // AppShell n'affiche la page qu'une fois la session lue, donc la validation "instant navigation"
  // du mode dev ne voit jamais le segment et affiche "Could not validate ...".
  // On ne valide que les segments qui exportent explicitement `instant`.
  experimental: {
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Le navigateur appelle uniquement localhost:3000 ; Next.js relaie vers
  // la gateway Spring (/gw) et Keycloak (/kc).
  async rewrites() {
    return [
      { source: "/gw/:path*", destination: `${GATEWAY_URL}/:path*` },
      { source: "/kc/:path*", destination: `${KEYCLOAK_URL}/:path*` },
    ];
  },
};

export default nextConfig;
