# AVE Rechnung – Anleitung

## 1. App ins Internet stellen (einmalig, ca. 10 Min.)

Damit die App auf dem Handy installiert werden kann, braucht sie eine `https://`-Adresse.
Ins Internet kommt nur das leere Programm. **Deine Kunden, Rechnungen und Preise bleiben nur auf deinem Handy.**

### Weg A: GitHub Pages (kostenlos, dauerhaft) – empfohlen
1. Am PC auf **github.com** ein kostenloses Konto anlegen.
2. Oben rechts **＋ → New repository**. Als Name `ave-rechnung` eintragen, **Public** auswählen und auf **Create repository** tippen.
3. Auf der nächsten Seite **„uploading an existing file“** anklicken. Dann **alle Dateien und den Ordner `vendor`** aus dem Ordner `ave-rechnung` ins Fenster ziehen und auf **Commit changes** klicken.
4. Im Repository oben **Settings → Pages** öffnen. Unter „Branch“ **main** und **/(root)** auswählen und auf **Save** klicken.
5. Nach 1–2 Minuten steht dort die Adresse, z. B. `https://deinname.github.io/ave-rechnung/`.

> Alternativ: Leg nur das leere Repository an (Schritte 1–2), und ich lade die Dateien für dich hoch.

### Weg B: Netlify Drop (am schnellsten)
1. Am PC **app.netlify.com/drop** öffnen und kostenlos registrieren.
2. Den ganzen Ordner `ave-rechnung` ins Fenster ziehen. Sofort erscheint eine Adresse wie `https://irgendwas.netlify.app`.

## 2. Aufs iPhone holen

1. Die Adresse in **Safari** öffnen (nicht in Chrome, sonst klappt die Installation nicht).
2. Unten auf das **Teilen-Symbol ⬆️** tippen. Etwas nach unten scrollen, **„Zum Home-Bildschirm“** wählen und auf **Hinzufügen** tippen.
3. Ab jetzt die App **immer über das AVE-Symbol** öffnen. Die installierte App hat ihren eigenen Speicher, getrennt von Safari. Kunden und Rechnungen, die du im Safari-Tab eingibst, siehst du in der App nicht.

Die App funktioniert auch ohne Internet. Das iPhone löscht die Daten einer Home-Bildschirm-App nicht von selbst.
Erst wenn du das AVE-Symbol löschst, sind die Daten weg. Mach deshalb trotzdem ab und zu eine **Datensicherung** (siehe unten).

## 3. So arbeitest du damit

1. Kundennamen oder Kennzeichen eintippen. Bekannte Kunden erscheinen als Vorschlag, ein Tipp darauf füllt alles aus.
2. Leistungen auswählen. Den Preis kannst du pro Rechnung direkt ändern.
3. Über **„－ Rabatt / Bonus“** fügst du eine Minus-Zeile hinzu, z. B. „Arbeitskollegen Bonus“ mit 45.
4. **Bar** oder **Überweisung** antippen.
5. **„Rechnung erstellen“** tippen. Das PDF wird erzeugt und gespeichert, und das Teilen-Menü öffnet sich.
   Dort **Outlook** wählen (falls es fehlt: in der App-Reihe ganz rechts auf **Mehr** tippen und Outlook nach vorne ziehen).
   Es öffnet sich eine neue Mail mit der PDF im Anhang. Den Empfänger tippst du ein, Outlook schlägt bekannte Kunden vor.
   Im Fenster der App kannst du die Kunden-Mail mit einem Tipp kopieren und in Outlook einfügen.
   Falls Outlook den Mail-Text nicht übernimmt: In der App auf **„Mail-Text kopieren“** tippen und in Outlook einfügen.
6. Über **„PDF speichern / drucken“** öffnet sich das Teilen-Menü nur mit der PDF. Dort kannst du **„In Dateien sichern“** (z. B. in einen Ordner „Rechnungen“ in iCloud oder OneDrive), drucken oder per AirDrop verschicken.

