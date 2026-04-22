// js/app.js — Modulo principale
//
// Importa api.js e ui.js, gestisce navigazione, form e drill-down.

import * as api from "./api.js";
import * as ui from "./ui.js";

// ============================================================
// Stato drill-down
// ============================================================

let utenteSelezionato = null; // { id, nome }
let postSelezionato = null; // { id, titolo }
let utenteInModifica = null; // utente oggetto completo, quando form è in modalità modifica
let paginaPost = 1;
const LIMITE_POST = 3;

// ============================================================
// Riferimenti DOM
// ============================================================

const sezioni = {
    login: document.getElementById("sezione-login"),
    utenti: document.getElementById("sezione-utenti"),
    post: document.getElementById("sezione-post"),
    commenti: document.getElementById("sezione-commenti"),
};

const navBottoni = {
    utenti: document.getElementById("nav-utenti"),
    post: document.getElementById("nav-post"),
    commenti: document.getElementById("nav-commenti"),
};

const liste = {
    utenti: document.getElementById("lista-utenti"),
    post: document.getElementById("lista-post"),
    commenti: document.getElementById("lista-commenti"),
};

const breadcrumbs = {
    post: document.getElementById("breadcrumb-post"),
    commenti: document.getElementById("breadcrumb-commenti"),
};

const titoli = {
    post: document.getElementById("titolo-post"),
    commenti: document.getElementById("titolo-commenti"),
};

// ============================================================
// Toggle form espandibili
// ============================================================

document.querySelectorAll(".btn-espandi").forEach((btn) => {
    btn.addEventListener("click", () => {
        const form = document.getElementById(btn.dataset.form);
        const collassato = form.classList.toggle("collassato");
        btn.classList.toggle("aperto", !collassato);
        if (collassato && btn.dataset.form === "form-utente" && utenteInModifica) {
            resetFormUtente();
        } else {
            btn.textContent = (collassato ? "▼ " : "▲ ") + btn.dataset.label;
        }
    });
});

// ============================================================
// Navigazione
// ============================================================

function mostraSezione(nome) {
    for (const [chiave, sezione] of Object.entries(sezioni)) {
        sezione.classList.toggle("nascosta", chiave !== nome);
        navBottoni[chiave]?.classList.toggle("attivo", chiave === nome);
    }
}

// ============================================================
// Auth — login / logout / stato
// ============================================================

function getUtenteLoggato() {
    const raw = localStorage.getItem("utente");
    return raw ? JSON.parse(raw) : null;
}

function aggiornaStatoLogin() {
    const utente = getUtenteLoggato();
    const statoEl = document.getElementById("stato-login");
    const logoutBtn = document.getElementById("nav-logout");
    const wrapperUtente = document.getElementById("wrapper-utente");
    const wrapperPost = document.getElementById("wrapper-post");
    const wrapperCommento = document.getElementById("wrapper-commento");

    const loginBtn = document.getElementById("nav-login");

    if (utente) {
        statoEl.textContent = `Loggato come ${utente.nome} (${utente.ruolo})`;
        logoutBtn.classList.remove("nascosta");
        loginBtn.classList.add("nascosta");
        wrapperUtente.style.display = utente.ruolo === "admin" ? "" : "none";
        wrapperPost.style.display = "";
        wrapperCommento.style.display = "";
    } else {
        statoEl.textContent = "Non sei autenticato";
        logoutBtn.classList.add("nascosta");
        loginBtn.classList.remove("nascosta");
        wrapperUtente.style.display = "none";
        wrapperPost.style.display = "none";
        wrapperCommento.style.display = "none";
    }
}

document.getElementById("form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    try {
        const { accessToken, refreshToken, utente } = await api.login(email, password);
        localStorage.setItem("token", accessToken);
        localStorage.setItem("refreshToken", refreshToken);
        localStorage.setItem("utente", JSON.stringify(utente));
        e.target.reset();
        aggiornaStatoLogin();
        mostraSezione("utenti");
        await caricaUtenti();
        await aggiornaStatistiche();
    } catch (errore) {
        ui.mostraErrore("Login fallito: " + errore.message, document.getElementById("sezione-login"));
    }
});

document.getElementById("nav-logout").addEventListener("click", async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    try { await api.logout(refreshToken); } catch { /* ignora errori di rete */ }
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("utente");
    aggiornaStatoLogin();
    mostraSezione("login");
});

document.getElementById("nav-login").addEventListener("click", () => {
    mostraSezione("login");
});

