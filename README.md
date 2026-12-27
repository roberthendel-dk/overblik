# Produktionsplan

Rullende firedagesoverblik over leverancer, online og print for Faxe, Næstved, Slagelse, Sorø og Vordingborg.
Statiske filer uden build-trin, så værktøjet kan ligge på GitHub Pages eller på webhotellet.

## Filer

| Fil | Indhold |
|---|---|
| `index.html` | Selve værktøjet |
| `kerne.js` | Datoer, udgivelseskalender, artikel-id, Excel-rækker og fletning (ingen DOM) |
| `preview/index.html` | Laver et visningslink ud fra et offentligt Dropbox-link (…/overblik/preview) |
| `preview.html` | Sender videre til `preview/` (for gamle bogmærker) |
| `test.html` | Åbn i browseren for at køre de automatiske tests |
| `manifest.webmanifest`, `sw.js` | Gør værktøjet til en app (PWA), der kan installeres og åbne uden net |
| `favicon.svg`, `favicon.ico`, `ikoner/` | Favicon og app-ikoner |
| `tests.js` | Testene, der køres af `test.html` |

Alle fire filer skal ligge i samme mappe, f.eks. `tools.roberthendel.dk/produktionsplan/`.
`index.html` indlæser den fælles navigation med `<script src="/nav/nav.js" defer></script>`.
Husk at tilføje værktøjet til listen i `nav.js`.

## Sådan bruges overblikket

- Forsiden viser fire sammenhængende dage. Standard er i dag og de tre næste dage.
- **‹ ›** bladrer én dag, **« »** fire dage, **I dag** går tilbage til dags dato (knappen er blå, når du er væk fra i dag). Datofeltet vælger en startdato.
- Tastatur: ← → én dag, Shift + ← → fire dage, T i dag.
- Filtrér på kommune (klik på en eller flere) og journalist. Startdato og filtre står i adressen, så en visning kan deles som link.
- Klik på en sektionsoverskrift for at folde den sammen. Det huskes i browseren.
- Klik på en historie for at åbne historiekortet.
- **Print** viser historierne pr. kommune med sideforbrug, sidemål og manglende eller overskydende stof. De små sider er en ombrydningsdummy: fyldte sider er stof, røde tomme sider mangler stof, stiplede sider er stof ud over målet. Når der er filtreret på journalist, vises sidemål ikke, fordi tallene så kun dækker en del af stoffet.
- Siden skifter selv til ny dato ved midnat (dansk tid), hvis den viste i dag.

## Print under hver dag: avisen, der er i produktion

Printsektionen under en dag viser den avis, der udkommer **dagen efter**, altså den, man arbejder på den dag. Overskriften siger, hvilken avis det er, f.eks. *Print · tirsdagsavisen 17/12*.

- Mandag til fredag viser tirsdags- til lørdagsavisen.
- Lørdag viser ingen avis, fordi der ikke udkommer en avis søndag: *Ingen avis i produktion*.
- Søndag viser mandagsavisen.
- Dagen før en dag uden papiravis, f.eks. en helligdag, viser heller ingen avis.
- Avisen går i trykken kl. 19.30 samme dag, og så bliver kolonnens printsektion skraveret.

Historierne har stadig avisens udgivelsesdato som printdato. Det er kun visningen, der viser avisen under dagen før.

### Særlige udgivelsesplaner

Under **Indstillinger › Udgivelsesdage › Særlige udgivelsesplaner** kan du for en bestemt avis ændre:

- **Produktionsdag:** hvilken dag avisen laves. Avisen står så under den dag i overblikket i stedet for dagen før. Laves to aviser samme dag, får dagen en printsektion og en Tid & Sted-række for hver avis.
- **Trykdeadline:** et andet klokkeslæt end det almindelige, f.eks. 14.00. Der står "Tryk kl. 14.00" i dagens hoved, og skraveringen følger det nye tidspunkt.

Dage, der ikke længere laver en avis, viser f.eks. *Torsdagsavisen 24/12 laves tir. 22/12*. Planerne gemmes i Excel-arket *Printkalender* som type *Særlig plan*.

