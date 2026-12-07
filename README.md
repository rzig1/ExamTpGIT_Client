# ExamTpGIT_Client

Front-end Next.js du backend **ExamTPGit** (`/home/hedi/IdeaProjects/ExamTPGit`) : examens de TP dont les
exercices sont des **commandes Git**.

- Next.js 16.4 (App Router, **JavaScript**, Cache Components), React 19.3, **Tailwind CSS 4**, icônes lucide-react.
- Couleurs : bleu vif **#149BEF** (`brand-*`), orange **#F6951B** (`accent-*`), fond blanc (définies dans
  `src/app/globals.css`).
- Le nom du paquet npm est `examtpgit-client` (npm interdit les majuscules).

## Démarrage

```bash
# 1. backend : infrastructure Docker + 5 microservices (voir le README de ExamTPGit)
cd /home/hedi/IdeaProjects/ExamTPGit && docker compose up -d
#    puis discovery -> etudiant, examen, soumission -> gateway dans IntelliJ, attendre ~30 s

# 2. front
cd /home/hedi/Desktop/projet_java_front/ExamTpGIT_Client
npm install        # première fois seulement
npm run dev        # http://localhost:3000
```

`npm run build && npm run start` pour la version de production. `npx eslint src` pour le lint.

## Comment le front parle au backend

`next.config.mjs` relaie (rewrites) :
- `/gw/*` → gateway Spring `http://localhost:8888`
- `/kc/*` → Keycloak `http://localhost:8080`

Les adresses sont modifiables avec `GATEWAY_URL` / `KEYCLOAK_URL` (voir `.env.example`). Le navigateur n'appelle
que `localhost:3000`.

- **Connexion** (`src/lib/auth.js`) : formulaire → Keycloak, grant `password`, realm `examtpgit`, client
  `examtpgit-client`. Tokens en `sessionStorage`, rafraîchis 30 s avant expiration ; le rôle vient de
  `realm_access.roles` (`ENSEIGNANT` ou `ETUDIANT`). La déconnexion ferme aussi la session Keycloak.
- **API** (`src/lib/api.js`) : une fonction par endpoint des trois microservices, avec le token Bearer ;
  les erreurs affichent le `message` de l'`ErreurDTO` du backend, un 401 termine la session.

| Service            | Endpoints utilisés |
|--------------------|--------------------|
| etudiant-service   | `GET /etudiants/me`, `GET/POST /etudiants`, `PUT/DELETE /etudiants/{id}`, `POST/DELETE /inscriptions/{examenId}`, `GET /inscriptions/me`, `GET /inscriptions/examen/{id}`, `GET /inscriptions/verifier` |
| examen-service     | `GET/POST /examens`, `GET/PUT/DELETE /examens/{id}`, `GET/POST /examens/{id}/exercices`, `PUT/DELETE /examens/{id}/exercices/{exId}`, `PUT /examens/{id}/publier`, `PUT /examens/{id}/cloturer`, `GET /examens/disponibles`, `GET /examens/{id}/passage` |
| soumission-service | `POST /soumissions/examen/{id}/demarrer`, `PUT /soumissions/{id}/reponses`, `PUT /soumissions/{id}/soumettre`, `GET /soumissions/me`, `GET /soumissions/examen/{id}` |

## Écrans

- `/login` : présentation + formulaire, comptes de démo cliquables (prof1 / prof123, etudiant1..3 / etudiant123).
- **Enseignant**
  - `/enseignant` : mes examens (compteurs, filtre par statut).
  - `/enseignant/examens/nouveau` : création (brouillon).
  - `/enseignant/examens/[id]` : étapes Brouillon → Publié → Clôturé ; modifier / publier / supprimer / clôturer
    (avec confirmation) ; onglets **Exercices** (énoncé, points, alternatives de solution saisies une par une et
    envoyées sous la forme `git a || git b`), **Inscrits**, **Copies et notes** (moyenne, min-max, détail de chaque
    réponse face à la solution ; la page se recharge seule pendant la correction RabbitMQ).
  - `/enseignant/etudiants` : liste avec recherche ; ajouter, modifier (dont le mot de passe) et supprimer un étudiant
    et son compte Keycloak (suppression refusée s'il est inscrit à un examen).
- **Étudiant**
  - `/etudiant` : examens publiés classés en « ouverts / à venir / terminés », avec l'état de mon inscription et de
    ma copie : s'inscrire, se désinscrire (avant le début), commencer (confirmation : le chrono démarre), reprendre.
  - `/etudiant/examens/[id]` : passage de l'examen dans un **terminal** (`etudiant1@examtpgit:~/tp$`), compte à
    rebours jusqu'à `dateLimite`, barre de progression, enregistrement automatique 1,2 s après la frappe (et sur
    Entrée / perte du focus), alerte si la commande ne commence pas par `git`, avertissement en quittant la page
    avec des réponses non enregistrées, « Rendre ma copie ». Un étudiant non inscrit voit un bouton « S'inscrire »
    (vérification `inscriptions/verifier` avant de démarrer).
  - `/etudiant/notes` : mes copies ; note /20 et correction (✓ / ✗, points) visibles une fois la copie corrigée.

## Organisation du code (`src/`)

- `app/<role>/layout.js` : `<Suspense>` + `AppShell` (barre latérale, menu mobile, contrôle du rôle).
- Routes dynamiques : `page.js` serveur qui rend le composant client dans un `<Suspense>`, le composant lit l'id
  avec `use(params)` (exigé par Cache Components).
- `components/` : `ui.js` (Button, Input, Card, Badge, Modal, ConfirmModal, Stat, Cmd…), `status.js` (badges de
  statut), `examen-form.js`, `exercice-form.js`, `etudiant-form.js`, `toast.js`, `logo.js`, `app-shell.js`.
- `lib/` : `auth.js`, `api.js`, `useApi.js` (`useApi` pour charger, `useAction` pour les actions avec toast),
  `format.js` (dates `yyyy-MM-dd HH:mm:ss` ↔ `datetime-local`, compte à rebours, alternatives `||`).