navBottoni.utenti.addEventListener("click", async () => {
    utenteSelezionato = null;
    mostraSezione("utenti");
    await caricaUtenti();
});

navBottoni.post.addEventListener("click", async () => {
    utenteSelezionato = null;
    paginaPost = 1;
    breadcrumbs.post.innerHTML = "";
    titoli.post.textContent = "Post";
    mostraSezione("post");
    await caricaPost();
});

navBottoni.commenti.addEventListener("click", async () => {
    postSelezionato = null;
    breadcrumbs.commenti.innerHTML = "";
    titoli.commenti.textContent = "Commenti";
    document.getElementById("commento-postId").value = "";
    mostraSezione("commenti");
    await caricaCommenti();
});

// ============================================================
// Caricamento dati
// ============================================================

async function caricaUtenti() {
    try {
        const utenti = await api.ottieniUtenti();
        ui.mostraUtenti(utenti, liste.utenti, {
            onVediPost: vediPostDiUtente,
            onModifica: avviaModificaUtente,
            onElimina: eliminaUtente,
        }, getUtenteLoggato());
    } catch (err) {
        ui.mostraErrore(err.message, liste.utenti);
    }
}

async function caricaPost(userId) {
    try {
        const utenteLoggato = getUtenteLoggato();
        if (userId) {
            const post = await api.ottieniPost(userId);
            ui.mostraPost(post, liste.post, {
                onVediCommenti: vediCommentiDiPost,
                onElimina: eliminaPost,
            }, utenteLoggato);
            document.getElementById("paginazione-post").innerHTML = "";
        } else {
            const risposta = await api.ottieniPost(undefined, paginaPost, LIMITE_POST);
            ui.mostraPost(risposta.dati, liste.post, {
                onVediCommenti: vediCommentiDiPost,
                onElimina: eliminaPost,
            }, utenteLoggato);
            mostraPaginazione(risposta.meta);
        }
    } catch (err) {
        ui.mostraErrore(err.message, liste.post);
    }
}

function mostraPaginazione(meta) {
    const contenitore = document.getElementById("paginazione-post");
    contenitore.innerHTML = "";
    if (meta.pagine <= 1) return;

    const btnPrec = document.createElement("button");
    btnPrec.textContent = "← Precedente";
    btnPrec.className = "btn-secondario";
    btnPrec.disabled = meta.pagina <= 1;
    btnPrec.addEventListener("click", async () => {
        paginaPost--;
        await caricaPost();
    });

    const info = document.createElement("span");
    info.textContent = `Pagina ${meta.pagina} / ${meta.pagine}`;

    const btnSucc = document.createElement("button");
    btnSucc.textContent = "Successiva →";
    btnSucc.className = "btn-secondario";
    btnSucc.disabled = meta.pagina >= meta.pagine;
    btnSucc.addEventListener("click", async () => {
        paginaPost++;
        await caricaPost();
    });

    contenitore.appendChild(btnPrec);
    contenitore.appendChild(info);
    contenitore.appendChild(btnSucc);
}

async function caricaCommenti(postId) {
    try {
        const commenti = await api.ottieniCommenti(postId);
        ui.mostraCommenti(commenti, liste.commenti, {
            onElimina: eliminaCommento,
        }, getUtenteLoggato());
    } catch (err) {
        ui.mostraErrore(err.message, liste.commenti);
    }
}

// ============================================================
// Drill-down
// ============================================================

async function vediPostDiUtente(utente) {
    utenteSelezionato = { id: utente.id, nome: utente.nome };
    titoli.post.textContent = `Post di ${utente.nome}`;
    breadcrumbs.post.innerHTML = `<a id="torna-utenti">Utenti</a> &rarr; Post di ${utente.nome}`;

    document
        .getElementById("torna-utenti")
        .addEventListener("click", async () => {
            utenteSelezionato = null;
            mostraSezione("utenti");
            await caricaUtenti();
        });

    mostraSezione("post");
    await caricaPost(utente.id);
}

async function vediCommentiDiPost(post) {
    postSelezionato = { id: post.id, titolo: post.titolo };
    titoli.commenti.textContent = `Commenti al post: ${post.titolo}`;
    breadcrumbs.commenti.innerHTML = `<a id="torna-post">Post</a> &rarr; Commenti`;
    document.getElementById("commento-postId").value = post.id;

    document
        .getElementById("torna-post")
        .addEventListener("click", async () => {
            postSelezionato = null;
            mostraSezione("post");
            if (utenteSelezionato) {
                await caricaPost(utenteSelezionato.id);
            } else {
                breadcrumbs.post.innerHTML = "";
                titoli.post.textContent = "Post";
                await caricaPost();
            }
        });

    mostraSezione("commenti");
    await caricaCommenti(post.id);
}

