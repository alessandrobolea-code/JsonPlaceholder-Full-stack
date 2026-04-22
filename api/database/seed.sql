-- database/seed.sql — Dati iniziali
--
-- Inserisce gli stessi dati che avevamo nel vecchio database.js.
-- Viene eseguito automaticamente da Docker al primo avvio.

-- Le password in chiaro sono tutte "password123" — qui sono salvate come hash bcrypt
-- Mario Rossi è admin, gli altri sono utenti normali
INSERT INTO utenti (id, nome, email, citta, codiceFiscale, sesso, dataNascita, telefono, password, ruolo) VALUES
    (1, 'Mario Rossi',    'mario@email.com',  'Roma',    'RSSMRA90A01H501A', 'M',     '1990-01-01', '+39 06 1234567', '$2b$10$WLYwhyDwC5QYiCeL4YeK7.oTZq22XZ4fuZh6mRMO0d5GSMJfG6jki', 'admin'),
    (2, 'Luigi Verdi',    'luigi@email.com',  'Milano',  'VRDLGU85B15F205X', 'M',     '1985-02-15', '+39 02 9876543', '$2b$10$Uh8D37xNIyM9GVyhzcdp3egJ7aqVwRpXTD.fQSs8QvpzmciZALQ4K', 'utente'),
    (3, 'Peach Bianchi',  'peach@email.com',  'Napoli',  'BNCPCH92C44F839Z', 'F',     '1992-03-04', '+39 081 555123', '$2b$10$0/w7f8fBxVc4wXM2j5FUUu88njp2ke0Wr8j3SHYf56vI8urE7MD/S', 'utente'),
    (4, 'Toad Gialli',    'toad@email.com',   'Torino',  'GLLTDO88D05L219W', 'M',     '1988-04-05', NULL,             '$2b$10$h3xr01BbtHlJwuYKHFfcoud9Awo4RuNibmTGglFNUIk8ysf.oQHBO', 'utente'),
    (5, 'Bowser Neri',    'bowser@email.com', 'Firenze', 'NRIBWS95E20D612Y', 'Altro', '1995-05-20', '+39 055 7654321','$2b$10$PJsZV5DCFKCuhzx7xDqg4OQkH37bjP1vTiysY3ZqZW2NB8ESyer7K', 'utente');

INSERT INTO post (id, userId, titolo, corpo) VALUES
    (1, 1, 'Il mio primo post',          'Ciao a tutti! Questo è il mio primo post sulla piattaforma.'),
    (2, 1, 'Node.js è fantastico',       'Oggi ho imparato a creare un server con Express.js.'),
    (3, 2, 'Ricetta pasta e fagioli',    'Ingredienti: pasta, fagioli, olio, aglio, peperoncino...'),
    (4, 3, 'Viaggio a Parigi',           'La Tour Eiffel è ancora più bella dal vivo di quanto immaginassi.'),
    (5, 3, 'Consigli per lo studio',     'Ecco i miei 5 consigli per studiare programmazione in modo efficace.'),
    (6, 4, 'Recensione: The Last of Us', 'Un capolavoro videoludico che emoziona dall''inizio alla fine.'),
    (7, 5, 'Il futuro dell''AI',         'L''intelligenza artificiale sta cambiando il modo in cui lavoriamo.'),
    (8, 2, 'La mia città preferita',     'Milano non è solo moda e business, ha anche una grande anima culturale.');

INSERT INTO commenti (id, postId, nome, email, corpo) VALUES
    (1,  1, 'Luigi Verdi',   'luigi@email.com',  'Benvenuto nella piattaforma!'),
    (2,  1, 'Peach Bianchi', 'peach@email.com',   'Bel primo post, complimenti!'),
    (3,  2, 'Toad Gialli',   'toad@email.com',    'Anche io sto imparando Node.js, è davvero potente.'),
    (4,  3, 'Mario Rossi',   'mario@email.com',   'Ottima ricetta! La provo stasera.'),
    (5,  4, 'Bowser Neri',   'bowser@email.com',  'Parigi è nella mia bucket list, grazie per il racconto!'),
    (6,  4, 'Luigi Verdi',   'luigi@email.com',   'Ci sono stato l''anno scorso, confermo tutto!'),
    (7,  5, 'Toad Gialli',   'toad@email.com',    'Il consiglio sulla pratica quotidiana è il più importante.'),
    (8,  7, 'Mario Rossi',   'mario@email.com',   'L''AI è un tema affascinante ma anche un po'' spaventoso.'),
    (9,  7, 'Peach Bianchi', 'peach@email.com',   'Sono d''accordo, l''importante è usarla in modo etico.'),
    (10, 6, 'Luigi Verdi',   'luigi@email.com',   'Capolavoro assoluto, lo sto rigiocando per la terza volta.');
