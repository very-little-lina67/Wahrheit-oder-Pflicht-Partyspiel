# API & WebSocket Dokumentation: Wahrheit oder Pflicht

## 1. Umgebungsvariablen (`.env`)

| Variable | Standardwert | Beschreibung |
|---|---|---|
| `PORT` | `3002` | Lokaler HTTP-/WebSocket-Port des Node.js-Dienstes |
| `NODE_ENV` | `production` | Laufzeitumgebung (`development` / `production`) |
| `CORS_ORIGIN` | `https://www.wop.omoflow.de` | Erlaubte CORS-Origins (kommagetrennt) |
| `DATABASE_PATH` | `./wop.sqlite` | Pfad zur SQLite-Datenbankdatei |
| `MASTER_EMAIL` | `christian.heinrich@omoflow.de` | Feste Superadmin-/Master-Account E-Mail |

---

## 2. WebSocket Events (Socket.io)

Der Socket.io-Namespace `/` wickelt die gesamte Echtzeit-Kommunikation ab.

### 2.1 Authentifizierung & Anwesenheit
- **`auth:identify`** (Client → Server)
  - Payload: `{ email: string, name: string }`
  - Verknüpft die Socket-ID mit der E-Mail des Nutzers, setzt den Nutzer auf `online` und benachrichtigt befreundete Sockets via `social:presence`.
- **`disconnect`** (Intern)
  - Erkennt Verbindungsabbruch, setzt ggf. Offline-Status nach kurzem Grace-Period und benachrichtigt verbundene Lobbies/Freunde.

### 2.2 Lobby & Spielbetrieb
- **`lobby:create`** (Client → Server)
  - Payload: `{ code: string, settings: object, hostPlayer: object }`
  - Antwort: `{ success: boolean, code: string, lobby: object }`
  - Erstellt Raum `lobby:<code.toLowerCase()>`, hostet den Spieler.
- **`lobby:join`** (Client → Server)
  - Payload: `{ code: string, player: object, isSpectator: boolean }`
  - Antwort: `{ success: boolean, lobby?: object, error?: string }`
  - Tritt dem Raum bei. Für reguläre Spieler wird `lobby:player_joined` / `lobby:players_updated` an den Raum gesendet; reine Zuschauer (`isSpectator: true`) bleiben vollständig unsichtbar (kein Broadcast, keine `currentLobby`-Präsenz) und erhalten direkt die Lobbydaten sowie `lobby:chat_history`.
- **`lobby:leave`** (Client → Server)
  - Payload: `{ code: string, playerName: string, isHost?: boolean, isSpectator?: boolean }`
  - Wenn ein regulärer Spieler die Lobby verlässt: Informiert den Raum (`lobby:player_left`), aktualisiert die Spielerliste (`lobby:players_updated`) und setzt `currentLobby = ""` für den Nutzer.
  - Wenn ein Zuschauer (`isSpectator: true` bzw. nur in `lobby.spectators` geführt) die Lobby verlässt: Entfernt den Zuschauer lautlos ohne `lobby:player_left`-, `lobby:players_updated`- oder Chat-Benachrichtigung.
  - Wenn der Host die Lobby verlässt: Schließt die gesamte Lobby sofort mit dem Event `lobby:closed` für alle verbleibenden Teilnehmer, entfernt die Lobby aus dem Arbeitsspeicher und SQLite und setzt `currentLobby` aller Beteiligten zurück.
- **`lobby:closed`** (Server → Room)
  - Payload: `{ code: string, reason: string, message: string }`
  - Benachrichtigt alle Mitspieler, dass der Host die Lobby verlassen hat oder die Lobby beendet wurde; Clients bereinigen ihren Zustand und kehren zur Spielauswahl zurück.
- **`lobby:data`** (Client → Server → Room, optional mit Ack-Callback)
  - Payload: `{ code: string, data: object, targetEmail?: string }`
  - Optionale Bestätigung (`ack`): `{ ok: boolean, id?: string | null, error?: string }` – dient u. a. dem In-Game-Chat als sofortige Zustellbestätigung (`⏳` → `✓` / `⚠️`).
  - Sendet Spielaktionen (z. B. `SUBMIT_CHOICE`, `SPIN_WHEEL`, `UPDATE_PLAYERS`, `CHAT_MSG`, `PRIVATE_MSG`, `JOKER_ACTION`) latenzfrei an alle Mitspieler oder zielgerichtet an einen bestimmten Spieler.
