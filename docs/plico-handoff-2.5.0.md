# plico - handoff 2.5.0

Data: 09/12/2026. Gli handoff precedenti (`plico-handoff-2.0.0.md`, `plico-handoff-2.2.0.md`, `plico-handoff-2.3.0.md`, `plico-handoff-2.4.0.md`) restano validi per tutto ciò che qui non cambia.

## 1. Stato

1. **Rotazione degli oggetti selezionati**: con Seleziona, tratti a mano, forme, firme, immagini e testi si ruotano. Due modi: la maniglia tonda sopra il riquadro (dito, penna o mouse, come gli angoli per ridimensionare) oppure due dita sulla selezione, che ruotano, ridimensionano e spostano insieme. L'angolo si aggancia ai multipli di 45 gradi quando ci passa vicino (3,5 gradi). Le evidenziazioni agganciate al testo non ruotano: se sono nella selezione la maniglia non compare.
2. **Forme a mano regolari**: con penna o evidenziatore, chiudi a mano un cerchio, un'ellisse, un rettangolo o un quadrato e tieni ferma la punta (0,60 secondi): il tratto diventa la forma regolare con lo stesso riquadro, una breve vibrazione lo conferma. Finché non alzi la penna la forma resta ferma. Interruttore "Forme regolari tenendo premuto" nella tavolozza di penna ed evidenziatore e nelle Impostazioni, Scrittura (acceso in partenza). Con la penna, un tratto aperto tenuto fermo diventa ancora una retta ("Raddrizza tenendo premuto").
3. **Più firme**: la finestra Firma mostra tutte le firme salvate; un tocco inserisce, l'icona di download esporta in PNG trasparente (`firma-N.png`, in inglese `signature-N.png`), il cestino la elimina. "Disegnane una nuova" la aggiunge alle altre. La firma unica della 2.4 diventa la prima della lista. Nelle Impostazioni, Scrittura: "Firme salvate" con il numero e "Cancella tutte".
4. **Modelli dei fogli in inglese**: le scritte stampate sui fogli sono sempre in inglese, in qualsiasi lingua dell'app (Topic, To do, Meeting, Date, Keywords, Summary, Week of, Participants, Monday ... Sunday, Notes). Le traduzioni italiane di queste scritte sono uscite dal dizionario. I modelli personali con i titoli italiani di partenza (Argomento, Da fare, Riunione) li stampano in inglese; i titoli scritti dall'utente restano come sono. I fogli già creati non cambiano.
5. **Casella di testo a riquadro**: con Testo, un tocco scrive su una riga come prima; trascinando si disegna un riquadro (tratteggio ottone mentre lo tracci) e il testo va a capo dentro i lati sinistro e destro, con il bordo superiore fermo, crescendo verso il basso. Le parole più larghe del riquadro si spezzano. La larghezza si salva nel segno (`largh`), segue il ridimensionamento e si ritrova riaprendo il testo. Nel PDF esportato le righe vanno a capo nello stesso punto.
6. **Cartelle nella libreria**: una freccia accanto alle cartelle con sottocartelle le chiude e le riapre, nel pannello e nella vista Cartelle; lo stato si salva (`cartelleChiuse`). Le cartelle del pannello si trascinano una dentro l'altra: col mouse direttamente, col dito o la penna con una pressione lunga e poi trascinando (pressione lunga senza muoversi apre il menu della cartella, come prima). Anche le righe della vista Cartelle si trascinano col mouse.
7. **Trascinamento dei documenti nelle cartelle**: trascinando un documento col mouse compariva "Lascia qui i documenti" su tutta la pagina, perché il browser aggiunge un file (la miniatura) a ciò che si trascina. Ora il velo compare solo per i file che arrivano da fuori.
8. **Tasto della S Pen sul Galaxy Tab S6**: tre strade nuove, oltre ai bit dei tasti già letti. (a) Se il tasto arriva come "Indietro" (azioni a distanza della S Pen), in Scrittura e con la penna vicina allo schermo da meno di 1,50 secondi accende la gomma; la pressione seguente la spegne. Il pulsante gomma ottone compare nella barra finché è accesa. (b) Anche il secondo tasto della penna (bit 4) conta come tasto laterale. (c) Il menu contestuale della penna con il tasto destro trasforma il tratto in gomma. In "Prova la penna" la nuova riga "Altri segnali" mostra menu contestuali, tasti e Indietro che arrivano dal tablet.
9. **Versione**: 2.5.0.
10. **Prove**: 21 dei moduli puri (nuove: riconoscimento delle forme, rotazione, scritte inglesi dei modelli), 42 dell'app nel browser (nuove: forme a mano accese e spente, testo a riquadro, rotazione con maniglia e due dita, firme multiple con PNG ed esportazione del PDF con testo e firma ruotati, tasto della penna come Indietro, cartelle chiuse e trascinate, niente velo). Tutte passano.