// ============================================================
// Modifica utente (Es. 3)
// ============================================================

function compilaFormUtente(utente) {
    document.getElementById("utente-nome").value = utente.nome || "";
    document.getElementById("utente-email").value = utente.email || "";
    document.getElementById("utente-citta").value = utente.citta || "";
    document.getElementById("utente-cf").value = utente.codiceFiscale || "";
    document.getElementById("utente-sesso").value = utente.sesso || "";
    document.getElementById("utente-data-nascita").value = utente.dataNascita
        ? utente.dataNascita.slice(0, 10)
        : "";
    document.getElementById("utente-telefono").value = utente.telefono || "";
}

function resetFormUtente() {
    utenteInModifica = null;
    document.getElementById("form-utente").reset();
    document.getElementById("btn-submit-utente").textContent = "Crea Utente";
    document.getElementById("btn-annulla-utente").classList.add("nascosta");
    const pwd = document.getElementById("utente-password");
    pwd.required = true;
    pwd.setAttribute("minlength", "8");
    const btn = document.querySelector('[data-form="form-utente"]');
    const aperto = !document.getElementById("form-utente").classList.contains("collassato");
    btn.textContent = (aperto ? "▲ " : "▼ ") + btn.dataset.label;
}

function apriForm(formId) {
    const form = document.getElementById(formId);
    const btn = document.querySelector(`[data-form="${formId}"]`);
    if (form.classList.contains("collassato")) {
        form.classList.remove("collassato");
        btn.classList.add("aperto");
        btn.textContent = "▲ " + btn.dataset.label;
    }
}

function avviaModificaUtente(utente) {
    utenteInModifica = utente;
    apriForm("form-utente");
    compilaFormUtente(utente);
    document.querySelector('[data-form="form-utente"]').textContent = "▲ Modifica Utente";
    document.getElementById("btn-submit-utente").textContent = "Salva Modifiche";
    document.getElementById("btn-annulla-utente").classList.remove("nascosta");
    const pwd = document.getElementById("utente-password");
    pwd.required = false;
    pwd.removeAttribute("minlength");
    document.getElementById("form-utente").scrollIntoView({ behavior: "smooth" });
}

document.getElementById("btn-annulla-utente").addEventListener("click", resetFormUtente);

// ============================================================
// Eliminazione
// ============================================================

async function eliminaUtente(id) {
    if (!confirm("Sei sicuro di voler eliminare questo utente?")) return;
    try {
        await api.eliminaUtente(id);
        await caricaUtenti();
        await aggiornaStatistiche();
    } catch (err) {
        ui.mostraErrore(err.message, liste.utenti);
    }
}

async function eliminaPost(id) {
    if (!confirm("Sei sicuro di voler eliminare questo post?")) return;
    try {
        await api.eliminaPost(id);
        await caricaPost(utenteSelezionato?.id);
        await aggiornaStatistiche();
    } catch (err) {
        ui.mostraErrore(err.message, liste.post);
    }
}

async function eliminaCommento(id) {
    if (!confirm("Sei sicuro di voler eliminare questo commento?")) return;
    try {
        await api.eliminaCommento(id);
        await caricaCommenti(postSelezionato?.id);
        await aggiornaStatistiche();
    } catch (err) {
        ui.mostraErrore(err.message, liste.commenti);
    }
}

// ============================================================
// Form — Creazione
// ============================================================

document.getElementById("form-utente").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = document.getElementById("utente-nome").value.trim();
    const email = document.getElementById("utente-email").value.trim();
    const citta = document.getElementById("utente-citta").value.trim();
    const codiceFiscale = document
        .getElementById("utente-cf")
        .value.trim()
        .toUpperCase();
    const sesso = document.getElementById("utente-sesso").value;
    const dataNascita = document.getElementById("utente-data-nascita").value;
    const telefono = document.getElementById("utente-telefono").value.trim();
    const password = document.getElementById("utente-password").value;

    const regexCF = /^[A-Z]{6}[0-9]{2}[A-Z][0-9]{2}[A-Z][0-9]{3}[A-Z]$/;
    if (!regexCF.test(codiceFiscale)) {
        ui.mostraErrore("Codice fiscale non valido", liste.utenti);
        return;
    }

    try {
        if (utenteInModifica) {
            await api.aggiornaUtente(utenteInModifica.id, { nome, email, citta, codiceFiscale, sesso, dataNascita, telefono });
            resetFormUtente();
        } else {
            await api.creaUtente({ nome, email, citta, codiceFiscale, sesso, dataNascita, telefono, password });
            e.target.reset();
        }
        await caricaUtenti();
        await aggiornaStatistiche();
    } catch (err) {
        ui.mostraErrore(err.message, liste.utenti);
    }
});

