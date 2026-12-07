import { GitBranch } from "lucide-react";

export default function Logo({ light = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className={`relative grid size-9 place-items-center rounded-xl shadow-md ${light ? "bg-white text-brand-500 shadow-brand-900/20" : "bg-brand-500 text-white shadow-brand-500/30"}`}>
        <GitBranch className="size-5" />
        <span className="absolute -right-1 -top-1 size-3 rounded-full bg-accent-500 ring-2 ring-white" />
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
        ExamTP<span className="text-accent-500">Git</span>
      </span>
    </span>
  );
}
