// Lingua (2.4): l'app è scritta in italiano; in inglese i testi si traducono mentre entrano nella pagina.
// Un osservatore guarda i nodi di testo e gli attributi aria-label, title e placeholder: se il testo è nel dizionario, o
// corrisponde a uno dei modelli con parti variabili, lo sostituisce. Le pagine del PDF e i testi scritti a mano non si toccano.
// t(testo) serve dove il testo non passa dalla pagina (tele, PDF creati, nomi dei file).
import { INGLESE } from './20-base.js';

const DIZ = {
  // 2.7: sola lettura
  'Un PDF si può aprire senza importarlo: dal + scegli "Apri senza importare", oppure quando arriva da Condividi o da Apri con scegli "Solo leggere". plico non ne tiene una copia: nell\'elenco Sola lettura resta il collegamento, con la pagina a cui eri arrivato. Se il browser non lascia riaprire il file da solo, ti chiede di sceglierlo di nuovo. Per scriverci sopra tocca "Aggiungi alla libreria". Nelle Impostazioni, sotto Archivio, decidi se plico deve chiedere ogni volta, aprire sempre in sola lettura o importare sempre.': 'You can open a PDF without importing it: from + choose "Open without importing", or when it arrives from Share or Open with choose "Just read". plico keeps no copy: the Read only list keeps the link, with the page you had reached. If the browser won\'t reopen the file by itself, it asks you to choose it again. To write on it tap "Add to library". In Settings, under Storage, decide whether plico should ask every time, always open read-only or always import.',
  'Sola lettura': 'Read only', 'Sola lettura - non in libreria': 'Read only - not in the library', 'Aggiungi alla libreria': 'Add to library',
  'Apri senza importare': 'Open without importing', 'Come vuoi aprire questo PDF?': 'How do you want to open this PDF?', 'Solo leggere': 'Just read',
  'Non viene salvato in plico': 'It is not saved in plico', 'Importa in libreria': 'Import into the library', 'Per scriverci sopra e ritrovarlo': 'To write on it and find it again',
  'Togli dall\'elenco': 'Remove from the list', 'Questi PDF non sono salvati in plico: resta solo il collegamento al file.': 'These PDFs are not saved in plico: only the link to the file is kept.',
  'Nessun PDF in sola lettura': 'No read-only PDFs', 'Apri un PDF senza importarlo: plico ricorda solo dove si trova.': 'Open a PDF without importing it: plico only remembers where it is.',
  'Apri un PDF': 'Open a PDF', 'In sola lettura si aprono solo i PDF.': 'Only PDFs can be opened read-only.', 'Questo PDF non è salvato in plico': 'This PDF is not saved in plico',
  'PDF che arrivano da fuori': 'PDFs coming from outside', 'Da Condividi, da Apri con o trascinati dentro': 'From Share, from Open with, or dragged in', 'Chiedi': 'Ask', 'Solo lettura': 'Read only',
  // 2.6: gomma, gesti, firme da PNG, fogli in fondo, editor del foglio
  'Segno intero': 'Whole mark', 'Solo dove passi': 'Only where you pass', 'Come cancella la gomma': 'How the eraser works', 'Grandezza della gomma': 'Eraser size',
  'Gomma piccola': 'Small eraser', 'Gomma media': 'Medium eraser', 'Gomma grande': 'Large eraser',
  'Toglie solo la parte di tratto su cui passi. Testi e immagini si cancellano con Segno intero.': 'Removes only the part of the stroke you pass over. Text and images are erased with Whole mark.',
  'Toglie per intero ogni segno che tocca.': 'Removes every mark it touches, whole.',
  'Quando il dito scrive, due dita scorrono e tre ingrandiscono': 'When your finger writes, two fingers scroll and three zoom', 'Importa PNG': 'Import PNG',
  'Firma aggiunta alle salvate': 'Signature added to the saved ones', 'In questo PNG non si trova una firma.': 'No signature found in this PNG.',
  'Continua a trascinare per aggiungere un foglio': 'Keep dragging to add a sheet', 'Rilascia per aggiungere un foglio': 'Release to add a sheet',
  'Linee e scritte del foglio': 'Sheet lines and labels', 'Modifica linee e scritte': 'Edit lines and labels',
  'Tocca una linea per sceglierla, trascinala per spostarla.': 'Tap a line to select it, drag it to move it.', 'Linea della testata': 'Header line', 'Margine': 'Margin',
  'Riga del riassunto': 'Summary line', 'Colonna delle ore': 'Hours column', 'Separatore di colonna': 'Column separator', 'Linea orizzontale': 'Horizontal line',
  'Linea verticale': 'Vertical line', 'Riquadro': 'Box', 'Scritta': 'Label', 'Annulla l\'ultima modifica': 'Undo the last change',
  'Torna al foglio': 'Back to the sheet', 'Distanza dall\'alto': 'Distance from the top', 'Distanza da sinistra': 'Distance from the left', 'Tratto': 'Stroke',
  'Continua': 'Solid', 'Tratteggiata': 'Dashed',
  // comuni
  'Finestra': 'Window', 'Elimina': 'Delete', 'Annulla': 'Cancel', 'Fatto': 'Done', 'Apri': 'Open', 'Chiudi': 'Close', 'Salva': 'Save',
  'Crea': 'Create', 'Aggiungi': 'Add', 'Applica': 'Apply', 'Avanti': 'Next', 'Cambia': 'Change', 'Modifica': 'Edit', 'Scegli': 'Choose',
  'Riprova': 'Try again', 'Rinomina': 'Rename', 'Duplica': 'Duplicate', 'Sposta': 'Move', 'Copia': 'Copy', 'Copiato': 'Copied',
  'Condividi': 'Share', 'Dettagli': 'Details', 'Ripristina': 'Restore', 'Elimina per sempre': 'Delete forever', 'Sì': 'Yes', 'No': 'No',
  'Vai': 'Go', 'Cerca': 'Search', 'Inserisci': 'Insert', 'Cancella': 'Clear', 'Unisci': 'Merge', 'Sostituisci': 'Replace',
  'Importa': 'Import', 'Esporta': 'Export', 'Svuota': 'Empty', 'Attiva': 'Turn on', 'Collega': 'Connect', 'Scollega': 'Disconnect',
  'Aggiorna': 'Update', 'Ho capito': 'Got it', 'Scrivi qualcosa.': 'Type something.', 'Annullato': 'Undone', 'Altro': 'More',
  'Informazioni': 'Information', 'Che cosa vuol dire': 'What it means', 'Nessuno': 'None', 'Niente': 'Nothing', 'Tutte': 'All',
  'Documento': 'Document', 'Documenti': 'Documents', 'Cartella': 'Folder', 'Cartelle': 'Folders', 'Pagine': 'Pages', 'Pagina': 'Page',
  'Nome': 'Name', 'Colore': 'Color', 'Icona': 'Icon', 'Titolo': 'Title', 'Tipo': 'Type', 'Stato': 'Status', 'Versione': 'Version',
  'Errore': 'Error', 'Peso': 'Size', 'Creato': 'Created', 'Modificato': 'Modified', 'Segni': 'Marks', 'Protetto da password': 'Password protected',
  '1 documento': '1 document', '1 pagina': '1 page', '1 selezionato': '1 selected', 'Selezione': 'Selection', 'Seleziona': 'Select',
  'Archivio bloccato da un\'altra scheda di plico': 'Storage locked by another plico tab',
  // libreria
  'Libreria': 'Library', 'Impostazioni': 'Settings', 'Sezioni': 'Sections', 'Preferiti': 'Favorites', 'Preferito': 'Favorite', 'Cestino': 'Trash',
  'Recenti': 'Recent', 'Per nome': 'By name', 'Ordina': 'Sort', 'Risultati': 'Results', 'Riprendi': 'Resume', 'Tutti i documenti': 'All documents',
  'Cerca un documento': 'Search for a document', 'Mostra come elenco': 'Show as list', 'Mostra come griglia': 'Show as grid',
  'L\'ultima copia di sicurezza ha più di 30 giorni.': 'Your last backup is more than 30 days old.', 'Nessuna copia di sicurezza finora.': 'No backup so far.',
  'Qui arriveranno i tuoi PDF': 'Your PDFs will show up here', 'Importa un documento': 'Import a document', 'Crea un documento vuoto': 'Create a blank document',
  'Apri il documento di prova': 'Open the sample document', 'Tocca la stella nel menu di un documento.': 'Tap the star in a document\'s menu.',
  'Sottocartelle': 'Subfolders', 'Questa cartella è vuota.': 'This folder is empty.', 'Sposta qui un documento o importane uno.': 'Move a document here or import one.',
  'I documenti restano qui 30 giorni, poi vengono eliminati.': 'Documents stay here for 30 days, then they are deleted.', 'Il cestino è vuoto.': 'The trash is empty.',
  'Nuovo documento vuoto': 'New blank document', 'Nuova cartella': 'New folder', 'Nuova cartella qui': 'New folder here', 'Nuovo': 'New',
  'Scegli nome, colore e icona': 'Choose name, color and icon', 'Modifica la cartella': 'Edit folder', 'Nome, colore e icona': 'Name, color and icon',
  'Nome della cartella': 'Folder name', 'Spostato nel cestino': 'Moved to trash', 'Sposta nel cestino': 'Move to trash', 'Sposta in una cartella': 'Move to a folder',
  'Tolto dalla cartella': 'Removed from folder', 'Aggiunto ai preferiti': 'Added to favorites', 'Tolto dai preferiti': 'Removed from favorites',
  'Tolti dai preferiti': 'Removed from favorites', 'Aggiunti ai preferiti': 'Added to favorites', 'Togli dai preferiti': 'Remove from favorites',
  'Aggiungi ai preferiti': 'Add to favorites', 'Salva una copia': 'Save a copy', 'Spostato': 'Moved', 'Escape': 'Escape',
  'Uno dei documenti non è ancora su questo dispositivo.': 'One of the documents is not on this device yet.',
  'Una cartella non può andare dentro se stessa.': 'A folder can\'t go inside itself.', 'plico non riesce a preparare tutti i PDF.': 'plico can\'t prepare all the PDFs.',
  'Chiudi la selezione (Esc)': 'Close selection (Esc)', 'Questo PDF è protetto': 'This PDF is protected', 'Password': 'Password',
  'plico non riesce a preparare il PDF con i segni': 'plico can\'t prepare the PDF with your marks',
  'Può succedere con un PDF molto grande su un dispositivo con poca memoria. I segni restano salvati.': 'It can happen with a very large PDF on a device with little memory. Your marks stay saved.',
  'Salva l\'originale': 'Save the original', 'Preparo il PDF': 'Preparing the PDF', 'Il documento di prova non è disponibile in questo momento.': 'The sample document is not available right now.',
  'Servono almeno due documenti': 'At least two documents are needed', 'Per unire servono almeno due documenti.': 'You need at least two documents to merge.',
  'Nome del documento unito': 'Name of the merged document', 'Nome del documento': 'Document name', 'Documenti uniti': 'Merged documents',
  'Pagine da tenere, per esempio 1-3, 5': 'Pages to keep, for example 1-3, 5', 'Sposta su': 'Move up', 'Sposta giù': 'Move down', 'Togli dall\'elenco': 'Remove from list',
  'Un solo documento': 'One document', 'Documenti separati': 'Separate documents',
  'Ordina i documenti come devono comparire. Nel campo Pagine puoi tenerne solo alcune, per esempio 1-3, 5. Dopo, da Pagine, sposti o elimini le singole pagine.': 'Put the documents in the order they should appear. In the Pages field you can keep only some pages, for example 1-3, 5. Later, from Pages, you can move or delete single pages.',
  'Ogni file diventa un documento. Scegli "Un solo documento" per unirli in quest\'ordine.': 'Each file becomes a document. Choose "One document" to merge them in this order.',
  'plico non riesce a unire questi documenti.': 'plico can\'t merge these documents.',
  'plico non apre file Word, Excel e PowerPoint: esportali in PDF dall\'app che li ha creati, poi condividili con plico.': 'plico doesn\'t open Word, Excel or PowerPoint files: export them to PDF from the app that created them, then share them with plico.',
  'I fumetti CBR e CB7 sono archivi che plico non sa aprire: convertili in CBZ, poi importali.': 'CBR and CB7 comics are archives plico can\'t open: convert them to CBZ, then import them.',
  'Questo file non si apre: plico legge PDF, EPUB, FB2, fumetti CBZ, immagini, testo, Markdown e HTML. Non è stato importato.': 'This file won\'t open: plico reads PDF, EPUB, FB2, CBZ comics, images, text, Markdown and HTML. It was not imported.',
  'Questo PDF pesa più di 200 MB: plico non riesce a gestirlo bene su tutti i dispositivi. Non è stato importato.': 'This PDF is larger than 200 MB: plico can\'t handle it well on every device. It was not imported.',
  'Fumetto': 'Comic', 'Immagine': 'Image', 'Testo': 'Text', 'File': 'File', 'Files': 'Files', 'Importa file': 'Import files',
  'Lascia qui i documenti': 'Drop documents here', 'Nuova versione pronta': 'New version ready',
  'I file condivisi non sono arrivati. Riprova da Condividi.': 'The shared files didn\'t arrive. Try again from Share.',
  'plico non riesce ad aprire il suo archivio su questo dispositivo. Può succedere in una finestra anonima o se lo spazio è finito.': 'plico can\'t open its storage on this device. It can happen in a private window or when space has run out.',
  'Azioni': 'Actions', 'Altre azioni': 'More actions', 'Menu': 'Menu', 'Nuovo documento': 'New document', 'Importa documenti': 'Import documents',
  // fogli, sfondi, modelli
  'Letter': 'Letter', 'Lettera': 'Letter', 'Quadrato': 'Square', 'Vuoto': 'Blank', 'Puntini': 'Dots', 'Righe': 'Lines', 'Quadretti': 'Grid',
  'Isometrico': 'Isometric', 'Pentagramma': 'Staff', 'Grigio': 'Gray', 'Azzurro': 'Light blue', 'Rosa': 'Pink', 'Verde': 'Green', 'Sabbia': 'Sand',
  'Ardesia': 'Slate', 'Bianca': 'White', 'Avorio': 'Ivory', 'Perla': 'Pearl', 'Lavagna': 'Blackboard', 'Lista attività': 'To-do list',
  'Riunione': 'Meeting', 'Appunti Cornell': 'Cornell notes', 'Due colonne': 'Two columns', 'Planner giornaliero': 'Daily planner',
  'Planner settimanale': 'Weekly planner', 'Note': 'Notes',
  'A4 verticale': 'A4 portrait', 'A4 orizzontale': 'A4 landscape', 'Verticale': 'Portrait', 'Orizzontale': 'Landscape', 'Personalizzato': 'Custom',
  'Orientamento': 'Orientation', 'Larghezza': 'Width', 'Altezza': 'Height', 'Larghezza in millimetri': 'Width in millimeters', 'Altezza in millimetri': 'Height in millimeters',
  'Misure da 50 a 1000 mm': 'Sizes from 50 to 1000 mm',
  'Sfondo del foglio': 'Page background', 'Modelli': 'Templates', 'Motivo': 'Pattern', 'Distanza fra le righe': 'Line spacing', 'Passo': 'Spacing',
  'Spessore': 'Thickness', 'Colore delle linee': 'Line color', 'Carta': 'Paper', 'Colonne': 'Columns', 'Testata con titolo': 'Header with title',
  'Titolo della testata': 'Header title', 'Campo data': 'Date field', 'Margine a sinistra': 'Left margin', 'Caselle da spuntare': 'Checkboxes',
  'Colonna Cornell': 'Cornell column', 'Personalizza': 'Customize', 'Formato': 'Size', 'Quante pagine': 'How many pages', 'Applica a': 'Apply to',
  'Questa pagina': 'This page', 'Tutto il documento': 'Whole document', 'Salva come modello': 'Save as template', 'Rinomina il modello': 'Rename template',
  'Nome del modello': 'Template name', 'Lo ritrovi fra i modelli, per i fogli nuovi e per le pagine che aggiungi.': 'You\'ll find it among the templates, for new sheets and for the pages you add.',
  'Modifica il modello': 'Edit template', 'Nuovo modello': 'New template', 'Altro colore': 'Other color', 'Modello personale': 'Personal template',
  'Scegli lo sfondo dei fogli. Lo cambi quando vuoi, pagina per pagina.': 'Choose the background of the sheets. You can change it whenever you like, page by page.',
  // documento
  'Salvataggio in corso': 'Saving', 'Salvato': 'Saved', 'Vai alla pagina': 'Go to page', 'Cerca nel testo': 'Search in text', 'Chiudi la ricerca': 'Close search',
  'Risultato precedente': 'Previous result', 'Risultato successivo': 'Next result', 'Nessun risultato': 'No results',
  'Aggiungi pagine o documenti': 'Add pages or documents', 'Schermo intero': 'Full screen', 'Esci dallo schermo intero': 'Exit full screen',
  'Questo documento non c\'è più.': 'This document is gone.', 'Il PDF di questo documento non è ancora su questo dispositivo. Arriverà con la sincronizzazione.': 'This document\'s PDF is not on this device yet. It will arrive with sync.',
  'Scrivi': 'Write', 'Leggi': 'Read', 'Apro il documento': 'Opening the document', 'Torna alla libreria': 'Back to library', 'Torna indietro': 'Go back',
  'Cerca nel testo (Ctrl+F)': 'Search in text (Ctrl+F)', 'Schermo intero (F)': 'Full screen (F)', 'Condividi il PDF con i segni': 'Share the PDF with marks',
  'Esci dallo schermo intero (Esc)': 'Exit full screen (Esc)', 'Password non corretta. Riprova.': 'Wrong password. Try again.',
  'plico non salva la password: la chiede a ogni apertura.': 'plico doesn\'t save the password: it asks for it every time.', 'Questo file non è un PDF leggibile.': 'This file is not a readable PDF.',
  'Scorri le pagine': 'Scroll through pages', 'Barra delle pagine': 'Page bar', 'Trascina per scorrere le pagine': 'Drag to scroll through pages',
  'Chiudi la barra delle pagine': 'Close page bar',
  // scrittura
  'Inchiostro': 'Ink', 'Blu': 'Blue', 'Ruggine': 'Rust', 'Verderame': 'Verdigris', 'Acciaio': 'Steel', 'Ottone': 'Brass', 'Giallo': 'Yellow',
  'Linea': 'Line', 'Freccia': 'Arrow', 'Rettangolo': 'Rectangle', 'Ellisse': 'Ellipse', 'Penna': 'Pen', 'Evidenziatore': 'Highlighter', 'Gomma': 'Eraser',
  'Forme': 'Shapes', 'Forma': 'Shape', 'Dimensione': 'Size', 'Firma': 'Signature',
  'penna': 'pen', 'evidenziatore': 'highlighter', 'gomma': 'eraser', 'forme': 'shapes', 'testo': 'text', 'seleziona': 'select',
  'Il tratto segue la pressione della penna.': 'The stroke follows the pen pressure.',
  'Il colore resta sotto il testo. Se parti da una parola, segue il testo.': 'The color stays under the text. If you start on a word, it follows the text.',
  'Cancella ciò che tocca.': 'Erases what it touches.',
  'Trascina per tracciare la forma.': 'Drag to draw the shape.',
  'Tocca la pagina e scrivi. Tocca un testo per correggerlo; trascina la maniglia per spostarlo.': 'Tap the page and type. Tap a text to edit it; drag the handle to move it.',
  'Tocca un segno o trascina un riquadro intorno ai segni. Poi spostali, ridimensionali dagli angoli, cambia colore, copiali o eliminali.': 'Tap a mark or drag a box around marks. Then move them, resize them from the corners, change color, copy or delete them.',
  'Gomma: tocca i segni da cancellare': 'Eraser: tap the marks to erase', 'Questa pagina non ha segni.': 'This page has no marks.', 'Segni della pagina cancellati': 'Page marks cleared',
  'plico non riesce a salvare su questo dispositivo. I segni restano finché tieni aperta questa pagina.': 'plico can\'t save on this device. Your marks stay as long as you keep this page open.',
  'Non è stato possibile preparare la copia.': 'The copy couldn\'t be prepared.', 'Scrivi con il dito': 'Write with your finger',
  'Ora il dito scrive, due dita scorrono, tre ingrandiscono': 'Now your finger writes, two fingers scroll, three zoom', 'Ora il dito scorre': 'Now your finger scrolls',
  'Gomma del tasto della penna attiva: tocca per spegnerla': 'Pen button eraser on: tap to turn it off', 'Gomma del tasto della penna': 'Pen button eraser',
  'Altri strumenti': 'More tools', 'Inserisci un\'immagine o la firma': 'Insert an image or your signature', 'Tavolozza': 'Palette',
  'Dimensione e altri colori': 'Size and more colors', 'Spessore e altri colori': 'Thickness and more colors', 'Chiudi la tavolozza': 'Close palette',
  'Raddrizza tenendo premuto': 'Straighten by holding', 'Agganciato al testo': 'Snap to text', 'Linea dritta automatica': 'Automatic straight line',
  'Spessore preciso': 'Precise thickness', 'Cancella i segni di questa pagina': 'Clear the marks on this page',
  'Il tasto della penna non fa nulla: lo cambi nelle Impostazioni.': 'The pen button does nothing: you can change it in Settings.',
  'Premi una volta il tasto della penna, vicino allo schermo, per passare alla gomma e tornare indietro.': 'Press the pen button once, near the screen, to switch to the eraser and back.',
  'Con la penna basta tenere premuto il tasto laterale.': 'With the pen just hold the side button.', 'Strumenti di scrittura': 'Writing tools',
  'Annulla (Ctrl+Z)': 'Undo (Ctrl+Z)', 'Ripeti (Ctrl+Maiusc+Z)': 'Redo (Ctrl+Shift+Z)', 'Leggi (Esc)': 'Read (Esc)',
  'Tieni premuta la barra per spostarla': 'Hold the bar to move it', 'Sposta la barra': 'Move the bar',
  'Sposta il testo': 'Move text', 'Trascina per spostare': 'Drag to move', 'Alcuni caratteri non si vedranno negli altri lettori PDF.': 'Some characters won\'t show in other PDF readers.',
  '1 segno selezionato': '1 mark selected', 'Delete': 'Delete', 'Backspace': 'Backspace',
  'Immagine inserita: trascinala o ridimensionala dagli angoli': 'Image inserted: drag it or resize it from the corners',
  'Questa immagine non si apre. Prova con un file PNG o JPEG.': 'This image won\'t open. Try a PNG or JPEG file.', 'Riquadro per la firma': 'Signature box',
  'Firma inserita: trascinala dove serve': 'Signature inserted: drag it where you need it', 'Disegna la firma': 'Draw your signature',
  'Con la penna o con il dito. Resta salvata su questo dispositivo.': 'With the pen or your finger. It stays saved on this device.',
  'La firma è vuota.': 'The signature is empty.', 'Disegnane una nuova': 'Draw a new one', 'Usa questa firma': 'Use this signature',
  'Scrivi il testo': 'Type the text', 'Colore del testo': 'Text color', 'Elimina i segni scelti': 'Delete selected marks', 'Copia i segni scelti': 'Copy selected marks',
  // pagine
  'plico non riesce a cambiare le pagine di questo PDF.': 'plico can\'t change the pages of this PDF.', 'Un documento ha almeno una pagina.': 'A document has at least one page.',
  'Pagina aggiunta': 'Page added', 'Pagina spostata': 'Page moved', 'Nessuna pagina da inserire.': 'No pages to insert.',
  'Questo documento non ha fogli di plico: lo sfondo si cambia solo sulle pagine create in plico.': 'This document has no plico sheets: the background can only be changed on pages created in plico.',
  'Sfondo cambiato in tutto il documento': 'Background changed in the whole document',
  'Sfondo cambiato sui fogli di plico; le pagine del PDF restano come sono.': 'Background changed on plico sheets; the PDF pages stay as they are.',
  'Questa pagina viene dal PDF: il suo sfondo non si cambia. Aggiungere dopo una pagina vuota con lo sfondo che scegli?': 'This page comes from the PDF: its background can\'t be changed. Add a blank page after it with the background you choose?',
  'Aggiungi una pagina': 'Add a page', 'In testa al documento': 'At the start of the document', 'Alla fine': 'At the end', 'Dove': 'Where',
  'Pagine vuote': 'Blank pages', 'Con lo sfondo e il modello che scegli': 'With the background and template you choose', 'Un documento della libreria': 'A document from the library',
  'Tutte le pagine o solo alcune, con i loro segni': 'All pages or just some, with their marks', 'File dal dispositivo': 'Files from the device',
  'PDF, ePub, fumetti CBZ, immagini, testi: anche più di uno': 'PDF, ePub, CBZ comics, images, text: even more than one',
  'Nella libreria non ci sono altri documenti.': 'There are no other documents in the library.', 'Pagine da inserire, per esempio 1-3, 5': 'Pages to insert, for example 1-3, 5',
  'Inserisci un documento': 'Insert a document', 'Scegli un documento.': 'Choose a document.', 'Pagine: scrivi per esempio 1-3, 5.': 'Pages: type for example 1-3, 5.',
  'Aggiungi pagina vuota dopo': 'Add blank page after', 'Sfondo (pagina del PDF)': 'Background (PDF page)', 'Elimina la pagina': 'Delete page',
  'Sposta prima': 'Move earlier', 'Sposta dopo': 'Move later', 'Aggiungi qui': 'Add here', 'Prima': 'Before', 'Dopo': 'After',
  // impostazioni e guida
  'A cosa serve': 'What it\'s for', 'Come funziona': 'How it works', 'Colore e tratto': 'Color and stroke', 'Il tasto della penna': 'The pen button',
  'Pagine e documenti': 'Pages and documents', 'Sfondi e modelli': 'Backgrounds and templates', 'Esempio': 'Example', 'Attenzione': 'Be careful',
  'plico apre i tuoi documenti, te li fa leggere e ti lascia scriverci sopra a mano. Legge i PDF e anche libri ePub e FB2, fumetti CBZ, immagini, testi e Markdown: li trasforma in PDF, così li sottolinei e ci scrivi come su un PDF. I documenti restano su questo dispositivo.': 'plico opens your documents, lets you read them and write on them by hand. It reads PDFs and also ePub and FB2 books, CBZ comics, images, text and Markdown: it turns them into PDFs, so you can underline and write on them as on a PDF. Your documents stay on this device.',
  'Importa uno o più documenti con il + o con Importa. Tocca un documento per leggerlo. Tocca Scrivi per usare penna, evidenziatore e gomma; tocca Leggi per tornare alla lettura. Con una penna, come la S Pen, la penna scrive e il dito scorre; se scrivi con il dito, due dita scorrono la pagina e tre la ingrandiscono. Ogni segno si salva da solo. Il pulsante Schermo intero, o il tasto F, nasconde tutto tranne la pagina, in lettura e in scrittura. Tieni premuta la barra degli strumenti e trascinala su un lato qualsiasi dello schermo. Il numero di pagina in alto apre una barra per scorrere velocemente le pagine.': 'Import one or more documents with + or Import. Tap a document to read it. Tap Write to use pen, highlighter and eraser; tap Read to go back to reading. With a pen, like the S Pen, the pen writes and your finger scrolls; if you write with your finger, two fingers scroll the page and three zoom. Every mark saves itself. The Full screen button, or the F key, hides everything but the page, while reading and writing. Hold the writing toolbar and drag it to any edge of the screen. The page number at the top opens a bar to slide quickly through the pages.',
  'Tocca il colore attivo, o di nuovo lo strumento attivo, per aprire la tavolozza: colori, colori tuoi, spessore con l\'anteprima del tratto. Appena scegli un colore o uno spessore la tavolozza si chiude e il tratto successivo lo usa. Nella tavolozza della gomma scegli la grandezza e se cancellare il segno intero o solo dove passi.': 'Tap the active color, or the active tool again, to open the palette: colors, your own colors, thickness with a stroke preview. As soon as you pick a color or a thickness the palette closes and the next stroke uses it. In the eraser palette you choose the size and whether to erase the whole mark or only where you pass.',
  'Tieni premuto il tasto laterale della S Pen mentre scrivi e la penna diventa una gomma; lo lasci e torna penna. Su alcuni tablet Samsung, come il Galaxy Tab S6, il tasto arriva solo come Indietro: in Scrittura una pressione con la penna vicina allo schermo accende la gomma e la seguente la spegne. Nelle Impostazioni puoi scegliere che una pressione accenda e spenga la gomma, oppure che il tasto non faccia nulla. La gomma in fondo alle penne che la hanno funziona sempre.': 'Hold the S Pen side button while writing and the pen becomes an eraser; release it and it is a pen again. On some Samsung tablets, like the Galaxy Tab S6, the button only arrives as Back: in Write mode a press with the pen near the screen turns the eraser on and the next one turns it off. In Settings you can choose that one press turns the eraser on and off, or that the button does nothing. The eraser at the end of pens that have one always works.',
  'Da Pagine, nel menu del documento, vedi tutte le pagine: tocca + fra una pagina e l\'altra per aggiungere in quel punto pagine vuote, un documento della libreria (anche solo alcune pagine) o file del dispositivo. Sposti ed elimini le pagine con le frecce e il menu. In fondo al documento continua a trascinare: si aggiungono fogli uguali all\'ultimo, più di uno se insisti. Se importi più file insieme, plico ti chiede se tenerli separati o farne un solo documento, nell\'ordine che scegli e con le pagine che vuoi.': 'From Pages, in the document menu, you see all the pages: tap + between two pages to add blank pages, a document from the library (even just some pages) or files from the device at that point. Move and delete pages with the arrows and the menu. At the end of the document keep dragging: sheets like the last one are added, more than one if you go on. If you import several files together, plico asks whether to keep them separate or make one document, in the order you choose and with the pages you want.',
  'Un documento vuoto nasce con lo sfondo che scegli: bianco, puntini, righe, quadretti, isometrico, pentagramma, oppure un modello come Cornell, colonne, attività, riunione, agenda del giorno o della settimana, in formato A5, A4, A3, Lettera, quadrato o con misure personalizzate. Con Personalizza cambi passo, spessore, colore delle linee, carta, colonne, testata, margine. Con Modifica linee e scritte sposti, cambi ed elimini le linee di separazione trascinandole, e aggiungi linee, riquadri e scritte. Salva come modello per riusarlo. Dal menu del documento, Sfondo del foglio cambia la pagina o tutto il documento. Nelle Impostazioni scegli gli sfondi predefiniti.': 'A blank document starts with the background you choose: blank, dots, lines, grid, isometric, staff, or a template like Cornell, columns, to-do, meeting, daily or weekly planner, in A5, A4, A3, Letter, square or a custom size. With Customize you change spacing, thickness, line color, paper, columns, header, margin. With Edit lines and labels you move, change and delete the separator lines by dragging them, and add lines, boxes and labels. Save as template to reuse it. From the document menu, Page background changes the page or the whole document. In Settings you choose the default backgrounds.',
  'Con Testo scrivi con la tastiera: un tocco per una riga, oppure trascina un riquadro e il testo va a capo fra i suoi lati. Con Forme tracci linee, frecce, rettangoli ed ellissi; con penna ed evidenziatore chiudi un cerchio o un rettangolo a mano e tieni premuto: diventa regolare. Con Seleziona sposti, ridimensioni, ruoti (maniglia in alto o due dita), copi o elimini i segni. Dal menu inserisci un\'immagine o una delle tue firme, che puoi anche importare ed esportare in PNG. Nella libreria tieni premuto un documento per sceglierne più di uno, poi trascinali su una cartella o uniscili; anche le cartelle si trascinano una dentro l\'altra e si chiudono con la freccia. Le cartelle hanno un colore e un\'icona a scelta. Doppio tocco per ingrandire, tocco con due dita per annullare.': 'With Text you type with the keyboard: one tap for a line, or drag a box and the text wraps between its sides. With Shapes you draw lines, arrows, rectangles and ellipses; with pen and highlighter close a circle or a rectangle by hand and hold: it becomes regular. With Select you move, resize, rotate (top handle or two fingers), copy or delete marks. From the menu you insert an image or one of your signatures, which you can also import and export as PNG. In the library hold a document to choose more than one, then drag them onto a folder or merge them; folders too can be dragged into each other and collapsed with the arrow. Folders have a color and an icon of your choice. Double tap to zoom, two finger tap to undo.',
  'Ti arriva un modulo. Condividi > plico, firmi, poi Condividi per rimandarlo. Chi lo riceve vede la firma con qualsiasi lettore PDF.': 'You receive a form. Share > plico, sign, then Share to send it back. Whoever receives it sees the signature in any PDF reader.',
  'I documenti vivono nel browser di questo dispositivo: se cancelli i dati del sito o disinstalli l\'app, li perdi. Esporta ogni tanto una copia di sicurezza dalle Impostazioni. Su iPhone il sistema può svuotare l\'archivio dopo un lungo periodo senza uso. plico regge documenti fino a 200 MB; uno molto grande si apre più lentamente. plico non modifica il testo dei PDF e non apre file Word, Excel o PowerPoint: esportali in PDF dall\'app che li ha creati.': 'Documents live in this device\'s browser: if you clear the site data or uninstall the app, you lose them. Export a backup from Settings now and then. On iPhone the system may clear storage after a long period without use. plico handles documents up to 200 MB; a very large one opens more slowly. plico doesn\'t edit the text of PDFs and doesn\'t open Word, Excel or PowerPoint files: export them to PDF from the app that created them.',
  'Quando importo un file, plico ne fa una copia?': 'When I import a file, does plico make a copy?',
  'Sì. plico copia il documento nel proprio archivio, dentro il browser di questo dispositivo. Il file originale resta dov\'era e non viene mai modificato.': 'Yes. plico copies the document into its own storage, inside this device\'s browser. The original file stays where it was and is never modified.',
  'Se cancello il file originale, sparisce anche da plico?': 'If I delete the original file, does it disappear from plico too?',
  'No. La copia di plico è indipendente: puoi cancellare, spostare o rinominare l\'originale senza conseguenze. Vale anche al contrario: eliminare un documento in plico non tocca l\'originale.': 'No. plico\'s copy is independent: you can delete, move or rename the original with no consequences. It also works the other way round: deleting a document in plico doesn\'t touch the original.',
  'Dove trovo i documenti con i miei segni?': 'Where do I find the documents with my marks?',
  'Non si vedono nell\'Archivio del telefono. Usa Condividi o Salva una copia: ottieni un PDF con i segni, che si apre con qualsiasi lettore, anche per stampare.': 'They don\'t show in the phone\'s Files app. Use Share or Save a copy: you get a PDF with your marks, which opens in any reader, also for printing.',
  'Che cosa succede a ePub, fumetti e immagini?': 'What happens to ePubs, comics and images?',
  'plico li trasforma in PDF al momento dell\'importazione: i libri con impaginazione da lettura, le immagini e i fumetti una pagina per immagine. Da lì in poi li leggi e ci scrivi come su un PDF. I fumetti CBR, che sono archivi RAR, vanno prima convertiti in CBZ.': 'plico turns them into PDFs when importing: books with a reading layout, images and comics one page per image. From then on you read and write on them as on a PDF. CBR comics, which are RAR archives, must be converted to CBZ first.',
  'Si sincronizza fra più dispositivi?': 'Does it sync between devices?',
  'Sì, con Dropbox. Tocca le due frecce in alto a destra, o apri Sincronizzazione nelle Impostazioni, e collega il tuo Dropbox su ogni dispositivo. Poi plico si allinea da solo. Le frecce dicono lo stato: spunta se tutto è allineato, anello se ci sono modifiche in attesa, trattino senza rete, punto esclamativo se qualcosa non va. Un tocco sincronizza subito.': 'Yes, with Dropbox. Tap the two arrows at the top right, or open Sync in Settings, and connect your Dropbox on each device. Then plico syncs by itself. The arrows show the state: a tick when everything is synced, a ring when changes are waiting, a dash when offline, an exclamation mark when something is wrong. One tap syncs at once.',
  'Come cambio la lingua?': 'How do I change the language?',
  'Nelle Impostazioni, sezione Aspetto: Lingua. Puoi scegliere italiano, inglese o la lingua del dispositivo. L\'app si riapre nella lingua scelta.': 'In Settings, Appearance section: Language. You can choose Italian, English or the device language. The app reopens in the chosen language.',
  'pdf.js 6.4.299, Mozilla: licenza Apache 2.0, con i font standard Foxit e Liberation e le rispettive licenze.\n\nperfect-freehand 1.2.3, Stephen Ruiz Ltd: licenza MIT.\n\nSpace Grotesk, Space Mono e Poppins: SIL Open Font License 1.1.\n\nIl testo completo delle licenze è nel file LICENZE.txt del sito e in lib/pdfjs/LICENSE.': 'pdf.js 6.4.299, Mozilla: Apache 2.0 license, with the Foxit and Liberation standard fonts and their licenses.\n\nperfect-freehand 1.2.3, Stephen Ruiz Ltd: MIT license.\n\nSpace Grotesk, Space Mono and Poppins: SIL Open Font License 1.1.\n\nThe full text of the licenses is in the LICENZE.txt file on the site and in lib/pdfjs/LICENSE.',
  'Non ci sono documenti da esportare.': 'There are no documents to export.', 'Preparo la copia di sicurezza': 'Preparing the backup', 'Copia salvata': 'Backup saved',
  'Questo file non è una copia di sicurezza di plico.': 'This file is not a plico backup.', 'Importa una copia': 'Import a backup',
  'Aggiunge ciò che manca e tiene la versione più recente.': 'Adds what\'s missing and keeps the most recent version.', 'I documenti di adesso vanno nel Cestino.': 'The current documents go to the Trash.',
  'Importo la copia': 'Importing the backup', '1 documento importato': '1 document imported',
  'plico non riesce a importare la copia su questo dispositivo. Nulla è andato perso.': 'plico can\'t import the backup on this device. Nothing was lost.',
  'Scrittura': 'Writing', 'Barra degli strumenti': 'Toolbar', 'Su tablet e PC': 'On tablets and computers', 'Destra': 'Right', 'Sinistra': 'Left',
  'In alto': 'Top', 'In basso': 'Bottom', 'Puoi anche tenerla premuta e trascinarla su un lato': 'You can also hold it and drag it to an edge',
  'Tieni ferma la penna a fine tratto': 'Hold the pen still at the end of the stroke', 'Per l\'evidenziatore': 'For the highlighter',
  'Evidenziatore agganciato al testo': 'Highlighter snaps to text', 'Se parti da una parola, segue le righe del testo': 'If you start on a word, it follows the lines of text',
  'Tasto della penna': 'Pen button', 'Tienilo premuto per cancellare': 'Hold it to erase', 'Premilo per passare alla gomma e tornare': 'Press it to switch to the eraser and back',
  'Non fa nulla': 'Does nothing', 'Alterna': 'Toggle', 'Prova la penna': 'Test the pen', 'Pressione, inclinazione, tasto laterale': 'Pressure, tilt, side button',
  'Firma salvata': 'Saved signature', 'Su questo dispositivo': 'On this device', 'Firma cancellata': 'Signature deleted', 'Aspetto': 'Appearance', 'Tema': 'Theme',
  'Automatico': 'Automatic', 'Chiaro': 'Light', 'Scuro': 'Dark', 'Animazione di avvio': 'Startup animation', 'Spenta anche con "riduci movimento"': 'Also off with "reduce motion"',
  'Lingua': 'Language', 'Del dispositivo': 'Device', 'Italiano': 'Italiano', 'English': 'English', 'L\'app si riapre nella lingua scelta': 'The app reopens in the chosen language',
  'Fogli e modelli': 'Sheets and templates', 'Documento vuoto nuovo': 'New blank document', 'Sfondo e formato proposti quando crei un documento vuoto.': 'Background and size suggested when you create a blank document.',
  'Pagine aggiunte': 'Added pages', 'Sfondo proposto per le pagine vuote che aggiungi a un PDF.': 'Background suggested for the blank pages you add to a PDF.',
  'Parti da un modello e personalizzalo': 'Start from a template and customize it', 'Crea un modello tuo, per esempio un planner o un foglio a colonne': 'Create your own template, for example a planner or a sheet with columns',
  'Archivio': 'Storage', 'Spazio usato': 'Space used', 'Protezione dalla pulizia': 'Protection from cleanup', 'Il browser non cancella i documenti se manca spazio': 'The browser doesn\'t delete documents when space runs low',
  'Non attiva': 'Off', 'plico chiede al browser di non cancellare i documenti quando lo spazio del dispositivo finisce. Il browser può dire di no, per esempio se plico non è installata: in quel caso esporta più spesso una copia di sicurezza.': 'plico asks the browser not to delete documents when the device runs out of space. The browser may say no, for example if plico is not installed: in that case export a backup more often.',
  'Protezione attiva': 'Protection on', 'Il browser non ha concesso la protezione. Esporta ogni tanto una copia.': 'The browser didn\'t grant protection. Export a backup now and then.',
  'Esporta tutto': 'Export all', 'Nessuna copia finora': 'No backup so far', 'Unisci o Sostituisci': 'Merge or Replace', 'Svuota il cestino': 'Empty trash',
  'Guida': 'Guide', 'Come funziona e domande frequenti': 'How it works and frequently asked questions', 'Domande frequenti': 'Frequently asked questions',
  'Come funziona plico, passo per passo': 'How plico works, step by step', 'Copie dei file, formati, sincronizzazione': 'File copies, formats, sync',
  'Versione e licenze': 'Version and licenses', 'Licenze': 'Licenses', 'pdf.js (Apache 2.0), perfect-freehand (MIT), caratteri (OFL)': 'pdf.js (Apache 2.0), perfect-freehand (MIT), fonts (OFL)',
  // penna
  'Dito': 'Finger', 'Mouse': 'Mouse', 'Pressione': 'Pressure', 'Inclinazione': 'Tilt', 'Vicina allo schermo': 'Near the screen', 'Eventi al secondo': 'Events per second',
  'Punti per evento': 'Points per event', 'Riquadro per provare la penna': 'Box to test the pen', 'Rilevato': 'Detected', 'Torna alle impostazioni': 'Back to settings',
  'Tasto laterale': 'Side button', 'Gomma della penna': 'Pen eraser', 'Non rilevato': 'Not detected',
  'Scrivi nel riquadro. Premi il tasto laterale della S Pen per vedere se plico lo riconosce, toccando lo schermo e anche con la penna sospesa; avvicina la penna senza toccare per la sospensione. In Altri segnali compare ciò che il tablet manda al posto del tasto.': 'Write in the box. Press the S Pen side button to see if plico recognizes it, while touching the screen and also with the pen hovering; bring the pen close without touching for hover. Other signals shows what the tablet sends instead of the button.',
  // sincronizzazione
  'Il collegamento con Dropbox è scaduto. Collega di nuovo.': 'The Dropbox connection has expired. Connect again.', 'Dropbox non risponde come dovrebbe': 'Dropbox is not responding as it should',
  'Collegamento con Dropbox annullato.': 'Dropbox connection cancelled.', 'Il collegamento con Dropbox non è andato a buon fine. Riprova.': 'The Dropbox connection failed. Try again.',
  'Dropbox non è collegato.': 'Dropbox is not connected.', 'Lo spazio su Dropbox è finito. I documenti restano su questo dispositivo.': 'Your Dropbox space is full. Documents stay on this device.',
  'Dropbox ha rifiutato la richiesta': 'Dropbox refused the request', 'Sincronizzazione in corso': 'Syncing', 'qualcosa non è andato': 'something went wrong',
  'Sincronizzazione': 'Sync', 'i file su Dropbox cambiano mentre plico li aggiorna. Riprova fra poco.': 'the files on Dropbox are changing while plico updates them. Try again shortly.',
  'Il documento è cambiato su un altro dispositivo: chiudilo e riaprilo per vederlo aggiornato.': 'The document changed on another device: close and reopen it to see it updated.',
  'Dropbox': 'Dropbox', 'Dropbox non collegato': 'Dropbox not connected',
  'Sincronizzazione: Dropbox non collegato': 'Sync: Dropbox not connected', 'Sincronizzazione: senza rete': 'Sync: offline', 'Sincronizzazione: qualcosa non è andato': 'Sync: something went wrong', 'Sincronizzazione: modifiche in attesa': 'Sync: changes waiting',
  'Documenti allineati con Dropbox': 'Documents synced with Dropbox', 'Allineo con Dropbox': 'Syncing with Dropbox', 'Senza rete: i documenti si allineano quando torna.': 'Offline: documents sync when the network is back.',
  'In attesa del Wi-Fi: con la rete mobile le modifiche restano in coda.': 'Waiting for Wi-Fi: on mobile data changes stay queued.', 'Dropbox non è ancora collegato: collegalo da qui.': 'Dropbox is not connected yet: connect it here.',
  'I documenti vanno nella cartella che Dropbox riserva a plico: il resto del tuo Dropbox plico non lo vede. Ad app chiusa non si sincronizza nulla.': 'Documents go into the folder Dropbox reserves for plico: plico can\'t see the rest of your Dropbox. Nothing syncs while the app is closed.',
  'Solo con Wi-Fi': 'Wi-Fi only', 'Con la rete mobile le modifiche restano in coda': 'On mobile data, changes wait in the queue',
  'I documenti restano su questo dispositivo e su Dropbox.': 'Documents stay on this device and on Dropbox.', 'Il collegamento con Dropbox non è andato a buon fine.': 'The Dropbox connection failed.',
  'Qualcosa non è andato. Riprova.': 'Something went wrong. Try again.', 'Sincronizza ora': 'Sync now', 'In coda': 'Queued', 'Non sincronizzato': 'Not synced',
  // formati e conversione
  'Lettura del PDF': 'Reading the PDF', 'Nessuna immagine leggibile': 'No readable image', 'EPUB senza indice': 'EPUB without a table of contents',
  'Nessuna immagine nel fumetto': 'No images in the comic', 'Formato non riconosciuto': 'Unrecognized format', 'Appunti': 'Notes',
  // titoli della scheda del browser
  'Leggi i PDF e scrivici sopra a mano': 'Read PDFs and write on them by hand',
  'orizzontale': 'landscape', 'verticale': 'portrait',
  'Forme regolari tenendo premuto': 'Regular shapes when you hold', 'Cerchi, ellissi, rettangoli e quadrati a mano, con penna ed evidenziatore': 'Hand drawn circles, ellipses, rectangles and squares, with pen and highlighter',
  'Il tratto segue la pressione della penna. Chiudi un cerchio o un rettangolo e tieni premuto: diventa regolare.': 'The stroke follows the pen pressure. Close a circle or a rectangle and hold: it becomes regular.',
  'Il colore resta sotto il testo. Se parti da una parola, segue il testo. Cerchi e rettangoli tenuti premuti diventano regolari.': 'The color stays under the text. If you start on a word, it follows the text. Circles and rectangles you hold become regular.',
  'Tocca la pagina e scrivi su una riga, oppure trascina un riquadro: il testo va a capo dentro i suoi lati. Tocca un testo per correggerlo; trascina la maniglia per spostarlo.': 'Tap the page and type on one line, or drag a box: the text wraps inside its sides. Tap a text to edit it; drag the handle to move it.',
  'Tocca un segno o trascina un riquadro intorno ai segni. Poi spostali, ridimensionali dagli angoli, ruotali dalla maniglia in alto o con due dita, cambia colore, copiali o eliminali.': 'Tap a mark or drag a box around marks. Then move them, resize them from the corners, rotate them from the top handle or with two fingers, change color, copy or delete them.',
  'Trascina per ruotare': 'Drag to rotate', 'Firme': 'Signatures', 'Tocca una firma per inserirla.': 'Tap a signature to insert it.',
  'Esporta in PNG': 'Export as PNG', 'Elimina la firma': 'Delete signature', 'Firma eliminata': 'Signature deleted', 'Firma esportata in PNG': 'Signature exported as PNG',
  'Con la penna o con il dito. Resta salvata su questo dispositivo, insieme alle altre.': 'With the pen or your finger. It stays saved on this device, with the others.',
  'Firme salvate': 'Saved signatures', 'Cancella tutte': 'Delete all', 'Firme cancellate': 'Signatures deleted',
  'Apri o chiudi la cartella': 'Open or close the folder', 'Altri segnali': 'Other signals',
  'Barra a destra': 'Toolbar on the right', 'Barra a sinistra': 'Toolbar on the left', 'Barra in alto': 'Toolbar at the top', 'Barra in basso': 'Toolbar at the bottom'
};