document.getElementById("form-post").addEventListener("submit", async (e) => {
    e.preventDefault();
    const userId = getUtenteLoggato()?.id;
    const titolo = document.getElementById("post-titolo").value.trim();
    const corpo = document.getElementById("post-corpo").value.trim();

    if (!userId) {
        ui.mostraErrore("Devi essere loggato per creare un post", liste.post);
        return;
    }

    try {
        await api.creaPost({ userId, titolo, corpo });
        e.target.reset();
        await caricaPost(utenteSelezionato?.id);
        await aggiornaStatistiche();
    } catch (err) {
        ui.mostraErrore(err.message, liste.post);
    }
});

document
    .getElementById("form-commento")
    .addEventListener("submit", async (e) => {
        e.preventDefault();
        const postId = parseInt(
            document.getElementById("commento-postId").value,
        );
        const nome = document.getElementById("commento-nome").value.trim();
        const email = document.getElementById("commento-email").value.trim();
        const corpo = document.getElementById("commento-corpo").value.trim();

        try {
            await api.creaCommento({ postId, nome, email, corpo });
            e.target.reset();
            // Mantieni il postId pre-compilato se in drill-down
            if (postSelezionato) {
                document.getElementById("commento-postId").value =
                    postSelezionato.id;
            }
            await caricaCommenti(postSelezionato?.id);
            await aggiornaStatistiche();
        } catch (err) {
            ui.mostraErrore(err.message, liste.commenti);
        }
    });

// ============================================================
// Statistiche (Es. 5)
// ============================================================

async function aggiornaStatistiche() {
    const [utenti, rispostaPost, commenti] = await Promise.all([
        api.ottieniUtenti(),
        api.ottieniPost(undefined, 1, 1),
        api.ottieniCommenti(),
    ]);
    document.getElementById("statistiche").textContent =
        `Utenti: ${utenti.length} | Post: ${rispostaPost.meta.totale} | Commenti: ${commenti.length}`;
}

// ============================================================
// Calcolatore Codice Fiscale
// ============================================================

function estraiCognomeCF(str) {
    const s = str.toUpperCase().replace(/[^A-Z]/g, "");
    const consonanti = s.split("").filter((c) => !"AEIOU".includes(c));
    const vocali = s.split("").filter((c) => "AEIOU".includes(c));
    return (consonanti.join("") + vocali.join("") + "XXX").slice(0, 3);
}

function estraiNomeCF(str) {
    const s = str.toUpperCase().replace(/[^A-Z]/g, "");
    const consonanti = s.split("").filter((c) => !"AEIOU".includes(c));
    const vocali = s.split("").filter((c) => "AEIOU".includes(c));
    if (consonanti.length >= 4) {
        return consonanti[0] + consonanti[2] + consonanti[3];
    }
    return (consonanti.join("") + vocali.join("") + "XXX").slice(0, 3);
}

function calcolaControlloCodiceFiscale(parziale) {
    const dispari = {
        0: 1,
        1: 0,
        2: 5,
        3: 7,
        4: 9,
        5: 13,
        6: 15,
        7: 17,
        8: 19,
        9: 21,
        A: 1,
        B: 0,
        C: 5,
        D: 7,
        E: 9,
        F: 13,
        G: 15,
        H: 17,
        I: 19,
        J: 21,
        K: 2,
        L: 4,
        M: 18,
        N: 20,
        O: 11,
        P: 3,
        Q: 6,
        R: 8,
        S: 12,
        T: 14,
        U: 16,
        V: 10,
        W: 22,
        X: 25,
        Y: 24,
        Z: 23,
    };
    const pari = {
        0: 0,
        1: 1,
        2: 2,
        3: 3,
        4: 4,
        5: 5,
        6: 6,
        7: 7,
        8: 8,
        9: 9,
        A: 0,
        B: 1,
        C: 2,
        D: 3,
        E: 4,
        F: 5,
        G: 6,
        H: 7,
        I: 8,
        J: 9,
        K: 10,
        L: 11,
        M: 12,
        N: 13,
        O: 14,
        P: 15,
        Q: 16,
        R: 17,
        S: 18,
        T: 19,
        U: 20,
        V: 21,
        W: 22,
        X: 23,
        Y: 24,
        Z: 25,
    };

    let somma = 0;
    for (let i = 0; i < 15; i++) {
        // L'indice 0 è la 1ª posizione (dispari), l'indice 1 è la 2ª (pari)
        const car = parziale[i].toUpperCase();
        somma += i % 2 === 0 ? dispari[car] : pari[car];
    }

    return String.fromCharCode(65 + (somma % 26));
}

