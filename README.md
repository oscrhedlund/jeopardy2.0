# Kneoppardy!

Svensk frågesport för samma rum. Kör med Node 24 och npm 11. Datorn som visar TV-vyn kan även köra servern.

## Spela i kväll

Kör följande i projektmappen vid första installationen.

```powershell
npm ci
npm run setup:local
npm run seed
npm run build
npm start
```

På den redan installerade datorn räcker `npm start` när servern är stoppad. För utveckling finns `npm run dev:lan`. Använd produktionsbygget för spelkvällen.

1. Anslut telefoner, iPad och dator till samma betrodda wifi. Undvik gästnät som isolerar enheter. Tillåt vid behov Node på privata nätverk i Windows. Håll datorn vaken.
2. Öppna http://localhost:3000/tv på datorn och tryck på **Starta ljud & helskärm**. Anslut TV:n med HDMI.
3. Öppna datorns nätverksadress med /admin på din iPad, till exempel http://192.168.50.90:3000/admin. Läs din sexsiffriga kod i `data/spelledare.txt` på datorn. Dela aldrig koden eller .env.local med deltagarna.
4. Välj **Starta nytt spel**, **Klassiskt** och gå igenom de fyra stegen. De första sex kategorierna ger ett helt muntligt spel. Välj **Öppna lobby**.
5. Scanna TV:ns QR-kod med varje telefon. Kontrollera att adressen under QR-koden tillhör rätt nätverk. Vid VPN eller flera nätverkskort, ange NEXT_PUBLIC_APP_URL i .env.local utan avslutande snedstreck, bygg om och starta om. Mobiladressen slutar på /play.
6. Välj **Starta spelet**. Hjulet lottar vem som väljer första kategorin. Tryck på rutan som deltagaren väljer. Svaren öppnas automatiskt när frågan visas. Du kan använda **Lås** och sedan **Öppna svar** för att öppna igen. Första giltiga tryck som servern tar emot får svarsrätt. Bedöm med **Rätt** eller **Fel** så visas facit. Tryck på **Visa brädet** när alla hunnit läsa. Den som svarade rätt väljer nästa kategori. Vid fel svar får den som valde frågan välja igen.
7. Vid gemensamma svar väljer du **Bedöm svar**. Tryck på ett svar för att justera bedömningen före visning. Vid bluff väljer du först att gå till omröstning och sedan bedömning.
8. Tryck på **Starta final** på spelplanen och välj en kategori utanför brädet. Välj en fråga och starta finalen. Visa kategorin innan du väljer **Starta satsning**. Spelarna låser först sin insats och sedan sitt svar i mobilen. Gröna lås visar vilka som är klara. När tiden är ute räknas en saknad insats som noll och ett tomt svar som fel.
9. Tryck på **Stäng svar**, kontrollera bedömningen privat och tryck på **Börja avslöja**. Välj en spelare och tryck sedan på **Visa insats**. Upprepa tills alla är visade. Tryck på **Visa rätt svar** för att visa facit och räkna poängen.
10. Efter åtta sekunder börjar prisutdelningen automatiskt. Visa **Nästa pris** tills du når **Visa prispallen**. Välj **Avsluta spelet** för att spara resultat och priser under /results. För att avsluta utan final använder du **Regi → Avsluta spelet**.

## Kvällens priser

Högst slutpoäng vinner. Vid lika poäng delas segern. I lagläge vinner hela laget. Övriga priser delas ut i följande ordning bland deltagare som ännu inte fått pris. Om ingen kvalificerar sig hoppas priset över. Vid lika statistik avgör slutpoäng och därefter lottning.

- **Kvällens ”Nästan”** går till den som oftast tryckt som tvåa. Servern räknar det andra giltiga trycket från en annan spelare inom 500 ms efter det första, innan svarstiden för knappen löpt ut.
- **Kvällens Gambler** går till den som förlorat mest på satsningar. Flest fel avgör vid lika förlust eller om ingen förlorat en satsning.
- **Blixten** belönar det snabbaste giltiga förstatrycket.
- **Comebacken** belönar den största poängökningen från en tidigare lägstanivå.

I spelguiden öppnar **Visa frågor** en förhandsvisning utan att påverka valet. Under kort, specialrutor och kaoshjul finns **Så fungerar det** med regler för varje effekt.
9. Avsluta servern med Ctrl+C i terminalen där den körs. Säkerhetskopiera hela data-mappen och .env.local privat när servern är stoppad.

