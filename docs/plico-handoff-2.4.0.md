# plico - handoff 2.4.0

Data: 09/12/2026. Gli handoff precedenti (`plico-handoff-2.0.0.md`, `plico-handoff-2.2.0.md`, `plico-handoff-2.3.0.md`) restano validi per tutto ciò che qui non cambia.

## 1. Stato

1. **Barra degli strumenti trascinabile**: tenuta premuta per circa mezzo secondo (anche sopra un pulsante) si stacca e segue dito, penna o mouse. Mentre la porti prende già la forma del lato più vicino, che si illumina; lasciata si aggancia lì con un breve scivolamento. In alto e in basso è orizzontale, a destra e a sinistra verticale. Il lato si salva: uno per tablet e PC (`latoBarra`, predefinito a destra), uno per il telefono (`latoBarraTel`, predefinito in basso). Nelle Impostazioni, Scrittura: Destra, Sinistra, In alto, In basso. Un tocco breve sui pulsanti funziona come prima; Esc durante il trascinamento annulla.
2. **Lingua**: Impostazioni, Aspetto, Lingua: Del dispositivo (predefinita), Italiano, English. Cambiandola l'app si ricarica nella lingua scelta. In inglese cambiano anche numeri e date (formato en-GB), i nomi dei documenti nuovi ("Notes, 9 Dec") e i testi stampati sui modelli dei fogli (Date, Topic, Monday...).
3. **Nuovo documento**: oltre ad A4, A5, Lettera e Quadrato ci sono A3, l'orientamento verticale o orizzontale per ogni formato e le misure personalizzate in millimetri (da 50 a 1000 mm per lato). Vale anche per il formato predefinito nelle Impostazioni, Fogli e modelli.
4. **Barra delle pagine**: si apre toccando il numero di pagina in alto (in schermo intero il numero accanto al pulsante per uscire, o dal menu: Scorri le pagine). Mostra tutte le pagine in fila, con un punto ottone su quelle che hanno segni; trascinando il dito si passa subito alla pagina sotto il dito, con l'anteprima della pagina e il suo numero. Si chiude al primo tocco fuori dalla barra (sulla pagina o su un altro pulsante), con Esc, con Indietro o con la X. "Vai alla pagina" resta nella barra e nel menu. Sopra le 160 pagine la fila diventa una scala continua.
5. **Tavolozza**: sparisce appena si sceglie un colore, un colore personale, uno spessore (anche con il cursore, al rilascio), una forma o la dimensione del testo. Gli interruttori (Raddrizza, Agganciato al testo, Linea dritta) la lasciano aperta, perché sono regolazioni e non scelte del tratto.
6. **Schermo intero, lampi**: tre cause corrette. (a) Entrando e uscendo, e quando compaiono le barre di sistema, cambia solo l'altezza del visore: prima pdf.js ridisegnava tutte le pagine e le tele dei segni; ora la misura si riadatta solo se cambia la larghezza. (b) Con più di 3 pagine in vista (schermo intero, pagine rimpicciolite) le tele dei segni della quarta pagina si liberavano e si ricreavano a ogni scorrimento: ora fino a 6 pagine, con 4 milioni di pixel per tela su tablet e telefono (8 su PC). (c) Nel passaggio allo schermo intero il fondo nero del browser non compare più; il visore è isolato (`contain: strict`) e non trascina lo scorrimento della pagina.
7. **Versione**: 2.4.0.
8. **Prove**: 18 dei moduli puri, 36 dell'app nel browser (comprese le schermate) (nuove: barra trascinata in alto e a sinistra e salvata, barra delle pagine, tavolozza che sparisce, A3 orizzontale e misure personalizzate, interfaccia in inglese). Tutte passano.

## 2. File nuovi o cambiati

| File | Cosa |
|---|---|
| `src/22-lingua.js` | Nuovo: dizionario italiano-inglese, modelli per i testi con parti variabili, traduzione dei nodi che entrano nella pagina, `t()` |
| `src/20-base.js` | `LINGUA`, `INGLESE`, numeri, date e ordinamento nella lingua scelta |
| `src/25-interfaccia.js` | I segmenti non confrontano più il testo visibile |
| `src/38-sfondi.js` | A3, orientamento, misure personalizzate (`mm:LxA`), testi dei modelli tradotti |
| `src/55-fogli.js` | Scelta del formato in tre parti: taglia, orientamento, misure |
| `src/60-documento.js` | Barra delle pagine, numero di pagina in schermo intero, misura che segue solo la larghezza |
| `src/65-scrittura.js` | Barra sui quattro lati e trascinabile, tavolozza che sparisce, tele fino a 6 pagine |
| `src/70-impostazioni.js` | Lingua, barra sui quattro lati, guida e domanda sulla lingua |
| `src/50-libreria.js`, `src/80-sync.js` | Nomi dei documenti nuovi nella lingua scelta; nomi degli utenti esclusi dalla traduzione |
| `src/10-stile.css` | Barra orizzontale e verticale, zona di aggancio, barra delle pagine, schermo intero |

## 3. Decisioni [proposte]

9. **Traduzione sui nodi della pagina** invece di avvolgere ogni testo del codice: il codice resta in italiano e leggibile, e un testo nuovo dimenticato nel dizionario resta in italiano invece di rompere qualcosa. I nomi scelti dall'utente (documenti, cartelle, titolo del documento aperto) sono esclusi con `translate="no"`. Le pagine del PDF non si toccano mai.
10. **La lingua si legge all'avvio** (da `localStorage`, come il tema): cambiarla ricarica l'app. Così niente testi misti.
11. **Due lati salvati per la barra**, uno per schermi larghi e uno per il telefono: la barra verticale a destra va bene sul tablet ma sul telefono copre troppo, e viceversa.
12. **Barra delle pagine sul numero di pagina** invece di un pulsante nuovo: il numero era già il posto naturale per "dove sono"; "Vai alla pagina" resta dentro la barra per chi vuole scrivere il numero.

## 4. Da provare sul Galaxy Tab

13. **Schermo intero**: scorrere a lungo, rimpicciolire fino a vedere 4-6 pagine, scrivere e scorrere; far comparire le barre di sistema con un tocco sul bordo. Le cause trovate sono corrette, ma i lampi non si possono riprodurre nel browser di prova.
14. **Barra trascinata con la S Pen e con il dito**, sui quattro lati, in verticale e in orizzontale del tablet.
15. **Barra delle pagine** su un PDF lungo (centinaia di pagine): fluidità del trascinamento e anteprime.

## 5. Limiti noti

16. **Testi nuovi in italiano** aggiunti in futuro restano in italiano finché non entrano nel dizionario di `src/22-lingua.js`. La prova "lingua inglese" controlla le Impostazioni e segnala i testi rimasti.
17. **Il manifest** (nome e descrizione dell'app installata) resta in italiano.
