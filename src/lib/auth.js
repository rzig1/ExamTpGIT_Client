"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// Authentification Keycloak (realm examtpgit, client public examtpgit-client).
// Formulaire de connexion -> grant "password" ; tokens gardes en sessionStorage
// (ils disparaissent a la fermeture de l'onglet) et rafraichis 30 s avant expiration.
const TOKEN_URL = "/kc/realms/examtpgit/protocol/openid-connect/token";
const LOGOUT_URL = "/kc/realms/examtpgit/protocol/openid-connect/logout";
const CLIENT_ID = "examtpgit-client";
const STORAGE_KEY = "examtpgit.session";
export const ROLES = ["ENSEIGNANT", "ETUDIANT"];

// Decode la partie "payload" d'un JWT (base64url, UTF-8)
function decodeJwt(token) {
  const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const json = decodeURIComponent(
    atob(base64).split("").map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join("")
  );
  return JSON.parse(json);
}

function sessionFromTokens(data) {
  const claims = decodeJwt(data.access_token);
  const roles = (claims.realm_access?.roles ?? []).filter((r) => ROLES.includes(r));
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: claims.exp * 1000,
    user: {
      username: claims.preferred_username,
      name: claims.name ?? claims.preferred_username,
      firstName: claims.given_name,
      email: claims.email,
      roles,
      role: ROLES.find((r) => roles.includes(r)) ?? null,
    },
  };
}

async function requestToken(params) {
  let res;
  try {
    res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, ...params }),
    });
  } catch {
    throw new Error("Keycloak injoignable (docker compose up -d ?)");
  }
  if (!res.ok) {
    let message = "Connexion impossible (Keycloak injoignable ?)";
    try {
      const err = await res.json();
      if (err.error === "invalid_grant") message = "Identifiant ou mot de passe incorrect";
      else if (err.error_description || err.error) message = `Keycloak : ${err.error_description ?? err.error}`;
    } catch {}
    throw new Error(message);
  }
  return sessionFromTokens(await res.json());
}

function readStored() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function store(session) {
  try {
    if (session) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

// Session courante partagee avec le client API (hors React)
let current = null;
let refreshing = null;
let onChange = () => {};

// Renvoie un access token valide, en le rafraichissant s'il expire dans moins de 30 s
export async function getAccessToken() {
  if (!current) return null;
  if (Date.now() < current.expiresAt - 30_000) return current.accessToken;
  if (!refreshing) {
    refreshing = requestToken({ grant_type: "refresh_token", refresh_token: current.refreshToken })
      .then((s) => {
        current = s;
        store(s);
        onChange(s);
        return s.accessToken;
      })
      .catch(() => {
        current = null;
        store(null);
        onChange(null);
        return null;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export function clearSession() {
  current = null;
  store(null);
  onChange(null);
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onChange = setSession;
    const stored = readStored();
    current = stored;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique de sessionStorage au montage
    setSession(stored);
    setReady(true);
  }, []);

  const login = useCallback(async (username, password) => {
    const s = await requestToken({ grant_type: "password", username, password });
    if (!s.user.role) throw new Error("Ce compte n’a aucun rôle ExamTPGit");
    current = s;
    store(s);
    setSession(s);
    return s.user;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = current?.refreshToken;
    clearSession();
    if (refreshToken) {
      // ferme aussi la session cote Keycloak (au mieux)
      fetch(LOGOUT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: CLIENT_ID, refresh_token: refreshToken }),
      }).catch(() => {});
    }
  }, []);

  const value = useMemo(
    () => ({ ready, user: session?.user ?? null, login, logout }),
    [ready, session, login, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export function homeFor(role) {
  return { ENSEIGNANT: "/enseignant", ETUDIANT: "/etudiant" }[role] ?? "/login";
}