- **`lobby:state_sync`** (Host → Server → Room)
  - Payload: `{ code: string, state: object }`
  - Persistiert den Zustand (Lobby-Einstellungen, Spielerliste, aktueller Turn) im Arbeitsspeicher und asynchron in SQLite.
- **`lobby:kick`** (Host/Admin → Server)
  - Payload: `{ code: string, targetName: string }`
  - Kickt den Spieler aus dem Raum.

### 2.3 Freunde & Einladungen
- **`social:invite_player`** (Client → Server)
  - Payload: `{ toEmail: string, lobbyCode: string, fromName: string }`
  - Erzeugt Invite-Eintrag in DB und sendet `social:invite_received` sofort per WebSocket an den Empfänger, falls online.
- **`social:friend_request`** (Client → Server)
  - Payload: `{ toEmail: string }`
  - Sendet Freundschaftsanfrage; benachrichtigt Ziel-Socket via `social:friend_request_received`.
- **`social:friend_accept`** (Client → Server)
  - Payload: `{ reqId: number, friendEmail: string }`
  - Bestätigt Anfrage, aktualisiert Freundesliste bei beiden Spielern in Echtzeit.
- **`social:friend_decline`** (Client → Server)
  - Payload: `{ reqId: number }`

### 2.4 Direktnachrichten (1-on-1 Chat)
- **`dm:send`** (Client → Server)
  - Payload: `{ toEmail: string, text: string }`
  - Speichert die Nachricht in `direct_messages`, sendet Bestätigung an Absender und `dm:incoming` in Echtzeit an den Empfänger.
- **`dm:mark_read`** (Client → Server)
  - Payload: `{ withEmail: string }`
  - Markiert eingehende Nachrichten als gelesen.

---

## 3. REST API Endpunkte

Alle REST-Endpunkte laufen unter dem Präfix `/api`.

### 3.1 Authentifizierung & Benutzer
- **`POST /api/auth/register`**
  - Body: `{ email, username, password }` (bzw. `{ email, username, passHash }`)
  - Legt neuen Account an (Passwort-Hash via SHA-256 / PBKDF2, HTTP `201`). Existiert bereits ein **unverifiziertes**, nicht gesperrtes Konto (`emailVerified = 0`), wird die Registrierung mit HTTP `200` (`resumed: true, needsVerification: true`) fortgesetzt und ein frischer Bestätigungscode per E-Mail versendet. Bereits verifizierte Konten liefern HTTP `409`, gesperrte Konten HTTP `403`.
- **`POST /api/auth/login`**
  - Body: `{ email, password }`
  - Validiert Zugangsdaten, migriert ggf. alte Klartext-Passwörter.
- **`POST /api/auth/change-password`**
  - Body: `{ email, currentPasswordHash, newPasswordHash }`
  - Prüft den aktuellen SHA-256 Passwort-Hash gegen `users.passHash`, lehnt identische oder ungültige Hashes ab und speichert den neuen Passwort-Hash in SQLite.
- **`POST /api/auth/forgot-password`**
  - Body: `{ email, lang? }`
  - Rate-limitiert (max. 1 Anfrage / 60s pro E-Mail, max. 5 Anfragen / 15 Min. pro IP). Sendet einen 6-stelligen Reset-Code (15 Min. gültig, SHA-256 gehasht gespeichert) per E-Mail, sofern das Konto existiert und nicht gesperrt ist. Unbekannte E-Mail-Adressen erhalten eine generische `200`-Antwort (Anti-Enumeration).
- **`POST /api/auth/reset-password`**
  - Body: `{ email, code, newPasswordHash }`
  - Prüft den 6-stelligen Code per `timingSafeEqual` gegen `users.resetCode` (SHA-256), prüft Ablaufzeit und Fehlversuchs-Limit (max. 5 Fehlversuche), aktualisiert `passHash` in SQLite, leert Reset-Metadaten und markiert `emailVerified = 1`.
- **`GET /api/user/profile?email=:email`**
  - Liefert Profildaten (XP, Coins, Badges, Items, Themes, Stats).
