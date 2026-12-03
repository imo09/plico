# plico - handoff 2.3.0

Data: 03/12/2026. Ramo: `claude/practical-faraday-dk73nr`. Gli handoff precedenti (`plico-handoff-2.0.0.md`, `plico-handoff-2.2.0.md`) restano validi per tutto ciò che qui non cambia.

## 1. Stato

1. **Tasto della S Pen**: tenuto premuto trasforma la penna in gomma, anche se premuto con la penna sospesa sopra lo schermo. Nelle Impostazioni, Scrittura: Gomma (predefinito), Alterna (una pressione accende e spegne la gomma) o Niente.
2. **Penna che riportava alla libreria e firma che usciva dal documento**: la cronologia ora usa una sola voce "guardia" finché c'è un livello aperto; un menu che si chiude e una finestra che si apre subito dopo non si contendono più il tasto Indietro. Il documento aperto ha una guardia di fondo: un Indietro che arriva entro 1,50 secondi dall'uso della penna si ignora (alcuni Android mandano Indietro con il tasto della penna); altrimenti Indietro esce dallo schermo intero, poi dalla Scrittura, poi dal documento.
3. **Tavolozza rapida**: si apre toccando il colore attivo o di nuovo lo strumento; colori, colori personali (fino a 6 per strumento), 5 spessori più un cursore preciso, anteprima del tratto. Resta aperta mentre si sceglie; il tocco sulla pagina la chiude e il tratto parte già con le scelte nuove.
4. **Schermo intero** in Lettura e Scrittura: pulsante nella testata, tasto F (in Lettura), voce di menu; Esc o il pulsante in alto a sinistra per uscire. Usa anche l'API Fullscreen del browser quando c'è.
5. **Selezione multipla su tablet**: la pressione lunga scattava due volte (il contextmenu di Android arriva in ritardo su un nodo già ridisegnato) e la selezione si annullava. Ora uno scatto per gesto e il ridisegno aspetta la fine del gesto.
6. **Trascinamento col dito o con la penna**: pressione lunga, poi senza alzare il dito si trascinano uno o più elementi scelti su una cartella del pannello, un riquadro cartella o "Tutti i documenti".
7. **Cartelle**: colore e icona minimal a scelta (16 icone), in creazione e con "Nome, colore e icona".
8. **Altri formati**: ePub, FB2, fumetti CBZ, immagini, testo, Markdown e HTML si importano convertiti in PDF (libri in A5 con impaginazione da lettura, Times; immagini e fumetti una pagina per immagine). Da lì si leggono, si cercano e si annotano come i PDF.
9. **Più file insieme**: Importa e il + accettano più file; con più di uno si sceglie fra documenti separati e un solo documento, si ordina, si tolgono file e si tengono solo alcune pagine (per esempio 1-3, 5). In libreria la barra di selezione ha anche "Unisci".
10. **Pagine e documenti dentro un documento aperto**: nel pannello Pagine un + fra le miniature; la finestra "Aggiungi pagine o documenti" offre pagine vuote (1-10, con sfondo a scelta), un documento della libreria (tutto o un intervallo, con i suoi segni) o file del dispositivo, prima o dopo la pagina o alla fine.
11. **Sfondi e modelli**: motivi bianco, puntini, righe, quadretti, isometrico, pentagramma; modelli Cornell, due colonne, lista attività, riunione, planner giornaliero e settimanale. Personalizza: passo, spessore, colore delle linee, carta, colonne, testata con titolo e data, margine, caselle, colonna Cornell. "Salva come modello" crea modelli personali, che si modificano, rinominano ed eliminano nelle Impostazioni.
12. **Sfondo del foglio** dal menu del documento o dal pannello Pagine: questa pagina o tutto il documento. Si cambia solo sui fogli creati in plico; le pagine dei PDF restano come sono.
13. **Predefiniti** nelle Impostazioni, sezione "Fogli e modelli": sfondo e formato del documento vuoto, sfondo delle pagine aggiunte a un PDF (nei fogli di plico la pagina nuova riprende lo sfondo di quella vicina).
14. **Guida** in una pagina a parte (`#guida`, `#guida-domande`) con le domande frequenti, compresa quella sulle copie dei file.
15. **Avvio**: "by nautargo" in basso con la versione. **Marchio** rifinito con la stessa idea: foglio davanti con angolo piegato e righe, foglio dietro più visibile, tratto ottone più pulito. Icone PNG rifatte.
16. **Dropbox**: la sincronizzazione è già costruita e provata (handoff 2.0.0). Senza chiave le Impostazioni mostrano "Dropbox in arrivo". Per accenderla basta la chiave (sezione 4).
17. **Versione**: 2.3.0.
18. **Prove**: 18 dei moduli puri, 31 dell'app nel browser (comprese una su tablet a tocco e le schermate), 7 di sincronizzazione, misure con PDF grandi. Tutte passano.

