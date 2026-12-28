# plico - handoff 2.8.0

Data: 28/12/2026. Gli handoff precedenti restano validi per tutto ciò che qui non cambia.

## 1. Stato

1. **Dropbox acceso**: la chiave dell'app è in `src/versione.json`. Redirect URI: `https://plico.nautargo.com/`.
2. **Icona in alto a destra**: due frecce in cerchio in libreria, documento e Impostazioni (`bottoneCiclo` in `src/25-interfaccia.js`). Il segno nel bollo dice lo stato: più (non collegato), tre punti (in corso, le frecce girano), spunta (allineato), anello (modifiche in attesa), trattino (senza rete), punto esclamativo (errore).
3. **Un tocco**: se Dropbox è collegato fa un giro e un avviso ne dice l'esito; se no porta a Impostazioni, Sincronizzazione.
4. **All'apertura**: l'esito del primo giro si dice una volta. I giri automatici successivi cambiano solo l'icona.
5. **Prove**: `prove/sync.cjs` ha tre prove nuove sull'icona. Il Dropbox è finto.

## 2. Da provare dal vivo

6. Collegamento con il Dropbox vero su due dispositivi.
7. Ritorno da Dropbox con l'app installata su iPhone: potrebbe aprirsi in Safari, che ha un archivio separato.

## 3. Limite

8. `index.html` è vicino al limite di 0,60 MB controllato da `prove/app.cjs`: per nuove funzioni serve liberare spazio o alzare il limite.
