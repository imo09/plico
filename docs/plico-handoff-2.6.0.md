# plico - handoff 2.6.0

Data: 24/12/2026. Gli handoff precedenti (`plico-handoff-2.0.0.md`, `plico-handoff-2.2.0.md`, `plico-handoff-2.3.0.md`, `plico-handoff-2.4.0.md`, `plico-handoff-2.5.0.md`) restano validi per tutto ciò che qui non cambia.

## 1. Stato

1. **Firma da PNG**: "Importa PNG" nella finestra Firma e in "Disegna la firma" legge uno o più PNG e li mette fra le firme salvate. Il fondo chiaro e opaco diventa trasparente, i bordi vuoti si tagliano, il lato lungo si riduce a 1200 pixel. Una firma importata si inserisce come immagine: si sposta, si ridimensiona, si ruota e si esporta come le altre.
2. **Gomma**: la tavolozza della gomma ha due modi. "Segno intero" (in partenza, come prima) toglie tutto il segno toccato; "Solo dove passi" toglie soltanto la parte sotto il cerchio e divide il tratto in pezzi. Tre grandezze del cerchio, che si vede mentre si cancella. Un solo Annulla rimette tutto il gesto. Vale anche per la gomma accesa con il tasto della penna.
3. **Fogli nuovi in fondo**: arrivati alla fine del documento, continuare a trascinare fa comparire l'anteprima del foglio che si aggiungerà; oltre 110 pixel, lasciando, si aggiunge un foglio con lo stesso formato e stile dell'ultimo. Insistendo se ne aggiungono altri, uno ogni 80 pixel, fino a 5. Un trascinamento breve non aggiunge nulla. Funziona in Scrittura e in Lettura, anche in coda ai PDF importati per prendere appunti: in quel caso il foglio ha il formato dell'ultima pagina e lo sfondo predefinito delle Impostazioni. L'avviso "Pagina aggiunta" ha Annulla.
4. **Editor dei fogli**: "Modifica linee e scritte" nello sfondo del foglio e "Modifica" nei modelli personali aprono una finestra con il foglio in grande. Linee di separazione, testata, riquadri e scritte si scelgono con un tocco, si trascinano (a passi di 1 mm), si spostano con le frecce e si eliminano con Canc o con il cestino. Per ogni elemento: posizione in millimetri, colore, spessore, tratto continuo, tratteggiato o a puntini, duplica. Le linee aggiunte si allungano dai capi. Si aggiungono linee orizzontali e verticali, riquadri e scritte. Le righe del foglio seguono i separatori spostati. Annulla dentro la finestra.
5. **Icone della barra**: evidenziatore e gomma ora sono diversi (pennarello con striscia gialla, gomma bicolore con briciole). Tutte le icone degli strumenti sono a colori, ferme, e si muovono una volta sola subito dopo la scelta. Con "riduci movimento" del sistema restano ferme.
6. **Dita**: quando il dito scrive, due dita scorrono la pagina (con inerzia) senza ingrandire e tre dita ingrandiscono. Quando il dito non scrive, un dito scorre e due ingrandiscono, come prima. Un avviso, una volta sola, spiega le tre dita. Il segno iniziato dal primo dito si annulla da solo quando arriva il secondo.
7. **Versione**: 2.6.0.
8. **Prove**: 25 dei moduli puri (4 nuove), quelle dell'app nel browser, della sincronizzazione e dei file grandi, più `prove/novita.cjs` con 11 prove delle novità. Tutte passano. I fogli disegnati con i modelli esistenti sono identici alla 2.5.0 (114 combinazioni di modello e formato confrontate).

## 2. File cambiati

| File | Cosa |
|---|---|
| `src/36-segni.js` | `ritaglia`: divide un tratto dove passa la gomma |
| `src/38-sfondi.js` | Elementi del foglio spostabili e modificabili, elementi liberi, tratteggi sullo schermo e nel PDF |
| `src/55-fogli.js` | `editorFoglio`, controlli condivisi fra sfondo e modelli personali |
| `src/60-documento.js` | Ricarica senza perdere modo e ingrandimento, aggancio del fondo |
| `src/65-scrittura.js` | Modi e grandezze della gomma, gesti a due e tre dita, icone della barra |
| `src/66-strumenti.js` | Importazione delle firme da PNG |
| `src/67-pagine.js` | Fogli aggiunti trascinando in fondo |
| `src/25-interfaccia.js`, `src/10-stile.css` | Icone a colori con animazione, stile dell'editor e dell'anteprima in fondo |
| `src/22-lingua.js`, `src/70-impostazioni.js` | Testi in inglese, Guida |
| `build.mjs` | Toglie dal pacchetto le righe di solo commento, per restare sotto 0,60 MB |
| `prove/unita.test.mjs`, `prove/novita.cjs` | Prove nuove |

## 3. Decisioni

9. **Segno intero in partenza**: la gomma si comporta come nelle versioni precedenti finché non si sceglie "Solo dove passi"; la scelta si salva.
10. **Tre dita solo quando il dito scrive**: con la penna attiva e il dito che scorre, due dita continuano a ingrandire.
11. **PDF importati in Lettura**: il trascinamento in fondo aggiunge fogli anche lì, per gli appunti.

## 4. Da provare sul Galaxy Tab

12. **Tre dita**: controllare che il tablet non le usi per una sua funzione (schermata, tastiera, accessibilità). In quel caso il gesto non arriva al browser.
13. **Trascinamento in fondo** col dito e con la penna: se 110 pixel sono pochi o troppi si cambia `SOGLIA` in `src/67-pagine.js`.
14. **Gomma "Solo dove passi"** con la S Pen su scrittura fitta, nelle tre grandezze.
15. **Firma da PNG** fotografata o scansionata: il fondo deve essere chiaro e uniforme.

## 5. Limiti noti

16. **Gomma parziale**: testi, immagini e firme importate non si tagliano; con "Solo dove passi" restano interi. Le evidenziazioni agganciate al testo si accorciano in orizzontale.
17. **Fogli aggiunti**: aggiungere pagine ricarica il documento e azzera la cronologia di Annulla dei segni, come per le altre operazioni sulle pagine.
18. **Editor**: i riquadri dei giorni dell'agenda settimanale non si spostano uno per uno.
19. **Due dita su una selezione**: ruotano e ridimensionano l'oggetto selezionato, non scorrono la pagina.
