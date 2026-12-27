# plico - handoff 2.7.0

Data: 27/12/2026. Gli handoff precedenti (dalla `plico-handoff-2.0.0.md` alla `plico-handoff-2.6.0.md`) restano validi per tutto ciò che qui non cambia.

## 1. Stato

1. **Sola lettura**: un PDF si apre senza importarlo. plico non ne tiene una copia: lo legge a blocchi dal file e salva solo una voce (nome, peso, pagine, ultima pagina e, dove il browser lo dà, il riferimento al file). Nel visore compaiono l'etichetta "Sola lettura" e il tasto "Aggiungi alla libreria"; non ci sono Scrivi, Rinomina, Condividi né i fogli aggiunti in fondo, e la penna non porta in Scrittura.
2. **Aggiungi alla libreria**: importa il PDF aperto, lo riapre alla stessa pagina pronto per scriverci e toglie la voce dai recenti.
3. **Come si entra**: "Apri senza importare" nel menu del +; un solo PDF che arriva da Condividi, da Apri con o trascinato dentro fa comparire la scelta "Solo leggere" o "Importa in libreria". Più file insieme e i formati diversi dal PDF si importano come prima.
4. **Impostazione**: Impostazioni, Archivio, "PDF che arrivano da fuori": Chiedi (in partenza), Solo lettura, Importa.
5. **Recenti**: voce "Sola lettura" nel pannello con l'elenco (al massimo 20), e striscia "Sola lettura - non in libreria" accanto a "Riprendi" con l'ultimo aperto. Con il riferimento al file la voce si riapre con un tocco (il browser può chiedere il permesso); senza, plico chiede di scegliere di nuovo il file e riprende dalla pagina lasciata. "Togli dall'elenco" nel menu della voce.
6. **Identità nuova**: tema chiaro in azzurro pastello con blu notte e giallo evidenziatore; tema scuro quasi nero con testo avorio e ambra. Titoli e nome in Bricolage Grotesque, interfaccia in DM Sans. Pannello a tutta altezza, pulsanti a pillola, "+" color evidenziatore.
7. **Icona**: evidenziatore inclinato al centro di un riquadro blu notte, che si stacca dal fondo chiaro. Rifatte `icone/plico.svg` e i tre PNG.
8. **Splash**: il nome compare, l'evidenziatore lo ripassa lasciando la striscia e si ferma alla sua destra; nome ed evidenziatore insieme stanno al centro. Dura 1,75 secondi e segue il tema. Resta spenta con "riduci movimento" o dalle Impostazioni.
9. **Versione**: 2.7.0.
10. **Prove**: le 25 dei moduli puri, quelle dell'app, della sincronizzazione, dei file grandi e delle novità 2.6, più `prove/sola-lettura.cjs` con 13 prove. Tutte passano.

## 2. File cambiati

| File | Cosa |
|---|---|
| `src/48-esterni.js` | Nuovo: voci dei PDF in sola lettura e documento aperto adesso |
| `src/30-archivio.js` | Archivio `esterni`, base dati alla versione 2 |
| `src/50-libreria.js` | Apertura senza importare, scelta all'arrivo, elenco e striscia, voce del pannello |
| `src/60-documento.js` | Visore in sola lettura, "Aggiungi alla libreria", menu ridotto |
| `src/67-pagine.js` | Niente fogli in fondo in sola lettura |
| `src/90-avvio.js` | Percorsi `#esterno` e `#solalettura`, arrivi da Condividi, Apri con e trascinamento |
| `src/70-impostazioni.js`, `src/22-lingua.js` | Impostazione, Guida, testi in inglese |
| `src/10-stile.css`, `src/00-guscio.html`, `src/25-interfaccia.js` | Colori, caratteri, identità, splash, marchio, icona dell'occhio |
| `src/font/` | DM Sans variabile e Bricolage Grotesque 800 al posto di Space Grotesk, Space Mono e Poppins |
| `icone/`, `manifest.webmanifest`, `LICENZE.txt` | Icona nuova, colori del manifesto, licenze dei caratteri |
| `prove/sola-lettura.cjs` | Prove nuove |

## 3. Decisioni

11. **Niente copia**: in sola lettura il PDF resta dov'è. Ricaricando la pagina il file non è più in memoria e si torna all'elenco.
12. **Solo PDF**: gli altri formati passano dalla conversione, quindi si importano.
13. **Nessun limite di 200 MB in sola lettura**: il limite vale per l'importazione, e torna con "Aggiungi alla libreria".
14. **Recenti solo sul dispositivo**: l'archivio `esterni` non entra nella sincronizzazione né nella copia di sicurezza; l'impostazione "PDF che arrivano da fuori" sì.
15. **Voce riconosciuta da nome e peso**: riaprendo lo stesso file si riusa la voce e la sua pagina.
16. **Numeri**: senza Space Mono, le cifre usano DM Sans a larghezza fissa.

## 4. Da provare sul Galaxy Tab

17. **Riferimento al file**: verificare se "Apri senza importare" su Chrome per Android usa il selettore nuovo e se la voce si riapre con un tocco. Se no, plico chiede ogni volta di scegliere di nuovo il file.
18. **Apri con**: verificare se plico compare fra le app che aprono un PDF. Se no, l'ingresso resta Condividi, che non dà il riferimento al file.
19. **PDF molto grandi** in sola lettura: tempi di apertura e scorrimento oltre i 200 MB.
20. **Splash e icona** sulla schermata Home, anche con l'icona a maschera.

## 5. Limiti noti

21. **Da Condividi e dal selettore classico** arriva solo una copia in memoria: la voce resta "da scegliere di nuovo".
22. **File spostato o rinominato**: il riferimento non vale più e la voce chiede di scegliere il file.
23. **Segni di plico nel PDF**: in sola lettura un PDF esportato da plico si vede con i segni stampati nella pagina; tornano modificabili dopo "Aggiungi alla libreria".