## Udgivelsesdage og dage uden papiravis

Under **Indstillinger → Udgivelsesdage**:

- Slå ugedage til og fra. Standard er mandag–lørdag.
- Tilføj datoer uden papiravis med en note, f.eks. „2. juledag“. De behandles som søndage: printsektionen skjules, der beregnes ingen sidemål, og der vises ingen advarsler.
- Tilføj ekstra udgivelsesdatoer, f.eks. en søndag med særudgave. De går forud for alt andet.
- **Foreslå danske helligdage** beregner årets helligdage (også de påskeafhængige). Du vælger selv, hvilke der tilføjes. Grundlovsdag, juleaften og nytårsaften er med som forslag, men ikke valgt på forhånd.

**Trykdeadline:** Avisen med en given dato går i trykken dagen før kl. 19.30. Tidspunktet kan ændres under **Indstillinger › Udgivelsesdage**. Derefter bliver printsektionen for den avis skraveret og mærket *I trykken*, og fra udgivelsesdagen *Udkommet*. Skraverede aviser viser ikke manglende sider i rødt og kan ikke vælges som ny printdato i historiekortet. Skiftet sker af sig selv uden genindlæsning. Dage, der er gået (i går og bagud), får også skraveret Leverancer og Online.

Ændringer slår straks igennem. Hvis en dag mister sin papiravis, mens der allerede er planlagt historier til print, bliver de ikke flyttet. De vises i en rød boks på dagen med knappen **Flyt til [næste papiravis]**.

**Næste papiravis** øverst er første udgivelsesdag efter i dag. Når du sætter flueben i „Skal i papiravisen“ i historiekortet, foreslås første papiravis efter leveringsdatoen. Datovælgeren viser kun dage med papiravis.

## Generér overblik til jourhavende

Knappen **Generér overblik** samler en dags historier til en mail: endelig rubrik, byline og link til DrPublish.

- Online og papiravisen har hver sin dato. Hver gang dialogen åbnes, står online til i dag og papiravisen til næste papiravis (normalt i morgen, men om lørdagen springes søndag over). Fjern fluebenet ved den del, der ikke skal med. Papiravisen grupperes pr. kommune, og online sorteres efter tidspunkt. Delene står i datoorden.
- Er online-datoen i dag, deles online op i **Udgivet** (tidspunktet er passeret) og **På vej** (med status, f.eks. *Klar til udgivelse* eller *Planlagt*), hver med antal.
- Overblikket følger de valgte kommune- og journalistfiltre.
- Mangler en historie endelig rubrik, artikel-id eller byline, står den i en rød boks. Klik på historien for at rette den. Bagefter vender du tilbage til overblikket. Indtil da bruges arbejdsrubrikken, mærket „[arbejdsrubrik]“.
- **Kopiér overblik** kopierer med formatering og klikbare links, så det kan sættes direkte ind i en mail. Programmer uden formatering får ren tekst.
- **Åbn i mail** åbner en ny mail med emne og tekst. Skriv jourhavendes adresse i feltet *Til*. Den huskes i browseren. Meget lange overblik forkortes i mailen, så brug **Kopiér overblik** til dem.

## Online-status og tidspunkt

En onlinehistorie markeret *Udgivet* vises som gul **Klar til udgivelse**, indtil det planlagte tidspunkt er passeret. Derefter bliver den grøn **Udgivet** af sig selv, også uden genindlæsning. Linket til sn.dk bliver først aktivt fra udgivelsestidspunktet. Har historien ikke et klokkeslæt, regnes den som udgivet fra udgivelsesdagens start.

## Fast plads i avisen (opslag)

Under Print i historiekortet kan man under **Plads i avisen** vælge *Helside (1 side)*, *Opslag (2 sider)* eller *Andet antal sider*, f.eks. til artikler med mange billeder. Artiklen tæller så med det faste antal sider i sideforbruget, sidemålet og ombrydningsdummyen, uanset ordtal. I printoverblikket får den et mørkt mærke, f.eks. *Opslag*. Standard er *Beregnet ud fra ordtal*. I Excel ligger værdien i kolonnen *Fast plads (sider)*.

