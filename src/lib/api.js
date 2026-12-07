"use client";

import { clearSession, getAccessToken } from "./auth";

// Client HTTP vers la gateway Spring (http://localhost:8888, relayee par Next.js sous /gw)
const SERVICES = {
  etudiant: "/gw/etudiant-service/api",
  examen: "/gw/examen-service/api",
  soumission: "/gw/soumission-service/api",
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(service, path, { method = "GET", body } = {}) {
  const token = await getAccessToken();
  if (!token) {
    clearSession();
    throw new ApiError(401, "Session expirée, reconnectez-vous");
  }
  let res;
  try {
    res = await fetch(SERVICES[service] + path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Serveur injoignable : la gateway est-elle démarrée ?");
  }
  if (res.status === 401) {
    clearSession();
    throw new ApiError(401, "Session expirée, reconnectez-vous");
  }
  if (res.status === 204) return { data: null, status: 204 };
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    // ErreurDTO {status, erreur, message, date} renvoye par les microservices
    const message =
      (typeof data === "object" && data?.message) ||
      (res.status === 403 ? "Accès refusé" :
       res.status === 404 ? "Ressource introuvable (le service est-il enregistré dans Eureka ?)" :
       res.status >= 500 ? "Service indisponible, réessayez dans quelques secondes" : `Erreur HTTP ${res.status}`);
    throw new ApiError(res.status, message);
  }
  return { data, status: res.status };
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const make = (service) => ({
  get: (path) => request(service, path).then((r) => r.data),
  post: (path, body) => request(service, path, { method: "POST", body }).then((r) => r.data),
  put: (path, body) => request(service, path, { method: "PUT", body }).then((r) => r.data),
  del: (path) => request(service, path, { method: "DELETE" }).then((r) => r.data),
  // renvoie {data, status} (ex : demarrer -> 201 nouvelle copie / 200 copie reprise)
  postRaw: (path, body) => request(service, path, { method: "POST", body }),
});

const etudiant = make("etudiant");
const examen = make("examen");
const soumission = make("soumission");

// ---------- etudiant-service ----------
export const etudiantApi = {
  me: () => etudiant.get("/etudiants/me"),
  etudiants: () => etudiant.get("/etudiants"),
  creer: (body) => etudiant.post("/etudiants", body),
  modifier: (id, body) => etudiant.put(`/etudiants/${id}`, body),
  supprimer: (id) => etudiant.del(`/etudiants/${id}`),
  inscrire: (examenId) => etudiant.post(`/inscriptions/${examenId}`),
  desinscrire: (examenId) => etudiant.del(`/inscriptions/${examenId}`),
  mesInscriptions: () => etudiant.get("/inscriptions/me"),
  inscritsExamen: (examenId) => etudiant.get(`/inscriptions/examen/${examenId}`),
  verifier: (username, examenId) =>
    etudiant.get(`/inscriptions/verifier?username=${encodeURIComponent(username)}&examenId=${examenId}`),
};

// ---------- examen-service ----------
export const examenApi = {
  mesExamens: () => examen.get("/examens"),
  examen: (id) => examen.get(`/examens/${id}`),
  creer: (body) => examen.post("/examens", body),
  modifier: (id, body) => examen.put(`/examens/${id}`, body),
  supprimer: (id) => examen.del(`/examens/${id}`),
  exercices: (id) => examen.get(`/examens/${id}/exercices`),
  ajouterExercice: (id, body) => examen.post(`/examens/${id}/exercices`, body),
  modifierExercice: (id, exId, body) => examen.put(`/examens/${id}/exercices/${exId}`, body),
  supprimerExercice: (id, exId) => examen.del(`/examens/${id}/exercices/${exId}`),
  publier: (id) => examen.put(`/examens/${id}/publier`),
  cloturer: (id) => examen.put(`/examens/${id}/cloturer`),
  disponibles: () => examen.get("/examens/disponibles"),
  passage: (id) => examen.get(`/examens/${id}/passage`),
  resume: (id) => examen.get(`/examens/${id}/resume`),
};

// ---------- soumission-service ----------
export const soumissionApi = {
  demarrer: (examenId) => soumission.postRaw(`/soumissions/examen/${examenId}/demarrer`),
  enregistrer: (id, reponses) => soumission.put(`/soumissions/${id}/reponses`, { reponses }),
  soumettre: (id) => soumission.put(`/soumissions/${id}/soumettre`),
  mesSoumissions: () => soumission.get("/soumissions/me"),
  copiesExamen: (examenId) => soumission.get(`/soumissions/examen/${examenId}`),
};
