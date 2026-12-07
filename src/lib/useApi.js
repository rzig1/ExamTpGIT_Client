"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Charge des donnees au montage (et quand deps change) :
// const { data, loading, error, reload, setData } = useApi(() => api.x(), [deps])
export function useApi(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const loaderRef = useRef(loader);
  const requete = useRef(0);
  useEffect(() => {
    loaderRef.current = loader;
  });
  const key = JSON.stringify(deps);

  const reload = useCallback(async ({ silencieux = false } = {}) => {
    const n = ++requete.current; // ignore les reponses d'une requete plus ancienne
    if (!silencieux) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loaderRef.current();
      if (n === requete.current) setState({ data, loading: false, error: null });
    } catch (error) {
      if (n === requete.current) setState({ data: null, loading: false, error });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement des donnees
    reload();
  }, [reload, key]);

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater }));
  }, []);

  return { ...state, reload, setData };
}

// Execute une action (POST/PUT/DELETE) avec etat "en cours" et notification.
// Renvoie { ok: true, data } ou { ok: false, error } (l'erreur est deja affichee en toast).
export function useAction(toast) {
  const [pending, setPending] = useState(null);
  const run = useCallback(
    async (key, fn, successMessage) => {
      setPending(key);
      try {
        const data = await fn();
        if (successMessage) toast(successMessage);
        return { ok: true, data };
      } catch (error) {
        toast(error.message, "error");
        return { ok: false, error };
      } finally {
        setPending(null);
      }
    },
    [toast]
  );
  return { pending, run };
}