## 2. File cambiati

| File | Cosa |
|---|---|
| `src/36-segni.js` | `trasforma` con rotazione (`r`), campo `rot` per immagini e testi, `angoliDi`, `tocca` e `rettDi` con la rotazione, `riconosci` per le forme a mano, pressione in `forma` |
| `src/40-pdf.js` | `righeTesto` e `misuraTesto` con la larghezza del riquadro; immagini e testi ruotati sullo schermo e nel PDF (timbro con bitmap già ruotata) |
| `src/65-scrittura.js` | Forme a mano tenendo premuto, interruttore nella tavolozza, tasto della penna (Indietro, bit 4, menu contestuale), due dita sulla selezione |
| `src/66-strumenti.js` | Testo a riquadro, maniglia di rotazione, due dita, firme multiple con anteprima, PNG ed eliminazione |
| `src/60-documento.js` | Indietro dalla penna in Scrittura diventa l'evento `penna:indietro` |
| `src/72-penna.js` | Riga "Altri segnali" nella prova della penna |
| `src/38-sfondi.js`, `src/22-lingua.js` | Scritte dei modelli in inglese, testi nuovi nel dizionario |
| `src/50-libreria.js`, `src/90-avvio.js` | Cartelle chiuse, cartelle trascinabili, velo solo per i file esterni |
| `src/70-impostazioni.js`, `src/25-interfaccia.js`, `src/10-stile.css` | Impostazioni e Guida, icone `ruota` e `scarica`, stile di maniglia, firme e frecce |

## 3. Decisioni [proposte]

11. **Testi e immagini ruotati come timbri nel PDF**: le note di pdf.js non ruotano di angoli qualsiasi. Un testo ruotato si esporta come immagine (4 pixel per punto): si vede uguale in ogni lettore ma non si seleziona né si cerca. Diritto resta un FreeText vero. Dentro plico resta un testo modificabile.
12. **Forme riconosciute solo diritte**: il riquadro della forma è quello del tratto, con i lati paralleli alla pagina; un rettangolo disegnato storto resta a mano (poi si ruota con Seleziona).
13. **Indietro come interruttore**: Indietro non dice quando il tasto si rilascia, quindi in quel caso il tasto accende e spegne la gomma anche con l'impostazione "Gomma" (tieni premuto). Con "Niente" Indietro dalla penna resta ignorato.
14. **Firme nelle impostazioni del dispositivo** (`L.imp.firme`), come la firma unica di prima.

## 4. Da provare sul Galaxy Tab

15. **Tasto della S Pen**: in Scrittura premere il tasto con la penna vicina allo schermo e controllare che compaia il pulsante gomma ottone; se non succede nulla, aprire Impostazioni, Scrittura, Prova la penna e annotare cosa compare in "Tasti premuti", "Tasto laterale" e "Altri segnali" premendo il tasto (a) toccando lo schermo, (b) con la penna sospesa, (c) con la penna lontana.
16. **Rotazione con due dita** su una firma e su un'immagine, con la penna appoggiata vicino (il palmo non deve contare).
17. **Forme a mano** con la S Pen: cerchi piccoli e grandi, quadrati, ellissi molto schiacciate.

## 5. Limiti noti

18. **Testo ruotato nel PDF**: vedi punto 11.
19. **Air command** di Samsung: se premendo il tasto con la penna sospesa si apre il menu di sistema, il browser non riceve nulla; va spento nelle impostazioni della S Pen del tablet.
