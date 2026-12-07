"use client";

import { useEffect } from "react";
import { AlertTriangle, Inbox, Loader2, RotateCw, X } from "lucide-react";

export const cx = (...c) => c.filter(Boolean).join(" ");

const VARIANTS = {
  primary: "bg-brand-500 text-white hover:bg-brand-600 focus-visible:outline-brand-500 shadow-sm shadow-brand-500/20",
  accent: "bg-accent-500 text-white hover:bg-accent-600 focus-visible:outline-accent-500 shadow-sm shadow-accent-500/25",
  secondary: "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300 focus-visible:outline-brand-500",
  ghost: "text-slate-600 hover:bg-slate-100 focus-visible:outline-brand-500",
  danger: "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
  dangerGhost: "text-red-600 hover:bg-red-50 focus-visible:outline-red-600",
};
const SIZES = { sm: "h-8 px-3 text-xs gap-1.5", md: "h-10 px-4 text-sm gap-2", lg: "h-12 px-6 text-base gap-2" };

export function Button({ variant = "primary", size = "md", loading, icon: Icon, className, children, disabled, ...props }) {
  return (
    <button
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-lg font-semibold transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        VARIANTS[variant], SIZES[size], className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" /> : null}
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children, className }) {
  return (
    <label className={cx("flex flex-col gap-1.5", className)}>
      {label && <span className="text-sm font-medium text-slate-700">{label}</span>}
      {children}
      {error ? <span className="text-xs text-red-600">{error}</span> : hint ? <span className="text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 " +
  "focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/15 disabled:bg-slate-50 disabled:text-slate-500";

export function Input({ className, ...props }) {
  return <input className={cx(inputCls, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea className={cx(inputCls, "py-2", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cx(inputCls, "h-10", className)} {...props}>
      {children}
    </select>
  );
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cx("rounded-2xl border border-slate-200 bg-white shadow-sm", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <Icon className="size-5" />
          </span>
        )}
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const BADGES = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  accent: "bg-accent-50 text-accent-800 ring-accent-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-red-50 text-red-700 ring-red-200",
};

export function Badge({ color = "slate", icon: Icon, children, className }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", BADGES[color], className)}>
      {Icon && <Icon className="size-3.5" />}
      {children}
    </span>
  );
}

export function Spinner({ label = "Chargement…" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
      <Loader2 className="size-5 animate-spin text-brand-500" />
      {label}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  const definitive = error.status === 403 || error.status === 404 || error.status === 409;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <AlertTriangle className="size-5 shrink-0" />
      <span className="flex-1">{error.message}</span>
      {onRetry && !definitive && (
        <Button size="sm" variant="secondary" icon={RotateCw} onClick={() => onRetry()}>
          Réessayer
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-500">
        <Icon className="size-6" />
      </span>
      <p className="font-semibold text-slate-800">{title}</p>
      {children && <p className="max-w-sm text-sm text-slate-500">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, icon: Icon, tone = "brand", hint, compact = false }) {
  const tones = { brand: "bg-brand-50 text-brand-600", accent: "bg-accent-50 text-accent-600", green: "bg-emerald-50 text-emerald-600", slate: "bg-slate-100 text-slate-600" };
  return (
    <Card className="flex items-center gap-4 p-4">
      {Icon && (
        <span className={cx("grid size-11 place-items-center rounded-xl", tones[tone])}>
          <Icon className="size-5" />
        </span>
      )}
      <div>
        <p className={cx("font-bold text-slate-900", compact ? "text-base leading-snug" : "text-2xl")}>{value}</p>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </Card>
  );
}

export function Modal({ open, onClose, title, children, footer, size = "md" }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const width = { md: "max-w-lg", lg: "max-w-2xl" }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title}
           className={cx("max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-xl", width)}
           onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <button className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" onClick={onClose} aria-label="Fermer">
            <X className="size-5" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, children, confirmLabel = "Confirmer", variant = "primary", loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button variant={variant} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </>
      }>
      <div className="text-sm text-slate-600">{children}</div>
    </Modal>
  );
}

export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

// Commande Git affichee comme dans un terminal
export function Cmd({ children, tone = "default" }) {
  const tones = { default: "bg-slate-100 text-slate-800", ok: "bg-emerald-50 text-emerald-800", ko: "bg-red-50 text-red-800 line-through decoration-red-300", sol: "bg-brand-50 text-brand-800" };
  return <code className={cx("rounded-md px-1.5 py-0.5 font-mono text-[13px]", tones[tone])}>{children}</code>;
}