## Prioritet online

Under Online i historiekortet kan man vælge en prioritet: *Lav, Mellem, Høj, Meget høj* eller *Top*. Feltet er frivilligt. Prioriteten vises som et lille mærke med en til fem streger på artiklen under Online. *Top* er en rød pille. Prioriteten står også i Generér overblik og i Excel-kolonnen *Prioritet online*.

**Kommune** er obligatorisk: En historie kan ikke gemmes uden.

## Tid & Sted

Hver kommune har en fast Tid & Sted på alle dage med papiravis. Den står i dagens hoved lige under „Mangler x sider“ som en række små knapper med kommunenavn og status.

- Hver dag starter den forfra: forventet 100 ord og status *Planlagt*. En ændring, f.eks. *Færdig* og faktisk ordtal, gælder kun den dag og den kommune.
- Klik på en knap for at åbne et forenklet historiekort. Dato, kommune og kanal ligger fast. **Nulstil til standard** fjerner dagens ændring.
- **Klarmeld** i kortet sætter status til *Færdig* og gemmer med det samme. Knappen for kommunen bliver grøn. **Fjern klarmelding** sætter den tilbage til *Planlagt*.
- Artikel-id'et i DrPublish er det samme hver dag. Angiv det én gang pr. kommune, enten i historiekortet eller under **Indstillinger › Sidemål › Tid & Sted**.
- Tid & Sted tæller med i sideforbruget og kommer med i overblikket til jourhavende. Den vises ikke under Leverancer, Online eller i artikelbanken.
- Funktionen kan slås fra, og det forventede ordtal kan ændres, under **Indstillinger › Sidemål**.
- I Excel står gemte ændringer som rækker med `Type = tidogsted`.

## Eksportér (HTML-fil og PDF)

Knappen **Eksportér** laver et øjebliksbillede af de fire dage, som overblikket viser lige nu, med samme filtre og alle sektioner foldet ud:

- **HTML-fil:** Hentes med det samme, f.eks. `produktionsplan-2026-12-27.html`. Filen er selvstændig, uden JavaScript og uden afhængighed af Dropbox, og har klikbare links til DrPublish og sn.dk. Den kan lægges i OneDrive eller SharePoint, men de viser normalt ikke HTML direkte. Man skal hente filen og åbne den i browseren.
- **PDF:** Åbner browserens udskrift i liggende A4 med et hoved, der viser periode, filtre og tidspunkt. Vælg *Gem som PDF*. En PDF vises direkte i SharePoint, OneDrive og Teams.

Begge er øjebliksbilleder og opdateres ikke. Lav en ny eksport for at få den seneste plan. Eksport virker også i visningen for kolleger.

## Idéer

Knappen **Idéer** ved siden af Artikelbank viser alle artikler med status *Idé*, med antal på knappen. **Ny idé** opretter en idé, der kun skal have arbejdsrubrik og kommune. Journalist, noter og datoer er frivillige. Idéer ligger ikke i artikelbanken. Skift status, f.eks. til *Planlagt*, for at gøre en idé til en artikel. Så flytter den over i artikelbanken eller ind i overblikket, hvis den har datoer. En idé med leveringsdato står også under Leverancer på dagen.

## Artikelbank (ukendt udgivelsesdato)

Artikelbanken rummer alle historier, der ikke er planlagt til en bestemt udgivelsesdag, også selv om de har en leveringsdato. Det gælder historier, der hverken skal online eller i papiravisen endnu, og historier, der skal udgives, men har ukendt dato. Under print står der på hver dag en kort liste over de historier i artikelbanken, der leveres den dag. På dage uden papiravis står listen under „Ingen papiravis“.

En historie kan skulle online eller i papiravisen uden at have en dato endnu. Sæt flueben i **Dato ukendt – læg i artikelbanken** under Online og/eller Print i historiekortet.

