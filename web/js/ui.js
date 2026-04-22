// js/ui.js — Funzioni di rendering DOM
//
// Ogni funzione riceve dati + contenitore + callbacks.
// Nessuna chiamata API qui — solo costruzione HTML.

// ============================================================
// Helper
// ============================================================

export function pulisciContenitore(contenitore) {
    contenitore.innerHTML = "";
}

export function mostraErrore(messaggio, contenitore) {
    const div = document.createElement("div");
    div.className = "errore";
    div.textContent = messaggio;
    contenitore.prepend(div);

    // Rimuovi dopo 4 secondi
    setTimeout(() => div.remove(), 4000);
}

function mostraVuoto(contenitore, testo) {
    contenitore.innerHTML = `<p class="vuoto">${testo}</p>`;
}

// ============================================================
// Utenti
// ============================================================

/**
 * @param {Array} utenti
 * @param {HTMLElement} contenitore
 * @param {{ onVediPost: Function, onElimina: Function }} callbacks
 */
export function mostraUtenti(utenti, contenitore, callbacks = {}, utenteLoggato = null) {
    pulisciContenitore(contenitore);

    if (utenti.length === 0) {
        mostraVuoto(contenitore, "Nessun utente trovato");
        return;
    }

    const isAdmin = utenteLoggato?.ruolo === "admin";

    // Utente loggato in cima
    if (utenteLoggato) {
        utenti = [
            ...utenti.filter(u => u.id === utenteLoggato.id),
            ...utenti.filter(u => u.id !== utenteLoggato.id),
        ];
    }

    utenti.forEach(utente => {
        const isSelf = utenteLoggato?.id === utente.id;
        const card = document.createElement("div");
        card.className = isSelf ? "card card-self" : "card";
        card.innerHTML = `
            <h3>${utente.nome}${isSelf ? ' <span class="badge-tu">tu</span>' : ""}</h3>
            <p>${utente.email}</p>
            <p>${utente.citta || "Nessuna citta"}</p>
            <p>CF: ${utente.codiceFiscale || "—"}</p>
            <p>Sesso: ${utente.sesso || "—"}</p>
            ${utente.dataNascita ? `<p>Nato/a il: ${utente.dataNascita}</p>` : ""}
            ${utente.telefono ? `<p>Tel: ${utente.telefono}</p>` : ""}
            ${utente.creatoIl ? `<p class="timestamp">Creato il: ${new Date(utente.creatoIl).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}</p>` : ""}
            <div class="azioni">
                <button class="btn-primario" data-azione="vedi-post">Vedi Post</button>
                ${isAdmin ? `<button class="btn-secondario" data-azione="modifica">Modifica</button>` : ""}
                ${isAdmin ? `<button class="btn-pericolo" data-azione="elimina">Elimina</button>` : ""}
            </div>
        `;

        card.querySelector('[data-azione="vedi-post"]').addEventListener("click", () => {
            callbacks.onVediPost(utente);
        });

        card.querySelector('[data-azione="modifica"]')?.addEventListener("click", () => {
            callbacks.onModifica(utente);
        });

        card.querySelector('[data-azione="elimina"]')?.addEventListener("click", () => {
            callbacks.onElimina(utente.id);
        });

        contenitore.appendChild(card);
    });
}

// ============================================================
// Post
// ============================================================

/**
 * @param {Array} post
 * @param {HTMLElement} contenitore
 * @param {{ onVediCommenti: Function, onElimina: Function }} callbacks
 */
export function mostraPost(post, contenitore, callbacks, utenteLoggato = null) {
    pulisciContenitore(contenitore);

    if (post.length === 0) {
        mostraVuoto(contenitore, "Nessun post trovato");
        return;
    }

    post.forEach(p => {
        const isAutore = utenteLoggato?.id === p.userId;
        const isAdmin = utenteLoggato?.ruolo === "admin";
        const puoScrivere = isAutore || isAdmin;

        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
            <h3>${p.titolo}</h3>
            ${p.nomeAutore ? `<p><strong>Di:</strong> ${p.nomeAutore}</p>` : ""}
            <p>${p.corpo}</p>
            ${p.creatoIl ? `<p class="timestamp">Creato il: ${new Date(p.creatoIl).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}</p>` : ""}
            <div class="azioni">
                <button class="btn-primario" data-azione="vedi-commenti">Vedi Commenti</button>
                ${puoScrivere ? `<button class="btn-pericolo" data-azione="elimina">Elimina</button>` : ""}
            </div>
        `;

        card.querySelector('[data-azione="vedi-commenti"]').addEventListener("click", () => {
            callbacks.onVediCommenti(p);
        });

        card.querySelector('[data-azione="elimina"]')?.addEventListener("click", () => {
            callbacks.onElimina(p.id);
        });

        contenitore.appendChild(card);
    });
}

// ============================================================
// Commenti
// ============================================================

/**
 * @param {Array} commenti
 * @param {HTMLElement} contenitore
 * @param {{ onElimina: Function }} callbacks
 */
export function mostraCommenti(commenti, contenitore, callbacks, utenteLoggato = null) {
    pulisciContenitore(contenitore);

    if (commenti.length === 0) {
        mostraVuoto(contenitore, "Nessun commento trovato");
        return;
    }

    commenti.forEach(c => {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
            <h3>${c.nome}</h3>
            ${c.titoloPost ? `<p><strong>Post:</strong> ${c.titoloPost}</p>` : ""}
            <p>${c.email}</p>
            <p>${c.corpo}</p>
            ${c.creatoIl ? `<p class="timestamp">Creato il: ${new Date(c.creatoIl).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}</p>` : ""}
            <div class="azioni">
                ${utenteLoggato ? `<button class="btn-pericolo" data-azione="elimina">Elimina</button>` : ""}
            </div>
        `;

        card.querySelector('[data-azione="elimina"]')?.addEventListener("click", () => {
            callbacks.onElimina(c.id);
        });

        contenitore.appendChild(card);
    });
}
