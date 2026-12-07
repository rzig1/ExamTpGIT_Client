// Dates du backend : "yyyy-MM-dd HH:mm:ss" (heure locale)
export function parseDate(s) {
  if (!s) return null;
  const [d, t = "00:00:00"] = s.split(" ");
  const [y, m, j] = d.split("-").map(Number);
  const [h, mi, se = 0] = t.split(":").map(Number);
  return new Date(y, m - 1, j, h, mi, se);
}

const pad = (n) => String(n).padStart(2, "0");

export function toBackend(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

// <input type="datetime-local"> <-> backend
export const toInput = (s) => (s ? s.slice(0, 16).replace(" ", "T") : "");
export const fromInput = (v) => (v ? v.replace("T", " ") + ":00" : null);

export function inputIn(minutes) {
  const d = new Date(Date.now() + minutes * 60_000);
  d.setSeconds(0, 0);
  return toInput(toBackend(d));
}

export function formatDate(s) {
  const d = parseDate(s);
  if (!d) return "-";
  return d.toLocaleString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatDuree(minutes) {
  if (minutes == null) return "-";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h${m ? " " + pad(m) : ""}` : `${m} min`;
}

export function formatNote(n) {
  return n == null ? "-" : n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

// fenetre d'ouverture d'un examen publie
export function phaseExamen(examen, now = Date.now()) {
  const debut = parseDate(examen.dateDebut)?.getTime();
  const fin = parseDate(examen.dateFin)?.getTime();
  if (now < debut) return "A_VENIR";
  if (now > fin) return "TERMINE";
  return "OUVERT";
}

export function compteARebours(ms) {
  if (ms <= 0) return "00:00";
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

// solution "git a || git b" <-> ["git a", "git b"]
export const alternatives = (solution) =>
  (solution ?? "").split("||").map((s) => s.trim()).filter(Boolean);
