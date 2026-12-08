# Libreria

Il catalogo dei libri di casa, come web app da installare sul telefono: https://filmauri.github.io/libreria/

Ogni libro si aggiunge scansionando il codice a barre con la fotocamera, da una foto, scrivendo o dettando l'ISBN, oppure a mano. Titolo, autore, editore, anno, lingua, argomenti e copertina arrivano dal catalogo SBN delle biblioteche italiane, con Open Library come riserva. L'app tiene conto di chi ha in mano un libro, di chi l'ha letto, dei prestiti con la data di restituzione prevista, degli scaffali e delle copie doppie.

I dati stanno in un Google Sheet che resta tuo: lo puoi aprire, correggere e riordinare a mano. Uno script collegato al foglio fa da server per l'app. In questo repository c'è solo il codice dell'app, nessun dato e nessuna chiave.

## Preparare il foglio (una volta sola, dal computer)

Crea un nuovo Google Sheet e chiamalo come vuoi, per esempio «Libreria di casa». Dal menu Estensioni scegli Apps Script: si apre l'editor dello script. Cancella il contenuto del file Code.gs che trovi lì, incolla al suo posto tutto il contenuto di [apps-script/Code.gs](apps-script/Code.gs) e salva.

Nella barra in alto dell'editor scegli la funzione `setup` e premi Esegui. Google chiede di autorizzare lo script: accetta con il tuo account. Se compare l'avviso «Google non ha verificato questa app», premi Avanzate e poi «Vai a … (non sicuro)»: lo script è il tuo e lavora solo sul tuo foglio. Nel foglio compaiono le schede Libri, Prestiti, Persone e Scaffali.

Ora pubblica lo script. Sempre nell'editor premi Distribuisci, poi Nuova distribuzione. Come tipo scegli App web, in «Esegui come» lascia «Me» e in «Chi ha accesso» scegli «Chiunque». Premi Distribuisci e copia l'«URL app web», quello che finisce con /exec. Chiunque vuol dire che l'indirizzo dello script risponde senza login Google; per leggere e modificare i dati serve comunque la chiave segreta che lo script ha generato al passo precedente.

Torna al foglio e ricarica la pagina: compare il menu Libreria. Scegli «Link per collegare l'app», incolla l'URL che hai copiato e apri il link che compare su ogni telefono o computer di casa (l'URL resta salvato, la volta dopo è già lì). Il link porta già con sé l'indirizzo dello script e la chiave, quindi non c'è altro da configurare. Non pubblicarlo da nessuna parte: chi lo ha può modificare il foglio.

## Installarla sul telefono

Su iPhone apri il link in Safari, premi Condividi e poi «Aggiungi alla schermata Home». Su Android apri il link in Chrome e scegli «Installa app» dal menu. Al primo avvio l'app chiede chi sei: serve per sapere chi prende, presta o legge un libro, e resta ricordato su quel dispositivo.

## Persone e scaffali

Le persone di casa e gli scaffali si aggiungono dall'app (scheda Persone, menu ⋯ → Scaffali) oppure scrivendoli direttamente nelle schede Persone e Scaffali del foglio, un nome per riga.

## Modificare il foglio a mano

Le colonne si riconoscono dal nome dell'intestazione, quindi puoi riordinarle o aggiungerne di tue. Una riga di Libri senza ID riceve un ID alla prima apertura dell'app. Nella colonna «Letto da» i nomi vanno separati da virgole. Un prestito è in corso finché la colonna «Restituito» è vuota. Ogni copia che sta su uno scaffale diverso ha la sua riga, mentre più copie sullo stesso scaffale si contano nella colonna Copie.

## Aggiornare lo script

Quando cambia Code.gs, incolla la nuova versione nell'editor e salva. Poi vai su Distribuisci → Gestisci distribuzioni, modifica quella esistente con l'icona a matita, scegli «Nuova versione» e premi Distribuisci. L'indirizzo resta lo stesso, quindi i telefoni non vanno ricollegati.

## Facoltativo: Google Books

Se un libro non è né in SBN né in Open Library, lo script prova Google Books. Senza chiave le richieste anonime vengono spesso rifiutate. Per usarlo crea una chiave API per «Books API» nella Google Cloud Console e salvala nello script, in Impostazioni progetto → Proprietà script, con il nome `GOOGLE_BOOKS_API_KEY`.

## Provarla senza foglio

Nella schermata iniziale dell'app c'è «Prova con libri d'esempio»: carica una libreria finta in memoria, utile per vedere com'è fatta. Le modifiche non vengono salvate.