**Dubbeln** gömmer sig i en slumpad ruta per spel. Bara den som valde rutan svarar. Spelaren satsar i mobilen innan frågan visas. Spelledaren kan också fylla i insatsen. Minsta insats är 1 poäng och högsta insats är spelarens saldo eller 500 poäng om saldot är lägre. Rätt svar ger hela insatsen och fel svar drar av hela insatsen även om saldot blir negativt.

För ett snabbt test utan telefoner väljer du **Lägg till testspelare** i lobbyn. Öppna en klassisk fråga och tryck på testspelarens buzzknapp i kontrollen.

## Om QR-länken fastnar på mobilen

1. Kontrollera att telefonen använder samma wifi som datorn. Ett gästnät kan stoppa trafik mellan klienter. Öppna adressen som står på TV:n i Safari eller Chrome och använd http när studion körs lokalt.
2. Om datorn når spelet men telefonen aldrig får upp formuläret, kontrollera nätverksprofilen. För den här Windows-installationen med privat Wi-Fi kan du dubbelklicka på `Aktivera-WiFi.cmd` och godkänna Windows-frågan. Regeln gäller Node, TCP 3000, privat profil, Wi-Fi och lokalt subnät. Den används även av andra Node-program som senare lyssnar på samma port. För att ta bort regeln, kör `Remove-NetFirewallRule -Name KneoppardyLocal3000` som administratör i PowerShell.
3. Ladda om TV, spelledare och mobil efter en uppdatering. Under **Lobby** visas om någon mobilvy nått servern. **Visa QR** kan visa länken igen under spelet. Om en telefon visar ett felmeddelande efter åtta sekunder har appen laddats men förlorat kontakt med API:t. Välj **Försök igen** när nätverket är tillgängligt.
4. Adressen på TV:n ska visa samma IPv4-adress som Wi-Fi under ipconfig. Öppna spelet via datorns Wi-Fi-adress i stället för localhost vid felaktigt automatiskt nätverksval.

## Kontroller och regler

- På mobilen öppnar **Hemliga kort** (eller **Lagets kort**) en lista med kortens effekter. Tryck på ett kort för att se regler och när det får spelas. Välj deltagare i samma ruta om kortet kräver det. **Använd kort** spelar kortet direkt. Om spelledaren har aktiverat godkännande väljer du **Be om godkännande** i stället. Krysset stänger rutan utan att spela ett kort. Du kan läsa korten redan i lobbyn.

- När du vill lägga ett spel åt sidan väljer du **Paus** och sedan **Starta nytt spel** på startsidan. Först när du öppnar nästa lobby sparas det pausade spelet under **Tidigare spel → Sparade pauser**. Pausa eller avsluta det aktuella spelet innan du väljer **Öppna pausat spel**. Tryck sedan på **Fortsätt** för att starta klockan igen. Ett avslutat spel finns i historiken med sitt slutresultat.

- Välj spelaren till höger för poängjustering, kort, låsning eller ny återanslutningskod. Koden gäller i två minuter. Välj **Bytt telefon?** på nya enheten. Samma webbläsare återansluter via cookie.
- Vid duell väljer du två personer under spelplanen före frågevalet. Vid ritning väljer du tecknaren i första listan. Ritningen överförs ett streck i taget. Suddgummit ritar vitt och kan ångras.
- Vid lagspel går det att ange namn och färger för två till tio lag och välja gemensamma eller individuella kort. Första medlemmen i varje lag är kapten. Poängen delas, statistiken är individuell. Flera korrekta inlämningar från ett lag ger flera poängtransaktioner.
- Paus fryser klockorna. En utgången svarstid stoppar inlämningar. Spelledaren stänger och bedömer frågan. Ångra återställer tidigare spelbilder i upp till 25 steg. Återstart av en fråga låter tidigare poäng ligga kvar. Ångra först om en bedömning ska backas.
- Finallägena ger halv, enkel eller dubbel risk, kopierat resultat eller 500 bonus för rätt antal andra rätta svar. Spelledaren väljer själv när det är dags att gå vidare.
- I frågebiblioteket ligger **Mina kategorier** ovanför **Medföljande kategorier**. Välj **Ny kategori** för att skapa en tom kategori, eller tryck på en befintlig kategori för att hantera dess frågor. Pennan ändrar namn och beskrivning. Papperskorgen tar bort kategorin och alla dess frågor efter bekräftelse. Pågående och sparade spel behåller sina frågekopior. Flerval använder | mellan alternativen. Rangordning använder samma avskiljare i facit och alternativen, med rätt ordning endast i facit. Kartfrågor använder latitud,longitud med decimalpunkt. Ange heltal eller decimal med punkt i facit för närmast. Marginalen anges i samma enhet som facit och räknas från det bästa avståndet. Bildfrågor kan zoomas eller pixeleras under svarstiden.
- Media kan laddas upp (max 3 MB) eller anges som direktlänk till en spelbar fil. För **Vad händer sen?** anger du exempelvis #8 sist i länken för paus efter åtta sekunder. Använd bara media med rättigheter för visning. Publik Blob-lagring ger åtkomst till alla som har länken.
- GPS, kartnyckel och extern kartserver behövs inte. Kartan använder Natural Earth via world-atlas, se public/world-atlas-license.txt.
- Frågebibliotekets 370 aktiva poster omfattar även gåtor, ordlekar, beräkningar, omröstningar, bluff och teckning. 10 familjemallar är arkiverade. EU:s landsidor och NASA anges i relevanta poster. Hela banken är inte redaktionellt faktagranskad. Kategorin Vad händer sen? har talföljder i startbanken. Egna videoinslag kan läggas till.
- CSV och JSON exporteras för aktuellt urval. Importen hoppar över vissa dubbletter och ogiltiga rader. Kontrollera förhandsvisningen. JSON bevarar flest fält.