- Historien ligger stadig under **Leverancer** på leveringsdatoen, men den vises ikke under Online eller Print, før den har en dato.
- Knappen **Artikelbank** øverst viser antallet og åbner listen. Den er sorteret efter leveringsdato og følger de valgte filtre.
- Klik på en historie for at åbne historiekortet. Fjern fluebenet ved „Dato ukendt“ for at planlægge den. For print foreslås næste papiravis. Når du gemmer, vender du tilbage til artikelbanken.
- I Excel-filen er en ukendt dato blot et tomt datofelt, hvor Online eller Print står til `ja`.

## Artikel-id

Feltet **Artikel-id** i historiekortet tager både et rent id og en indsat URL fra DrPublish eller sn.dk. Id'et trækkes ud og gemmes.

- Historiekortet får knapperne *Rediger i DrPublish*, *Se artikel på sn.dk* og *Kopiér id*.
- I overblikket vises to små ikoner på historien. *Se artikel* er nedtonet, indtil udgivelsesstatus er „Udgivet“.
- Hvis id'et allerede bruges af en anden historie, får du en advarsel og skal klikke **Gem alligevel**.
- **Find artikel** øverst åbner historien ud fra et id eller en URL.
- Adresseskabelonerne kan ændres under **Indstillinger → Artikellinks**.

## Data og lagring

Data gemmes altid i browseren (localStorage). Det virker uden internet, men kun i den browser.

### Excel-fil på Dropbox (deles af redaktionen)

1. Gå til <https://www.dropbox.com/developers/apps> og vælg **Create app**.
2. Vælg **Scoped access** og **App folder**. Giv appen et navn, f.eks. `Produktionsplan`.
3. Under **Permissions**: sæt flueben i `files.metadata.read`, `files.content.read` og `files.content.write`, og klik **Submit**.
4. Under **Settings → OAuth 2 → Redirect URIs**: tilføj den præcise adresse til værktøjet, f.eks.
   `https://tools.roberthendel.dk/produktionsplan/` og testadressen `https://roberthendel-dk.github.io/produktionsplan/`.
   Under **Allow public clients (Implicit Grant & PKCE)** skal der stå **Allow**.
5. Kopiér **App key**.
6. I værktøjet: **Indstillinger → Data og lagring**, indsæt app-nøglen og klik **Forbind til Dropbox**.

Filen hedder som standard `/produktionsplan.xlsx` i appens mappe (`Apps/Produktionsplan/`). Hver bruger forbinder med den Dropbox-konto, filen ligger på.

Ændringer gemmes til Dropbox to sekunder efter. Planen henter andres ændringer hvert minut, og når fanen bliver aktiv igen. Har to personer ændret samtidig, flettes filerne: Den nyeste version af hver historie vinder. Indstillingerne flettes som én helhed. Kan Dropbox ikke nås, er data stadig gemt i browseren, og de synkroniseres næste gang.

Ingen app-hemmelighed ligger i koden. Login bruger PKCE, og adgangen fornyes automatisk.

### Visning for kolleger (offentligt Dropbox-link)

Kolleger, der kun skal se planen, kan bruge en visning, der henter Excel-filen via et offentligt link. De skal ikke logge ind på Dropbox.

1. Del Excel-filen i Dropbox: **Del › Kopiér link**, så alle med linket har adgang.
2. Åbn `…/overblik/preview` (eller **Indstillinger › Data og lagring › Opret visningslink**), og sæt linket ind.
3. Del det visningslink, siden laver. Det har formen `…/overblik/preview/?v=<kode>` og åbner visningen. Dropbox-adressen er kodet, så den ikke kan læses eller kopieres direkte fra linket. Det er ikke kryptering: en teknisk kyndig kan afkode den. Ældre links af formen `?visning=<dropbox-link>` virker stadig.

Visningen viser det samme overblik, men skrivebeskyttet. Man kan bladre, filtrere, se artikelbanken og generere overblik, men ikke klikke på en artikel og åbne den. **Find artikel** søger på rubrik, journalist, id eller URL og viser links til DrPublish og sn.dk. Man kan ikke oprette, rette eller slette, og der er ingen indstillinger. Planen hentes igen hvert andet minut, og når fanen bliver aktiv igen. Visningen gemmer intet i browseren og rører ikke data, der redigeres i samme browser.