Alle früheren Rechnungen findest du unter 🧾. Dort kannst du sie erneut teilen, speichern oder als Vorlage nehmen.
Unter ⚙️ änderst du Leistungen, Preise, Firmendaten, Logo, Texte, die Mail-Vorlage und die Rechnungsnummer.

**Wichtig:** Exportiere ab und zu unter ⚙️ → **Datensicherung → Sichern** eine Sicherung, z. B. in OneDrive.
Wenn du die Browserdaten löschst oder das Handy wechselst, sind die Daten sonst weg.

## 4. Optional: Entwürfe direkt im Outlook-Postfach (Microsoft Graph)

> **Für dein iPhone rate ich davon ab.** Eine Web-App auf dem Home-Bildschirm öffnet die Microsoft-Anmeldung in einem separaten Safari-Fenster.
> Die Anmeldung kommt danach oft nicht in der App an. Der Teil ist eingebaut und würde im Safari-Tab oder auf Android funktionieren, aber auf dem iPhone ist das **Teilen-Menü der zuverlässigere Weg**.
> Die Schritte stehen hier nur der Vollständigkeit halber.

Damit legt die App beim Erstellen automatisch einen **Entwurf mit Empfänger, Betreff, Text und PDF** in deinem Ordner „Entwürfe“ an.
Das Teilen-Menü brauchst du dann nicht mehr. Aufwand: ca. 20–30 Minuten, einmalig, am besten am PC.

> Hinweis: Microsoft verlangt dafür inzwischen ein (kostenloses) **Azure-Konto**. Bei der Anmeldung kann nach einer Kreditkarte gefragt werden, die nur zur Prüfung dient. Kosten entstehen für diese Nutzung nicht.

1. **portal.azure.com** öffnen und mit **avedetail@outlook.de** anmelden.
   Falls Azure fragt, das kostenlose Konto einrichten.
2. Oben in der Suche **„App-Registrierungen“** eingeben und öffnen. Dann **＋ Neue Registrierung** wählen.
3. Ausfüllen:
   - **Name:** `AVE Rechnung`
   - **Unterstützte Kontotypen:** „**Nur persönliche Microsoft-Konten**“
     (falls nicht angeboten: „Konten in einem beliebigen Organisationsverzeichnis **und persönliche Microsoft-Konten**“)
   - **Umleitungs-URI:** Plattform **„Single-Page-Anwendung (SPA)“**. Als Adresse die Adresse deiner App eintragen, genau wie in der App unter ⚙️ → *Outlook-Entwurf → Weiterleitungs-URI* (z. B. `https://deinname.github.io/ave-rechnung/`, mit `/` am Ende).
4. Auf **Registrieren** klicken. Auf der Übersichtsseite die **„Anwendungs-ID (Client)“** kopieren (sieht aus wie `1a2b3c4d-…`).
5. Links **API-Berechtigungen → ＋ Berechtigung hinzufügen → Microsoft Graph → Delegierte Berechtigungen** öffnen.
   **Mail.ReadWrite** suchen, anhaken und auf **Berechtigungen hinzufügen** klicken.
6. In der App unter ⚙️ → **Outlook-Entwurf** die ID einfügen. Dann **„Bei Outlook anmelden“** tippen, mit avedetail@outlook.de anmelden und den Zugriff **akzeptieren**.
7. Fertig. Ab jetzt legt **„Rechnung erstellen“** automatisch den Entwurf an. In der Outlook-App findest du ihn unter **Entwürfe**: kurz prüfen und **Senden**.

Wenn es einmal nicht klappt (kein Netz, Anmeldung abgelaufen), zeigt die App das an. Dann nimmst du einfach **„Per Mail teilen“**.
Auf dem **iPhone** kann die Microsoft-Anmeldung in der installierten App manchmal hängen. In dem Fall bleib beim Teilen-Menü.

## 5. Updates
Wenn ich die App ändere, lädst du die geänderten Dateien wieder hoch (wie in Schritt 1.3).
Die App holt sich die neue Version beim nächsten Öffnen mit Internet. Deine Daten bleiben erhalten.