## 2. File nuovi o cambiati

| File | Cosa |
|---|---|
| `src/38-sfondi.js` | Nuovo: motivi, modelli, formati; disegno su canvas e flusso PDF degli sfondi |
| `src/44-metriche.js` | Nuovo: larghezze dei caratteri Times ed Helvetica (WinAnsi) per impaginare i libri |
| `src/45-converti.js` | Nuovo: riconoscimento dei formati e conversione in PDF (ePub, FB2, CBZ, immagini, testo, Markdown, HTML) |
| `src/55-fogli.js` | Nuovo: scelta dello sfondo con anteprima, personalizzazione, modelli personali, documento vuoto |
| `src/41-vuoto.js` | Riscritto: pagine con sfondi diversi, testi della testata, formati |
| `src/25-interfaccia.js` | Cronologia con una sola guardia, pressione lunga a uno scatto, icone nuove, marchio |
| `src/50-libreria.js` | Importa più file, ordina e unisci, conversione, icone delle cartelle, trascinamento a tocco, selezione con Indietro |
| `src/60-documento.js` | Guardia del documento, schermo intero, voci di menu nuove |
| `src/65-scrittura.js` | Tasto della penna, tavolozza rapida |
| `src/66-strumenti.js` | Il campo del Testo prende il fuoco subito |
| `src/67-pagine.js` | Inserimento di pagine e documenti, sfondo del foglio, sfondi che seguono le pagine |
| `src/70-impostazioni.js` | Fogli e modelli, tasto della penna, Guida a parte, domande frequenti |
| `src/80-sync.js` | Sezione "Dropbox in arrivo" senza chiave |
| `src/90-avvio.js` | Rotte `#guida`, file condivisi e trascinati di ogni formato |
| `manifest.webmanifest` | Condividi e Apri con accettano i nuovi formati |

## 3. Decisioni [proposte]

19. **Conversione al momento dell'importazione**, invece di un lettore ePub separato: un solo visore, la stessa ricerca, gli stessi segni, lo stesso PDF esportato e la stessa sincronizzazione. Il prezzo: il testo dei libri non si reimpagina cambiando la dimensione dei caratteri.
20. **Sfondi come pagine PDF vere**: chi riceve il PDF vede righe e modelli in qualsiasi lettore. Per ogni scheda `sfondi` tiene lo sfondo di ogni pagina (`null` per le pagine che vengono da un PDF).
21. **Tasto della penna, predefinito "tieni premuto"**: come in Samsung Notes. La gomma in fondo alle penne che la hanno funziona sempre.
22. **Indietro ignorato per 1,50 s dopo la penna**, solo nel documento aperto.
23. **Formato dei libri A5** con margini da libro, per leggere bene anche sul telefono.

## 4. Da fare fuori dal codice

24. **Chiave Dropbox**: creare l'app su Dropbox come descritto nell'handoff 2.0.0, sezione 6, punto 12 (accesso "App folder", permessi `files.metadata.read`, `files.metadata.write`, `files.content.read`, `files.content.write`, Redirect URI `https://plico.nautargo.com/`, client pubblici con PKCE consentiti). Poi la "App key" va in `src/versione.json` (`"dropbox": "..."`) oppure nella variabile `PLICO_DROPBOX`, e si ricostruisce con `node build.mjs`: la sezione Sincronizzazione compare da sola.
25. **Da provare sul Galaxy Tab con la S Pen**: tasto laterale tenuto premuto e sospeso, Indietro dopo la penna, firma, pressione lunga e trascinamento sulle cartelle, schermo intero.

## 5. Limiti noti

26. **Fumetti CBR** (archivi RAR) e CB7 non si aprono: vanno convertiti in CBZ.
27. **Caratteri fuori dall'alfabeto latino** (greco, cirillico, cinese, emoji) nei libri convertiti non si vedono: i font standard del PDF coprono solo WinAnsi.
28. **I font Times** non sono fra quelli inclusi in pdf.js (`lib/pdfjs/standard_fonts` ha solo Liberation Sans): pdf.js li disegna con un font serif del sistema. Negli altri lettori PDF si vedono in Times.
29. **ePub con impaginazione fissa** e contenuti interattivi si convertono come testo e immagini.
