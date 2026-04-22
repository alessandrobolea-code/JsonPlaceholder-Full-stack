// database/queries/refreshToken.js — Gestione refresh token nel DB

import pool from "../connessione.js";

const SETTE_GIORNI_MS = 7 * 24 * 60 * 60 * 1000;

export async function salvaRefreshToken(utenteId, token) {
    const scadenza = new Date(Date.now() + SETTE_GIORNI_MS);
    await pool.query(
        "INSERT INTO refresh_token (utenteId, token, scadenza) VALUES (?, ?, ?)",
        [utenteId, token, scadenza]
    );
}

export async function trovaRefreshToken(token) {
    const [righe] = await pool.query(
        "SELECT * FROM refresh_token WHERE token = ?",
        [token]
    );
    return righe[0];
}

export async function eliminaRefreshToken(token) {
    await pool.query("DELETE FROM refresh_token WHERE token = ?", [token]);
}
