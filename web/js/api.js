// js/api.js — Modulo per le chiamate API

const BASE_URL = "http://localhost:3000/api";

// ============================================================
// Helper privato — fetch con JSON, auth header, auto-refresh
// ============================================================

async function tentaRefresh() {
    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) return false;
    try {
        const risposta = await fetch(`${BASE_URL}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken }),
        });
        if (!risposta.ok) {
            localStorage.removeItem("token");
            localStorage.removeItem("refreshToken");
            localStorage.removeItem("utente");
            return false;
        }
        const { accessToken } = await risposta.json();
        localStorage.setItem("token", accessToken);
        return true;
    } catch {
        return false;
    }
}

async function chiamataApi(percorso, opzioni = {}, tentativo = 1) {
    const token = localStorage.getItem("token");
    const headers = {
        "Content-Type": "application/json",
        ...opzioni.headers,
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const risposta = await fetch(`${BASE_URL}${percorso}`, { ...opzioni, headers });

    // Token scaduto → prova refresh automatico (una sola volta)
    if (risposta.status === 401 && tentativo === 1) {
        const ok = await tentaRefresh();
        if (ok) return chiamataApi(percorso, opzioni, 2);
    }

    const dati = await risposta.json();

    if (!risposta.ok) {
        throw new Error(dati.errore || "Errore sconosciuto");
    }

    return dati;
}

// ============================================================
// Auth
// ============================================================

export async function login(email, password) {
    return chiamataApi("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
    });
}

export async function logout(refreshToken) {
    return chiamataApi("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
    });
}

// ============================================================
// Utenti
// ============================================================

export async function ottieniUtenti() {
    return chiamataApi("/utenti");
}

export async function aggiornaUtente(id, dati) {
    return chiamataApi(`/utenti/${id}`, {
        method: "PUT",
        body: JSON.stringify(dati),
    });
}

export async function creaUtente(dati) {
    return chiamataApi("/utenti", {
        method: "POST",
        body: JSON.stringify(dati),
    });
}

export async function eliminaUtente(id) {
    return chiamataApi(`/utenti/${id}`, { method: "DELETE" });
}

// ============================================================
// Post
// ============================================================

export async function ottieniPost(userId, pagina, limite) {
    const params = new URLSearchParams();
    if (userId) params.set("userId", userId);
    if (pagina) params.set("pagina", pagina);
    if (limite) params.set("limite", limite);
    const query = params.toString() ? `?${params.toString()}` : "";
    return chiamataApi(`/post${query}`);
}

export async function creaPost(dati) {
    return chiamataApi("/post", {
        method: "POST",
        body: JSON.stringify(dati),
    });
}

export async function eliminaPost(id) {
    return chiamataApi(`/post/${id}`, { method: "DELETE" });
}

// ============================================================
// Commenti
// ============================================================

export async function ottieniCommenti(postId) {
    const query = postId ? `?postId=${postId}` : "";
    return chiamataApi(`/commenti${query}`);
}

export async function creaCommento(dati) {
    return chiamataApi("/commenti", {
        method: "POST",
        body: JSON.stringify(dati),
    });
}

export async function eliminaCommento(id) {
    return chiamataApi(`/commenti/${id}`, { method: "DELETE" });
}