Alle med linket kan downloade hele planen. Slet linket i Dropbox for at lukke for adgangen.

### Lokal Excel-fil

- **Eksportér til Excel** henter hele planen som `.xlsx`.
- **Importér Excel-fil** fletter en fil ind. Den nyeste version af hver historie vinder.
- **Erstat alt med Excel-fil** udskifter planen i browseren med filens indhold.

Excel-biblioteket (SheetJS) hentes fra cdn.jsdelivr.net, første gang der bruges Excel.

### Excel-filens opbygning

- **Historier**: én række pr. historie. Datoer skrives som `ÅÅÅÅ-MM-DD`. Datoer, som Excel har lavet om til rigtige datoer, eller som er skrevet `dd-mm-åååå`, læses også. Journalister adskilles med semikolon. Slettede historier står med `Slettet = ja`, så sletningen også når de andre.
- **Printkalender**: datoer uden papiravis og ekstra udgivelser med note.
- **Indstillinger**: ugedage, sidemål, ord pr. side, journalister, kommuner og links som JSON.

Rediger helst ikke kolonnen `Id`. Den binder rækken sammen med historien.

## Sidemål og ord pr. side

Under **Indstillinger → Sidemål**: ord pr. side (standard 850, svarende til en side med billede) og sidemål pr. kommune pr. ugedag.

## Datamodel

Hver historie har: `id`, `arbejdsrubrik`, `rubrik`, `journalister` (liste), `kommune`, `artikelId`,
`leveringDato`, `leveringTid`, `omfangForventet`, `omfangFaktisk` (ord), `produktionsstatus`,
`online`, `onlineDato`, `onlineTid`, `udgivelsesstatus`, `print`, `printDato`, `noter`, `opdateret`, `slettet`.

Sideforbruget bruger det faktiske ordtal, hvis det er udfyldt, ellers det forventede.

Alle datoer er kalenderdatoer i dansk tid og gemmes som `ÅÅÅÅ-MM-DD`. Al regning med datoer sker i `kerne.js`. Om der udkommer en papiravis, afgøres kun af `erPrintdag()`.

## Tests

Åbn `test.html` i browseren. Testene dækker årsskiftet 2026/27, juledagene, ekstra udgivelser, uge- og månedsskifte, skudår, sommertid, bladring, „i dag“ omkring midnat, helligdage, sideforbrug, artikel-id og Excel-rækker.

Testene kan også køres i Node:

```
node -e "const r=require('./tests.js').koer(require('./kerne.js'));console.log(r.filter(x=>x.ok).length+'/'+r.length)"
```

## Installér som app (PWA)

Produktionsplan kan installeres som en app med eget ikon og vindue:

- **Chrome/Edge på computer:** Klik på installér-ikonet i adresselinjen, eller vælg menuen › *Installer Produktionsplan*.
- **iPhone/iPad (Safari):** Del › *Føj til hjemmeskærm*.
- **Android (Chrome):** Menuen › *Installer app*.

Appen åbner også uden net med de data, der er gemt i browseren. Den henter altid den nyeste version af værktøjet, når der er net, så opdateringer slår igennem som før. Data fra Dropbox gemmes aldrig som en gammel kopi. Installation kræver https, så det virker på GitHub Pages og tools.roberthendel.dk, men ikke når filen åbnes direkte fra computeren.

En installeret app åbner altid redigeringsversionen. Kolleger, der bruger visningslinket, skal åbne linket i browseren eller gemme det som bogmærke.

## Opdatering af filerne

GitHub Pages og browseren gemmer filerne i op til 10 minutter. Når `kerne.js` eller `tests.js` ændres, skal versionsnummeret i `?v=…` i `index.html` og `test.html` også ændres. Ellers kan browseren blande en ny `index.html` med en gammel `kerne.js`.
