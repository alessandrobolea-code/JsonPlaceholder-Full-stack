// routes/auth.js — Registrazione, login, refresh e logout con JWT

import { Router } from "express";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { creaUtente, trovaUtentePerEmail, trovaUtentePerId } from "../database/queries/utenti.js";
import { salvaRefreshToken, trovaRefreshToken, eliminaRefreshToken } from "../database/queries/refreshToken.js";

const router = Router();

function firmaAccessToken(utente) {
    return jwt.sign(
        { id: utente.id, email: utente.email, ruolo: utente.ruolo },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
    );
}

function utentePublico(utente) {
    return { id: utente.id, nome: utente.nome, email: utente.email, ruolo: utente.ruolo };
}

// ============================================================
// POST /api/auth/registrazione
// ============================================================

router.post("/registrazione", async (req, res) => {
    try {
        const { nome, email, citta, codiceFiscale, sesso, dataNascita, telefono, password } = req.body;

        if (!nome || !email || !codiceFiscale || !sesso) {
            return res.status(400).json({
                errore: "I campi 'nome', 'email', 'codiceFiscale' e 'sesso' sono obbligatori"
            });
        }

        if (!password || password.length < 8) {
            return res.status(400).json({
                errore: "Il campo 'password' è obbligatorio e deve avere almeno 8 caratteri"
            });
        }

        const utente = await creaUtente({ nome, email, citta, codiceFiscale, sesso, dataNascita, telefono, password });
        const accessToken = firmaAccessToken(utente);
        const refreshToken = randomUUID();
        await salvaRefreshToken(utente.id, refreshToken);

        res.status(201).json({
            accessToken,
            refreshToken,
            utente: utentePublico(utente)
        });
    } catch (errore) {
        console.error("Errore POST /api/auth/registrazione:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// ============================================================
// POST /api/auth/login
// ============================================================

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ errore: "Email e password sono obbligatori" });
        }

        const utente = await trovaUtentePerEmail(email);
        if (!utente) {
            return res.status(401).json({ errore: "Credenziali non valide" });
        }

        const valida = await bcrypt.compare(password, utente.password);
        if (!valida) {
            return res.status(401).json({ errore: "Credenziali non valide" });
        }

        const accessToken = firmaAccessToken(utente);
        const refreshToken = randomUUID();
        await salvaRefreshToken(utente.id, refreshToken);

        res.json({
            accessToken,
            refreshToken,
            utente: utentePublico(utente)
        });
    } catch (errore) {
        console.error("Errore POST /api/auth/login:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// ============================================================
// POST /api/auth/refresh — Ottieni nuovo access token
// ============================================================

router.post("/refresh", async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return res.status(400).json({ errore: "Refresh token mancante" });
        }

        const record = await trovaRefreshToken(refreshToken);
        if (!record || new Date(record.scadenza) < new Date()) {
            return res.status(401).json({ errore: "Refresh token non valido o scaduto" });
        }

        const utente = await trovaUtentePerId(record.utenteId);
        const accessToken = firmaAccessToken(utente);

        res.json({ accessToken });
    } catch (errore) {
        console.error("Errore POST /api/auth/refresh:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// ============================================================
// POST /api/auth/logout — Invalida il refresh token
// ============================================================

router.post("/logout", async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (refreshToken) {
            await eliminaRefreshToken(refreshToken);
        }
        res.json({ messaggio: "Logout effettuato" });
    } catch (errore) {
        console.error("Errore POST /api/auth/logout:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

export default router;