- **`PUT /api/user/profile`**
  - Aktualisiert Nutzerdaten (Fortschritt, gekaufte Items, etc.) eines bestehenden Kontos und gibt das bereinigte Benutzerobjekt zurück. Existiert das Konto nicht (z. B. nach Admin-Löschung), antwortet der Endpunkt mit HTTP `404` ohne automatische Neuanlage.
- **`GET /api/users/online`**
  - Liefert Liste der aktuell via WebSocket verbundenen Nutzer.
- **`GET /api/users/search?q=:query`**
  - Sucht Spieler nach Name oder E-Mail.

### 3.2 Soziales & Chat
- **`GET /api/social/friends?email=:email`**
  - Ruft Freundesliste mit Online-Status ab.
- **`GET /api/social/requests?email=:email`**
  - Ruft offene Freundschaftsanfragen ab.
- **`GET /api/social/invites?email=:email`**
  - Ruft aktive Spieleinladungen ab.
- **`DELETE /api/social/invite/:id`**
  - Löscht eine Einladung.
- **`GET /api/dm/history?me=:myEmail&other=:otherEmail`**
  - Lädt den Chat-Verlauf zwischen zwei Spielern.
- **`GET /api/dm/unread-count?email=:email`**
  - Anzahl ungelesener Direktnachrichten.

### 3.3 Administration & Feedback
- **`POST /api/feedback`**
  - Speichert Bug-Reports & Feedback mit erweiterter Fehlertelemetrie.
  - **Payload:** `{ email, name, type, text, errorCode, analysis, meta, author }`
  - **Meta-Objekt:** Enthält automatisch erfasste Konsolenfehler (`consoleErrors`), HTTP-/Netzwerkfehler (`clientServerErrors`), Laufzeitfehler (`runtimeErrors`) sowie serverseitig korrelierte 4xx/5xx-Fehler (`serverErrors`).
- **`GET /api/admin/users`** (Nur Admin / Master)
  - Ruft vollständige Nutzerliste inkl. Verifizierungsstatus (`emailVerified`) ab. Gibt aus Datenschutzgründen **keine** IP-Adressen oder IP-Hashes (`lastIp` / `ipHistory` werden nicht zurückgegeben) zurück, sondern ausschließlich `hasIp` sowie Hinweise auf Konten mit identischer IP (`sameIpAccounts`, `sameIpCount`, `sameIpLabel`).
- **`PUT /api/admin/user/role`** (Nur Admin / Master)
  - Ändert die Rolle eines Nutzers.
- **`DELETE /api/admin/user`** (Admin / Master / Eigenes Konto)
  - Löscht ein Benutzerkonto dauerhaft und kaskadierend aus allen Tabellen (`users`, `friends`, `friend_requests`, `direct_messages`, `invites`, `feedback`, `push_subscriptions`, `lobbies`, `user_ip_history`).
  - Unterstützt Parameter sowohl über den JSON-Body (`{ requester, email }`) als auch über URL-Query-Parameter (`?requester=...&email=...`).
  - **Berechtigungslogik:**
    - **Feste Master-Accounts:** Können niemals gelöscht werden (Schutz gegen versehentlichen Ausschluss).
    - **Eigenes Konto (`requester === email`):** Jeder authentifizierte Nutzer kann sein eigenes Konto eigenständig löschen.
    - **Master (`isMasterEmail` oder `role === 'master'`):** Darf alle Konten löschen (Nutzer, Moderatoren, Admins, andere Master).
    - **Admin (`role === 'admin'`):** Darf reguläre Nutzer und Moderatoren löschen (jedoch keine anderen Admins oder Master-Accounts).
  - Trennt alle aktiven WebSocket-Verbindungen des gelöschten Nutzers sofort mit dem Event `auth:deleted` und aktualisiert den Präsenzstatus im Netzwerk.
- **`GET /api/admin/feedback`** (Nur Admin / Master)
  - Liest alle Feedback-Einträge.
- **`DELETE /api/admin/feedback/:id`** (Nur Admin / Master)
  - Löscht Feedback-Eintrag.

### 3.4 System
- **`GET /api/health`**
  - Statusprüfung für Monitoring, Nginx und System-Healthchecks.