## Drift

Lokalt används SQLite i data/studio.sqlite, en serverprocess och HTTP-avläsning ungefär var 420 ms. Spelet kräver kontakt med denna dator även vid installerad webbapp. Lokalt HTTP saknar transportkryptering. Använd HTTPS för publik drift, installation och funktioner som skärmlås där plattformen kräver det.

### Neon, Ably, Blob och Vercel

1. Skapa en tom Neon-databas. Kör migration.sql i SQL-editorn. Välj en region nära spelarna och kopiera databasens anslutningssträng till DATABASE_URL.
2. Skapa en Ably-app och lägg dess privata nyckel med publicering och prenumeration på kanalen studio i ABLY_API_KEY. Klienterna hämtar begränsade prenumerationstoken från GET /api. Kanalen skickar ändringsnummer, och POST /api hämtar den rollfiltrerade vyn. Utan Ably används avläsning.
3. Anslut ett publikt Vercel Blob-lager och ange BLOB_READ_WRITE_TOKEN för medieuppladdning.
4. Importera projektet i Vercel som Next.js med Node 24. Ange APP_MODE=cloud, NEXT_PUBLIC_APP_URL med HTTPS-domänen samt ovanstående servervariabler. Använd separata SESSION_SECRET och ADMIN_PASSWORD_HASH som skapats med setup:local i en separat installation. Se .env.example. Publicera aldrig servervariabler med NEXT_PUBLIC_-prefix.
5. Kör npm run seed i en miljö med samma molnvariabler. Första starten skapar också spelets rad. Seedningen lägger till saknade start-ID:n och bevarar egna ändringar. Lokal spelhistorik och egna filer synkas inte automatiskt till molnet.
6. Bygg och driftsätt. Verifiera inloggning, QR, ett testspel och återanslutning på den riktiga domänen före evenemanget. Molnläget har inte verifierats mot skarpa tjänster.

Datamodellen sparar ett gemensamt dokument med bibliotek, aktuellt spel, historik och återställningsbilder. PostgreSQL använder Drizzle med radlås och SQLite använder BEGIN IMMEDIATE. Detta passar en enda aktiv studio. Stor historik ger större läsningar och skrivningar. Räkna inte med verifierade kostnads- eller latensgränser i molnet.

## Kvalitetskontroll

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Webbläsartesterna kräver Edge och den lokalt skapade koden. De använder tillfällig SQLite-databas och port 3217. Skärmbilder sparas under data. Testerna ersätter inte provspel på de verkliga enheterna.

## Begränsningar

- Kontroller och spelregler är implementerade i olika omfattning. Alla kombinationer av lag, kort, specialrutor och final har inte speltestats. Vissa moment styrs muntligt, exempelvis överklagan.
- Lokal synkronisering sker med avläsning. Reaktionstestet mäter serverns mottagningstid utan individuell nätverkskompensation. Närvaromarkeringarna gäller lokal drift och bygger på anrop de senaste tolv sekunderna.
- Det finns inga egna inspelade publikljud eller installerad bakgrundsmusik. Soundboarden använder syntetiska effekter. Kort och priser har egna symboler i en gemensam illustrationsserie. Alla efterfrågade animationer och TV-lägen är inte färdigställda.
- Avancerad kategorimetadata, egna hjulutfall och fullständig regelkonfiguration återstår delvis. Statistik börjar registreras vid uppdateringen. Äldre resultat kan sakna tidsserier.
- Resultat lagras med spelet. Den här versionen har ingen separat normaliserad tabell per entitet eller fullständig händelsebaserad revision.


