# Rocket League Liga Discord Bot

Ein Discord-Bot fuer eine eigene Rocket-League-Liga mit:

- `/verify` zum Verbinden von Discord-User und Rocket-League-Account
- `/leaderboard` fuer die Rangliste
- `/leaderboard1s`, `/leaderboard2s`, `/leaderboard3s` fuer direkte Ranglisten je Modus
- `/que1s`, `/que2s`, `/que3s` zum Beitreten der jeweiligen Queue
- `/queleave` zum Verlassen aller Queues
- `/befehle` listet alle Bot-Befehle auf
- `/profile` fuer ein Spielerprofil
- `/reportmatch` zum Eintragen eines Ergebnisses und automatischen MMR-Update
- `/setmmr` fuer Admins zum Korrigieren oder Initialisieren von MMR

MMR, Wins und Losses werden getrennt fuer `1s`, `2s` und `3s` gespeichert. Gewinner bekommen pro Match `+10` MMR, Verlierer bekommen `-10` MMR.

Bei `/reportmatch` waehlst du den Modus:

- `1s`: `gewinner` und `verlierer`
- `2s`: zusaetzlich `gewinner2` und `verlierer2`
- `3s`: zusaetzlich `gewinner2`, `gewinner3`, `verlierer2`, `verlierer3`

## Setup

1. Installiere Node.js 20 oder neuer.
2. Fuehre im Projektordner aus:

```bash
npm install
```

3. Kopiere `.env.example` zu `.env` und trage deine Werte ein.
4. Registriere die Slash-Commands:

```bash
npm run deploy
```

5. Starte den Bot:

```bash
npm start
```

Der Bot speichert Spieler und Matches in `data/league.json`.

## Was du noch brauchst

- Einen Discord Bot Token aus dem Discord Developer Portal.
- Die Discord Application Client ID.
- Deine Server/Guild ID. Fuer mehrere Server kannst du mehrere IDs mit Komma eintragen, z.B. `DISCORD_GUILD_IDS=111,222`.
- Optional: eigene Leaderboard-Channel-IDs pro Modus, z.B. `LEADERBOARD_1S_CHANNEL_IDS=111`, `LEADERBOARD_2S_CHANNEL_IDS=222`, `LEADERBOARD_3S_CHANNEL_IDS=333`.
- Optional: eine oder mehrere Admin-Rollen-IDs fuer Match-Reports und MMR-Aenderungen, z.B. `ADMIN_ROLE_IDS=111,222`.

## Rocket-League-Tracking

Rocket League bietet keine einfache oeffentliche Match-API, mit der ein Discord-Bot automatisch jedes private Liga-Spiel auslesen kann. Deshalb ist der Bot so gebaut, dass Match-Ergebnisse sofort manuell ueber `/reportmatch` eingetragen werden koennen.

Fuer echtes automatisches Tracking gibt es drei realistische Wege:

1. **Replay-Upload/Ballchasing**: Spieler laden Replays hoch, ein Zusatzdienst liest Teams und Ergebnis aus.
2. **BakkesMod-Plugin**: Ein Spieler/Host sendet Match-Enddaten direkt an eine Bot-API.
3. **Externe Tracker-API**: Abhaengig von Plattform und Verfuegbarkeit, meistens eingeschraenkt oder nicht offiziell.

Wenn du willst, kann auf dieses Grundgeruest spaeter ein kleiner Webhook/API-Server gesetzt werden, der automatische Match-Ergebnisse annimmt.
