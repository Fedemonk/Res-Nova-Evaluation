# RESNOVA - Piattaforma Gestione Perizie B2B

## Panoramica Progetto

RESNOVA è una piattaforma professionale B2B per la gestione e il processing di perizie (appraisals/assessments) con autenticazione multi-ruolo, visualizzazione workflow Kanban, e gestione dati completa.

**Tecnologie:** React + TypeScript, Express.js, PostgreSQL, Tailwind CSS, shadcn/ui

**Branding:** Navy blue (#1a2b4a) e gold (#FFB800) - design premium Material Design 3 adattato per B2B

## Credenziali Demo

- **Perito/Azienda (Gestione Completa):** username: `admin` / password: `admin`
- **Ente Leasing (Richieste):** username: `client` / password: `client`

## Architettura

### Database (PostgreSQL)
- **users**: id, username (unique), password (hashed con scrypt), fullName, role ('perito'/'leasing')
- **perizie**: id, contratto (unique), societa, richiedente, dataRichiesta, tipo ('desk'/'full'), categoria ('new_business'/'remarketing'), status ('in_attesa'/'accettazione'/'in_lavorazione'/'completata'), importo, createdBy, emailNotifica (opzionale), plus campi opzionali per perizie FULL

### Backend (Express + TypeScript)
- **server/auth.ts**: Autenticazione Passport con local strategy, hashing password con scrypt
- **server/routes.ts**: API REST con validazione Zod completa
- **server/storage.ts**: Interfaccia storage (MemStorage in-memory o DatabaseStorage PostgreSQL)
- **server/db.ts**: Connessione PostgreSQL con drizzle-orm

### Frontend (React + Vite)
- **AuthPage**: Login/registrazione con logo RESNOVA, layout a due colonne
- **HomePage/Dashboard**: Kanban board a 3-4 colonne con filtri avanzati
- **KanbanBoard**: Visualizzazione workflow perizie per status
- **NewPeriziaDialog**: Form completo per creazione perizie (varianti DESK/FULL)
- **PeriziaTile**: Card perizia con badge tipo/categoria, azioni contestuali
- **FilterBar**: Ricerca e filtri avanzati (società, richiedente, date range)
- **UserMenu**: Profilo utente con logout

## Controllo Accessi (Role-Based)

### Periti/Azienda (role: 'perito')
- Vedono **4 colonne Kanban**: In Attesa → Accettazione → In Lavorazione → Completata
- Possono **creare** nuove perizie
- Possono **modificare status** perizie (workflow completo)
- Vedono **tutte le perizie** (indipendentemente dal creatore)
- Accesso export dati completo

### Enti Leasing (role: 'leasing')
- Vedono **2 colonne Kanban**: In Lavorazione → Completata
- Possono **creare** richieste perizie (con dati e documentazione)
- **NON possono modificare** status (solo visualizzazione stato)
- Vedono **solo le proprie perizie** (dove sono createdBy)
- Accesso export dati (solo proprie perizie)

## API Endpoints (Con Validazione Zod)

### Autenticazione
- `POST /api/register` - Registrazione (username 3-50 chars, password min 6 chars, role forzato a 'leasing')
- `POST /api/login` - Login con validazione credenziali
- `POST /api/logout` - Logout e distruzione sessione
- `GET /api/user` - Recupera utente corrente

### Perizie
- `GET /api/perizie` - Lista perizie con filtri (role-aware, case-insensitive search)
- `POST /api/perizie` - Crea perizia (perito e leasing, validazione completa)
- `PATCH /api/perizie/:id/status` - Aggiorna status (solo perito, enum validation)
- `PATCH /api/perizie/:id` - Aggiorna dettagli perizia (solo perito, solo in_lavorazione)
- `DELETE /api/perizie/:id` - Elimina perizia (solo perito)
- `GET /api/perizie/:id/pdf` - Download PDF perizia (auth required, solo completate)

### Chat/Messaggi
- `GET /api/perizie/:id/messages` - Recupera messaggi perizia (perito O creatore, solo in_lavorazione)
- `POST /api/perizie/:id/messages` - Invia messaggio (perito O creatore, solo in_lavorazione, trigger email)

## Sicurezza

✅ **Validazione Zod completa** su tutti gli endpoint mutating
✅ **No privilege escalation**: registrazione pubblica crea sempre role='leasing'
✅ **Password hashing** con scrypt + random salt
✅ **Session-based auth** con express-session + PostgreSQL store
✅ **Role-based access control** su API e UI
✅ **Input sanitization** e validazione rigorosa
✅ **Case-insensitive search** con PostgreSQL ilike per società/contratto/richiedente

## Design System

### Colori (index.css)
- **Primary**: Navy blue (220 85% 25%) - branding RESNOVA
- **Gold/Accent**: Gold (45 95% 55%) - premium features
- **Muted**: Grigi per gerarchie informazione

### Interazioni
- `hover-elevate` - Elevazione subtle su hover
- `active-elevate-2` - Elevazione marcata su press
- Transizioni smooth per tutti gli stati

### Componenti
- Shadcn/ui components con varianti personalizzate
- Font: Inter (UI), JetBrains Mono (dati tecnici: contratti, ID)
- Dark mode completo con ThemeProvider

## Workflow Sviluppo

```bash
# Start development server (già configurato)
npm run dev  # Express backend + Vite frontend su porta 5000

# Database
npm run db:push  # Sync schema con database
npm run db:studio  # Drizzle Studio UI per DB

# Seed database (in server/storage.ts)
# Demo users e sample perizie sono già seeded automaticamente
```

## File Chiave

- `shared/schema.ts` - Schema Drizzle + Zod validation schemas
- `server/routes.ts` - API endpoints con autenticazione
- `server/auth.ts` - Passport configuration e password hashing
- `client/src/pages/home-page.tsx` - Dashboard principale
- `client/src/components/kanban-board.tsx` - Kanban visualization
- `client/src/components/new-perizia-dialog.tsx` - Form creazione perizie
- `design_guidelines.md` - Linee guida design visuale

## Testing

✅ E2E testing completo con Playwright
- Autenticazione (admin/client)
- Kanban board visualization
- Creazione perizie con validazione
- Filtri e ricerca
- Cambio status
- Role-based access control
- Registrazione con security validation

## Modifiche Recenti (Ottobre 2025)

### Workflow Ristrutturazione & UI Dettaglio Perizie
1. **Workflow 3-State (BREAKING CHANGE)**:
   - Rimosso status 'accettazione', ora: `in_attesa` → `in_lavorazione` → `completata`
   - Perito vede colonne: "Accettazione" (in_attesa), "In Lavorazione", "Completata"
   - Leasing vede colonne: "In attesa" (in_attesa), "In lavorazione", "Completata"

2. **Pagina Dettaglio Perizia** (`/perizie/:id`):
   - Form completo con tutti i campi PDF: descrizione sintetica, classificazione, valutazioni, tabelle depreciation (JSON), dati sopralluogo (FULL)
   - Accessibile solo per periti con perizie in status `in_lavorazione`
   - Link "Modifica Dettagli" su card perizia

3. **Endpoint PATCH /api/perizie/:id**:
   - Update completo dettagli perizia (perito only)
   - Validazione Zod con whitelist campi editabili (esclusi: status, createdBy, id, timestamps)

### Type Safety & Validation Fixes
4. **z.preprocess per Date Fields** (shared/schema.ts, server/routes.ts):
   - Tutti i timestamp (dataRichiesta, dataConclusione, dataSopralluogo) con preprocessing
   - Empty strings convertite a null/undefined PRIMA della validazione
   - Malformed dates rejected con 400 error
   - Explicit null supportato per clearing date opzionali

5. **Decimal Precision Preservation**:
   - insertPeriziaSchema: Campi decimal (importo, prezzoCongruo, valoreCommerciante, valoreUtilizzatore) come `z.string()`
   - updatePeriziaSchema: Allineato - decimal come stringhe (no float conversion, no precision loss)
   - Integer fields (scoreOperazione, annoCostruzione): `z.coerce.number().int()`

6. **E2E Testing**: Workflow completo testato con Playwright - Leasing crea → Perito accetta → Compila dettagli → Completa

7. **Architect Review**: Tutti i fix approvati - no security issues, type safety garantita

### PDF Generation & Email Notifications (Ottobre 2025)

8. **Tabelle Deprezzamento UI**:
   - Rinominato da "Tabelle Depreciation" a "Tabelle deprezzamento"
   - Visualizzazione come tabelle HTML formattate con celle editabili
   - Input numerici per anno1-anno5 con placeholder values
   - Conversione automatica a/da JSON per storage database

9. **Auto-redirect dopo Save**:
   - Dopo salvataggio perizia, redirect automatico a dashboard dopo 800ms
   - Migliora UX evitando click manuale su "Torna indietro"

10. **PDF Download Feature**:
    - **Endpoint**: `GET /api/perizie/:id/pdf` (require auth)
    - **Requisiti**: Solo perizie con status "completata"
    - **Generazione PDF**: PDFKit con layout completo (header RESNOVA, sezioni, tabelle deprezzamento)
    - **UI Perito**: Dropdown menu "Scarica PDF" (asChild button pattern)
    - **UI Leasing**: Button dedicato "Scarica PDF" (solo proprie perizie)
    - File scaricato: `perizia_{contratto}.pdf`

11. **Email Notification System**:
    - **Integrazione Resend**: Configurata per invio email transazionali
    - **Trigger**: Automatico quando perizia passa a status "completata"
    - **Condizione**: Solo se campo `emailNotifica` è valorizzato
    - **Template**: Email HTML con info contratto/società e link accesso piattaforma
    - **Error Handling**: Email failure non blocca workflow (logged only)
    - File: `server/resend-client.ts` con `getUncachableResendClient()`

12. **E2E Testing PDF & Email**:
    - Test Playwright completo workflow: accetta → modifica dettagli → completa → download PDF
    - Verificato per entrambi i ruoli (perito e leasing)
    - Network requests 200 OK per PDF endpoint

### Schema & Labels Update (Ottobre 2025)

13. **Rinomina Campi e Sezioni**:
    - **scoreOperazione → classificazione**: Campo rinominato (integer 1-10)
    - **"Descrizione Sintetica" → "Descrizione"**: Label semplificato
    - **"Classificazione" → "Sintesi"**: Sezione rinominata per chiarezza
    - Database migration: ALTER TABLE con rename column

14. **Nuovi Campi Valutazione**:
    - **impattoAmbientale**: Dropdown SI/NO (text enum)
    - **ddcRegolare**: Dropdown SI/NO/NON PERTINENTE (text enum, aggiunto in sezione Sintesi)
    - Schema: `shared/schema.ts` con z.enum validation
    - UI: Select components con validazione form

15. **Email Notifica Perito (Nuove Richieste)**:
    - **Trigger**: Automatico quando perizia creata (POST /api/perizie)
    - **Destinatario**: PERITO_EMAIL environment variable
    - **Contenuto**: Contratto, società, richiedente, note (opzionale)
    - **Funzione**: `sendNuovaRichiestaEmail()` in server/resend-client.ts
    - **Error Handling**: Graceful logging, non blocca creazione perizia

16. **PDF & UI Alignment**:
    - PDF labels aggiornati: "DESCRIZIONE", "SINTESI", "Classificazione"
    - PDF include: DDC Regolare, Impatto Ambientale
    - UI dettaglio perizia: 2x2 grid per sezione Sintesi (include DDC Regolare)
    - E2E test: creazione, modifica, download PDF verificati

### Chat Feature Integration (Ottobre 2025)

17. **Sistema Messaggistica Realtime**:
    - **Database**: Tabella `messages` (id, periziaId, senderId, message, createdAt)
    - **API Endpoints**:
      - `GET /api/perizie/:id/messages` - Recupera messaggi (auth + ownership check)
      - `POST /api/perizie/:id/messages` - Invia messaggio (auth + status validation)
    - **Sicurezza**: Solo perito O creatore perizia possono accedere alla chat
    - **Status Guard**: Chat disponibile solo per perizie in `in_lavorazione`

18. **ChatDialog Component**:
    - UI completa con ScrollArea, auto-scroll a ultimo messaggio
    - Messaggi allineati: sender a destra (primary bg), ricevuti a sinistra (muted bg)
    - Timestamp italiano (dd MMM HH:mm)
    - Input con supporto Enter key per invio rapido
    - Props: periziaId, open, onOpenChange, currentUser

19. **Dropdown Menu Access**:
    - Visibile per entrambi i ruoli quando perizia è in_lavorazione O completata
    - Perito: "Visualizza Dettagli", "Finestra di dialogo", "Scarica PDF"
    - Leasing: "Finestra di dialogo", "Scarica PDF"
    - Menu item data-testid="menu-chat" per testing

20. **Email Notifications Chat**:
    - **Trigger**: Automatico quando messaggio inviato
    - **Logic**: 
      - Perito invia → notifica Leasing (emailNotifica se presente)
      - Leasing invia → notifica Perito (PERITO_EMAIL env var)
    - **Template**: Include sender name, contratto, preview messaggio (max 200 chars)
    - **Error Handling**: Graceful, non blocca invio messaggio

21. **E2E Testing Chat**:
    - Workflow completo: Leasing crea → Perito accetta → Chat bidirezionale
    - Verificato: autorizzazione, status guard, UI alignment, email trigger
    - Test data IDs: dialog-chat, input-message, button-send-message, message-{id}

## Note per Future Sessioni

- **Type Safety Pattern**: Usare `z.preprocess` per date fields, `z.string()` per decimal, `z.coerce.number().int()` per integer, `z.enum()` per dropdown
- **Workflow**: 3 stati (in_attesa, in_lavorazione, completata) - status allineato a requisiti PDF
- **Edit Perizie**: Solo periti possono editare dettagli, solo perizie in_lavorazione
- **PDF Download**: Solo perizie completate, auth required, endpoint `/api/perizie/:id/pdf`
- **Email Sistema**:
  - Completamento perizia: inviata a emailNotifica (se presente)
  - Nuova richiesta: inviata a PERITO_EMAIL (env var richiesta)
  - Chat messaggio: Perito→Leasing (emailNotifica), Leasing→Perito (PERITO_EMAIL)
- **Nuovi Campi**: classificazione (1-10), impattoAmbientale (SI/NO), ddcRegolare (SI/NO/NON PERTINENTE)
- **Chat Feature**: Messaggistica realtime per perizie in_lavorazione, auth + ownership check su API, email notifiche cross-party
- Demo users: admin/admin (perito), client/client (leasing)
- **TODO Futuri**: Export Excel con dettagli completi, admin UI per email failures, multi-perito email routing
