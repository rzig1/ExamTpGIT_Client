import { CheckCircle2, CircleDashed, Clock, FileEdit, Lock, PlayCircle, Send } from "lucide-react";
import { Badge } from "./ui";

const EXAMEN = {
  BROUILLON: { color: "slate", label: "Brouillon", icon: FileEdit },
  PUBLIE: { color: "brand", label: "Publié", icon: Send },
  CLOTURE: { color: "accent", label: "Clôturé", icon: Lock },
};
const SOUMISSION = {
  EN_COURS: { color: "accent", label: "En cours", icon: PlayCircle },
  SOUMISE: { color: "brand", label: "Rendue", icon: Send },
  CORRIGEE: { color: "green", label: "Corrigée", icon: CheckCircle2 },
};
const PHASE = {
  A_VENIR: { color: "slate", label: "À venir", icon: Clock },
  OUVERT: { color: "green", label: "Ouvert maintenant", icon: CircleDashed },
  TERMINE: { color: "red", label: "Terminé", icon: Lock },
};

function make(map) {
  return function StatusBadge({ statut }) {
    const s = map[statut] ?? { color: "slate", label: statut };
    return <Badge color={s.color} icon={s.icon}>{s.label}</Badge>;
  };
}

export const StatutExamen = make(EXAMEN);
export const StatutSoumission = make(SOUMISSION);
export const PhaseExamen = make(PHASE);