// testi con parti variabili: [modello, sostituzione]. Le parti fra parentesi si traducono a loro volta se sono nel dizionario.
const N = '(\\d+)', Q = '"(.+)"', X = '(.+)';
const MODELLI_TESTO = [
  [`^Scegli di nuovo ${Q}: plico non ne tiene una copia\\.$`, 'Choose "$1" again: plico doesn\'t keep a copy.'], [`^${X} - ${X} pag\\. - da scegliere di nuovo$`, '$1 - $2 p. - to be chosen again'],
  [`^${X} \\(1 pagina\\)$`, '$1 (1 page)'], [`^${X} \\(${N} pagine\\)$`, '$1 ($2 pages)'],
  [`^${Q} è protetto da password: non si può inserire\\.$`, '"$1" is password protected: it can\'t be inserted.'],
  [`^${Q} è protetto da password: non si può unire\\.$`, '"$1" is password protected: it can\'t be merged.'],
  [`^${Q} non si apre\\.$`, '"$1" won\'t open.'], [`^${Q} inserito$`, '"$1" inserted'], [`^${N} documenti inseriti$`, '$1 documents inserted'],
  [`^Aggiungi dopo la pagina ${N}$`, 'Add after page $1'], [`^Azioni per la cartella ${X}$`, 'Actions for folder $1'], [`^Azioni per la pagina ${N}$`, 'Actions for page $1'],
  [`^Azioni per ${X}$`, 'Actions for $1'], [`^Barra ${X}, raddrizza (acceso|spento)$`, 'Toolbar $1, straighten $2'],
  [`^Colore personale ${X}$`, 'Custom color $1'], [`^Colore: ${X}$`, 'Color: $1'], [`^Colore ${X}$`, 'Color $1'],
  [`^Copia salvata\\. ${N} documenti protetti sono senza i segni: aprili e salva una copia\\.$`, 'Backup saved. $1 protected documents are without marks: open them and save a copy.'],
  [`^Copiati ${N} segni$`, 'Copied $1 marks'], [`^Di nuovo ${X}$`, 'Back to $1'], [`^Dimensione ${N} punti$`, 'Size $1 points'],
  [`^Documento unito: ${X}$`, 'Merged document: $1'], [`^Dopo la pagina ${N}$`, 'After page $1'], [`^Dropbox - ${X}$`, 'Dropbox - $1'],
  [`^Dropbox collegato: ${X}$`, 'Dropbox connected: $1'], [`^Dropbox collegato$`, 'Dropbox connected'], [`^Duplicato: ${X}$`, 'Duplicated: $1'],
  [`^Elimina il modello ${X}$`, 'Delete template $1'], [`^Eliminare il modello ${Q}\\? I fogli già fatti restano come sono\\.$`, 'Delete the template "$1"? Sheets already made stay as they are.'],
  [`^Eliminare per sempre ${N} documenti\\? Non si può annullare\\.$`, 'Delete $1 documents forever? This can\'t be undone.'],
  [`^Eliminare per sempre ${Q}\\? Non si può annullare\\.$`, 'Delete "$1" forever? This can\'t be undone.'],
  [`^Eliminati ${N} segni$`, 'Deleted $1 marks'], [`^Errore: ${X}$`, 'Error: $1'], [`^Icona ${X}$`, 'Icon $1'],
  [`^Importa ${N} documenti$`, 'Import $1 documents'], [`^Importato: ${X}$`, 'Imported: $1'], [`^Importo ${N} documenti$`, 'Importing $1 documents'], [`^Importo ${X}$`, 'Importing $1'],
  [`^Rilascia per aggiungere ${N} fogli$`, 'Release to add $1 sheets'], [`^${N} firme aggiunte alle salvate$`, '$1 signatures added to the saved ones'],
  [`^Inserisci ${N} file$`, 'Insert $1 files'], [`^Inserisci la firma ${N}$`, 'Insert signature $1'],
  [`^1 firma su questo dispositivo\\. ${X}$`, '1 signature on this device. Choose, export as PNG and delete them one by one from the Signature window.'],
  [`^${N} firme su questo dispositivo\\. ${X}$`, '$1 signatures on this device. Choose, export as PNG and delete them one by one from the Signature window.'],
  [`^La copia contiene ${X} e ${N} cartelle\\.$`, 'The backup contains $1 and $2 folders.'],
  [`^La pagina ${N} ha dei segni\\. Eliminarla insieme ai suoi segni\\?$`, 'Page $1 has marks. Delete it together with its marks?'],
  [`^La pagina ${N} viene dal PDF: scegli "Tutto il documento" per cambiare i fogli di plico\\.$`, 'Page $1 comes from the PDF: choose "Whole document" to change the plico sheets.'],
  [`^La pagina ${N} viene dal PDF: puoi cambiare gli altri fogli di plico\\.$`, 'Page $1 comes from the PDF: you can change the other plico sheets.'],
  [`^Manca il PDF originale di ${Q} su questo dispositivo\\.$`, 'The original PDF of "$1" is missing on this device.'],
  [`^Modello salvato: ${X}$`, 'Template saved: $1'], [`^Nessun documento ha ${Q} nel nome\\.$`, 'No document has "$1" in its name.'],
  [`^Nuovi documenti: ${X}, ${X}$`, 'New documents: $1, $2'], [`^Ordina: ${X}$`, 'Sort: $1'],
  [`^Pagina ${N}$`, 'Page $1'], [`^Pagina ${N} eliminata$`, 'Page $1 deleted'], [`^Pagina ${N} di ${N}, vai alla pagina$`, 'Page $1 of $2, go to page'], [`^Pagina ${N} di ${N}, scorri le pagine$`, 'Page $1 of $2, scroll through pages'],
  [`^Pagina ${N} di ${N}$`, 'Page $1 of $2'], [`^Pagina ${N}: ${X}$`, 'Page $1: $2'], [`^Pagina, da 1 a ${N}$`, 'Page, from 1 to $1'],
  [`^Pagine di ${Q}: scrivi per esempio 1-3, 5\\.$`, 'Pages of "$1": type for example 1-3, 5.'], [`^Pagine di ${X}, per esempio 1-3, 5$`, 'Pages of $1, for example 1-3, 5'],
  [`^Pagine vuote aggiunte a un PDF: ${X}\\. Nei fogli di plico la pagina nuova riprende lo sfondo di quella vicina\\.$`, 'Blank pages added to a PDF: $1. In plico sheets the new page takes the background of the one next to it.'],
  [`^Preparo ${Q}$`, 'Preparing "$1"'], [`^Preparo ${N} file$`, 'Preparing $1 files'], [`^Preparo ${N} PDF$`, 'Preparing $1 PDFs'],
  [`^Prima di pag\\. ${N}$`, 'Before p. $1'], [`^Dopo pag\\. ${N}$`, 'After p. $1'],
  [`^Ripristinato: ${X}$`, 'Restored: $1'], [`^Ripristinati ${N} documenti$`, 'Restored $1 documents'],
  [`^Scrivi un numero da 1 a ${N}\\.$`, 'Type a number from 1 to $1.'], [`^Sfondo della pagina ${N} cambiato$`, 'Page $1 background changed'],
  [`^Sincronizzato alle ${X}$`, 'Synced at $1'], [`^Spessore ${N} di 5$`, 'Thickness $1 of 5'],
  [`^Spostati ${N} elementi in ${X}$`, 'Moved $1 items to $2'], [`^Spostato in ${X}$`, 'Moved to $1'], [`^Spostati nel cestino: ${N} elementi$`, 'Moved to trash: $1 items'],
  [`^Tavolozza: colore ${X}$`, 'Palette: color $1'], [`^Tavolozza: ${X}$`, 'Palette: $1'], [`^Tema ${X}, ${X}$`, 'Theme: $1, $2'], [`^Tema ${X}$`, 'Theme: $1'],
  [`^Ultima copia: ${X}$`, 'Last backup: $1'], [`^${X} - ultima copia ${X}$`, '$1 - last backup $2'], [`^${X} - nessuna copia finora$`, '$1 - no backup so far'],
  [`^Unisci ${N} documenti$`, 'Merge $1 documents'], [`^Unisco ${N} documenti$`, 'Merging $1 documents'], [`^Vai alla pagina ${N}$`, 'Go to page $1'],
  [`^${N} documenti importati$`, '$1 documents imported'], [`^${N} documenti su questo dispositivo$`, '$1 documents on this device'], [`^1 documento su questo dispositivo$`, '1 document on this device'],
  [`^${N} documenti$`, '$1 documents'], [`^${N} elementi$`, '$1 items'], [`^${X}, ${N} elementi$`, '$1, $2 items'], [`^${N} pagine$`, '$1 pages'], [`^${N} pagine aggiunte$`, '$1 pages added'],
  [`^${N} segni selezionati$`, '$1 marks selected'], [`^${N} selezionati$`, '$1 selected'], [`^${X} pag\\.$`, '$1 p.'], [`^${X} - ${X} pag\\.$`, '$1 - $2 p.'], [`^${X} - ${X} pag\\. - ${X}$`, '$1 - $2 p. - $3'],
  [`^(1 pagina|${N} pagine)\\. Tocca \\+ per aggiungere pagine o documenti in quel punto\\.$`, '$1. Tap + to add pages or documents at that point.'],
  [`^${X} - pagina ${N} di ${X}$`, '$1 - page $2 of $3'], [`^(-?\\d+) gradi, (-?\\d+) gradi$`, '$1 degrees, $2 degrees'],
  [`^${X} - plico$`, '$1 - plico'], [`^versione ${X}$`, 'version $1'], [`^plico ${X} - by$`, 'plico $1 - by'],
  [`^${X} \\(${X}, ${X}\\)$`, '$1 ($2, $3)'], [`^Pagina ${N}, ${X}$`, 'Page $1, $2'],
  [`^plico non riesce a leggere questo file \\(${X}\\): ${Q}\\. Non è stato importato\\.$`, 'plico can\'t read this file ($1): "$2". It was not imported.'],
  [`^plico non riesce a salvare ${Q} su questo dispositivo\\. Non è stato importato\\.$`, 'plico can\'t save "$1" on this device. It was not imported.'],
  [`^Spazio libero: ${X}$`, 'Free space: $1'], [`^Pagina ${N} di ${N} - ${X}$`, 'Page $1 of $2 - $3'],
  [`^${X} \\(([A-Z])\\)$`, '$1 ($2)'],
  [`^${X} - ${X}$`, '$1 - $2']
].map(([m, s]) => [new RegExp(m, 's'), s]);
const ATTRIBUTI = ['aria-label', 'title', 'placeholder'];
const PICCOLI = { 'acceso': 'on', 'spento': 'off', 'automatico': 'automatic', 'chiaro': 'light', 'scuro': 'dark', 'a destra': 'on the right', 'a sinistra': 'on the left',
  'in alto': 'at the top', 'in basso': 'at the bottom', 'libro': 'book', 'lavoro': 'work', 'casa': 'home', 'scuola': 'school', 'soldi': 'money', 'cuore': 'heart',
  'viaggio': 'travel', 'salute': 'health', 'musica': 'music', 'foto': 'photo', 'auto': 'car', 'idea': 'idea', 'contratto': 'contract', 'persone': 'people',
  'cartella': 'folder', 'stella': 'star', 'Tutti i documenti': 'All documents' };

