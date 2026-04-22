// middleware/autenticazione.js — Verifica JWT e controllo ruoli

import jwt from "jsonwebtoken";

// Verifica il token Bearer nell'header Authorization.
// Se valido, popola req.utente con il payload e chiama next().
export function richiediAutenticazione(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ errore: "Token mancante" });
    }

    const token = header.slice(7);
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.utente = payload;
        next();
    } catch {
        return res.status(401).json({ errore: "Token non valido o scaduto" });
    }
}

// Factory che restituisce un middleware di autorizzazione per uno o più ruoli.
// Deve essere usato DOPO richiediAutenticazione (dipende da req.utente).
export function richiediRuolo(...ruoliPermessi) {
    return (req, res, next) => {
        if (!req.utente || !ruoliPermessi.includes(req.utente.ruolo)) {
            return res.status(403).json({ errore: "Permessi insufficienti" });
        }
        next();
    };
}