function calcolaCodiceFiscale({
    cognome,
    nome,
    sesso,
    dataNascita,
    codiceBelfiore,
}) {
    const mesi = ["A", "B", "C", "D", "E", "H", "L", "M", "P", "R", "S", "T"];
    const parteCognome = estraiCognomeCF(cognome);
    const parteNome = estraiNomeCF(nome);
    const anno = dataNascita.slice(2, 4);
    const mese = mesi[parseInt(dataNascita.slice(5, 7)) - 1];
    const giorno = parseInt(dataNascita.slice(8, 10));
    const giornoStr = (sesso === "F" ? giorno + 40 : giorno)
        .toString()
        .padStart(2, "0");
    const comune = codiceBelfiore.toUpperCase();
    const parziale =
        parteCognome + parteNome + anno + mese + giornoStr + comune;
    return parziale + calcolaControlloCodiceFiscale(parziale);
}

// --- Gestione modal ---

const modalCF = document.getElementById("modal-cf");

document.getElementById("btn-calcola-cf").addEventListener("click", () => {
    modalCF.classList.add("aperta");
});

document.getElementById("modal-cf-chiudi").addEventListener("click", () => {
    modalCF.classList.remove("aperta");
});

modalCF.addEventListener("click", (e) => {
    if (e.target === modalCF) modalCF.classList.remove("aperta");
});

document.getElementById("form-calcola-cf").addEventListener("submit", (e) => {
    e.preventDefault();
    const cognome = document.getElementById("cf-cognome").value.trim();
    const nome = document.getElementById("cf-nome").value.trim();
    const sesso = document.getElementById("cf-sesso").value;
    const dataNascita = document.getElementById("cf-data").value;
    const comuneInput = document.getElementById("cf-comune").value.trim();

    // Accetta sia "Roma — H501" (da datalist) sia "H501" diretto
    const match = comuneInput.match(/([A-Za-z]\d{3})$/);
    if (!match) {
        alert(
            "Comune non valido. Selezionalo dalla lista o inserisci il codice belfiore (es. H501).",
        );
        return;
    }
    const codiceBelfiore = match[1].toUpperCase();

    const cf = calcolaCodiceFiscale({
        cognome,
        nome,
        sesso,
        dataNascita,
        codiceBelfiore,
    });
    document.getElementById("utente-cf").value = cf;
    modalCF.classList.remove("aperta");
    document.getElementById("form-calcola-cf").reset();
});

// ============================================================
// Filtro ricerca utenti (Es. 4)
// ============================================================

document.getElementById("ricerca-utenti").addEventListener("input", (e) => {
    const testo = e.target.value.toLowerCase();
    document.querySelectorAll("#lista-utenti .card").forEach((card) => {
        card.style.display = card.textContent.toLowerCase().includes(testo) ? "" : "none";
    });
});

document.getElementById("ricerca-post").addEventListener("input", (e) => {
    const testo = e.target.value.toLowerCase();
    document.querySelectorAll("#lista-post .card").forEach((card) => {
        card.style.display = card.textContent.toLowerCase().includes(testo) ? "" : "none";
    });
});

document.getElementById("ricerca-commenti").addEventListener("input", (e) => {
    const testo = e.target.value.toLowerCase();
    document.querySelectorAll("#lista-commenti .card").forEach((card) => {
        card.style.display = card.textContent.toLowerCase().includes(testo) ? "" : "none";
    });
});

// ============================================================
// Avvio — Carica la lista utenti all'apertura
// ============================================================

aggiornaStatoLogin();
if (getUtenteLoggato()) {
    mostraSezione("utenti");
    caricaUtenti();
} else {
    mostraSezione("login");
}
aggiornaStatistiche();
