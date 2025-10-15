# RESNOVA - Piattaforma Gestione Perizie B2B

## Panoramica Progetto

RESNOVA è una piattaforma professionale B2B per la gestione e il processing di perizie (appraisals/assessments) con autenticazione multi-ruolo, visualizzazione workflow Kanban, e gestione dati completa.

**Tecnologie:** React + TypeScript, Express.js, PostgreSQL, Tailwind CSS, shadcn/ui

**Branding:** Navy blue (#1a2b4a) e gold (#FFB800) - design premium Material Design 3 adattato per B2B

## Credenziali Demo

- **Utente Interno (Admin):** username: `admin` / password: `admin`
- **Cliente:** username: `client` / password: `client`

## Architettura

### Database (PostgreSQL)
- **users**: id, username (unique), password (hashed con scrypt), fullName, role ('internal'/'client')
- **perizie**: id, contratto (unique), societa, richiedente, dataRichiesta, tipo ('desk'/'full'), categoria ('new_business'/'remarketing'), status ('in_attesa'/'accettazione'/'in_lavorazione'/'completata'), importo, createdBy, plus campi opzionali per perizie FULL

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

### Utenti Interni (role: 'internal')
- Vedono **4 colonne Kanban**: In Attesa → Accettazione → In Lavorazione → Completata
- Possono **creare** nuove perizie
- Possono **modificare status** perizie
- Vedono **tutte le perizie** (indipendentemente dal creatore)
- Accesso export dati

### Clienti (role: 'client')
- Vedono **2 colonne Kanban**: In Lavorazione → Completata
- **NON possono creare** perizie (solo visualizzazione)
- **NON possono modificare** status
- Vedono **solo le proprie perizie** (dove sono createdBy)
- Accesso export dati (solo proprie perizie)

## API Endpoints (Con Validazione Zod)

### Autenticazione
- `POST /api/register` - Registrazione (username 3-50 chars, password min 6 chars, role forzato a 'client')
- `POST /api/login` - Login con validazione credenziali
- `POST /api/logout` - Logout e distruzione sessione
- `GET /api/user` - Recupera utente corrente

### Perizie
- `GET /api/perizie` - Lista perizie con filtri (role-aware)
- `POST /api/perizie` - Crea perizia (solo internal, validazione completa)
- `PATCH /api/perizie/:id/status` - Aggiorna status (solo internal, enum validation)
- `DELETE /api/perizie/:id` - Elimina perizia (solo internal)

## Sicurezza

✅ **Validazione Zod completa** su tutti gli endpoint mutating
✅ **No privilege escalation**: registrazione pubblica crea sempre role='client'
✅ **Password hashing** con scrypt + random salt
✅ **Session-based auth** con express-session + PostgreSQL store
✅ **Role-based access control** su API e UI
✅ **Input sanitization** e validazione rigorosa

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

## Modifiche Recenti (Ultima Sessione)

1. **Security Fixes**: Aggiunta validazione Zod completa su `/api/register`, `/api/login`, `/api/perizie`, `/api/perizie/:id/status`
2. **Privilege Escalation Fix**: Registrazione forza sempre role='client'
3. **Testing**: E2E completo con successo per tutti i flussi utente
4. **Architect Review**: Approvato senza vulnerabilità di sicurezza

## Note per Future Sessioni

- Il database PostgreSQL è già configurato e contiene dati demo
- L'applicazione è production-ready e testata
- Per nuove feature, seguire pattern schema-first: definire schema → API → UI
- Mantenere validazione Zod su tutti gli endpoint mutating
- Demo users sono hardcoded in DatabaseStorage per testing rapido