const memo = new Map();
export function t(s) {
  if (!INGLESE || typeof s !== 'string' || !s) return s;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
  if (!core || !/[a-zàèéìòù]/i.test(core)) return s;
  if (memo.has(core)) { const v = memo.get(core); return v === core ? s : m[1] + v + m[3]; }
  const v = traduci(core, 0);
  if (memo.size > 4000) memo.clear();
  memo.set(core, v);
  return v === core ? s : m[1] + v + m[3];
}
function traduci(s, livello) {
  if (Object.prototype.hasOwnProperty.call(DIZ, s)) return DIZ[s];
  if (livello > 0 && Object.prototype.hasOwnProperty.call(PICCOLI, s)) return PICCOLI[s];
  if (livello > 2) return s;
  for (const [re, sost] of MODELLI_TESTO) {
    const r = re.exec(s); if (!r) continue;
    return sost.replace(/\$(\d)/g, (_, i) => traduci(r[+i] ?? '', livello + 1));
  }
  return s;
}

// ---------- osservatore della pagina ----------
const SALTA = '.pdfViewer, [translate="no"], .editor-testo, [contenteditable], script, style, textarea';
function salta(n) { const e = n.nodeType === 1 ? n : n.parentElement; return !e || !!e.closest(SALTA); }
function testoNodo(n) { const v = n.nodeValue, w = t(v); if (w !== v) n.nodeValue = w; }
function attributi(e) { for (const a of ATTRIBUTI) { const v = e.getAttribute(a); if (v) { const w = t(v); if (w !== v) e.setAttribute(a, w); } } }
function percorri(radice) {
  if (radice.nodeType === 3) { if (!salta(radice)) testoNodo(radice); return; }
  if (radice.nodeType !== 1 || salta(radice)) return;
  attributi(radice);
  const w = document.createTreeWalker(radice, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => (n.nodeType === 1 && n.matches(SALTA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  let n; while ((n = w.nextNode())) { if (n.nodeType === 3) testoNodo(n); else attributi(n); }
}
if (INGLESE && typeof document !== 'undefined') {
  document.documentElement.lang = 'en';
  percorri(document.documentElement);
  new MutationObserver(lista => {
    for (const m of lista) {
      if (m.type === 'childList') { for (const n of m.addedNodes) percorri(n); }
      else if (m.type === 'characterData') { if (!salta(m.target)) testoNodo(m.target); }
      else if (m.type === 'attributes' && !salta(m.target)) { const v = m.target.getAttribute(m.attributeName); if (v) { const w = t(v); if (w !== v) m.target.setAttribute(m.attributeName, w); } }
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTI });
}
