# RESNOVA - Piattaforma Gestione Perizie B2B

## Overview

RESNOVA is a professional B2B platform designed for the management and processing of appraisals and assessments. It features multi-role authentication, a Kanban workflow visualization, and comprehensive data management. The platform aims to streamline the appraisal process for businesses, offering robust tools for both appraisers and leasing entities.

**Key Capabilities:**
- Multi-role authentication (Appraiser/Company and Leasing Entity)
- Kanban workflow for appraisal status tracking
- Comprehensive data management for appraisals
- Secure API endpoints with Zod validation
- Integrated chat system for real-time communication
- PDF generation for completed appraisals
- Email notification system for key events

**Business Vision:** To provide a leading, efficient, and secure platform for appraisal management in the B2B sector, enhancing operational efficiency and data integrity for all stakeholders.

## User Preferences

I prefer simple language and clear, concise explanations. I want iterative development with frequent, small updates. Please ask for my approval before implementing any major changes or architectural shifts. Ensure the agent focuses on high-level features and design patterns rather than getting bogged down in minor implementation details, unless specifically requested. Do not make changes to the `design_guidelines.md` file.

## System Architecture

**Branding & UI/UX:**
- **Primary Colors:** Navy blue (#1a2b4a) and Gold (#FFB800) for a premium B2B aesthetic.
- **Design System:** Material Design 3 principles adapted for B2B, utilizing shadcn/ui components with custom variants.
- **Typography:** Inter for UI elements, JetBrains Mono for technical data.
- **Interaction Design:** Subtle hover and active elevation effects, smooth transitions.
- **Dark Mode:** Full dark mode support via ThemeProvider.

**Technical Implementations:**
- **Frontend:** React with Vite for a fast and reactive user interface.
- **Backend:** Express.js with TypeScript for a robust and scalable API.
- **Database:** PostgreSQL for reliable data storage, managed with drizzle-orm.
- **Authentication:** Session-based authentication using Passport.js with a local strategy, scrypt for password hashing, and express-session with a PostgreSQL store.
- **Authorization:** Role-Based Access Control (RBAC) implemented across both API and UI, distinguishing between 'perito' (appraiser/company) and 'leasing' (leasing entity) roles.
- **Validation:** Zod for comprehensive schema validation on all API endpoints.
- **Workflow:** Kanban board visualization for appraisal statuses: "In Attesa", "In Lavorazione", "Completata".
- **Real-time Communication:** Integrated chat system for perizie in the 'in_lavorazione' status, with cross-party email notifications.
- **PDF Generation:** Utilizes PDFKit for generating detailed appraisal PDFs.

**Feature Specifications:**
- **User Roles:**
    - **Perito/Azienda ('perito'):** Full access to Kanban (4 columns), can create/modify status of all appraisals, view all appraisals, export all data.
    - **Ente Leasing ('leasing'):** Limited Kanban view (2 columns), can create appraisal requests, view only their own appraisals, export their own data.
- **Appraisal Management:** 
    - Creation, status updates, detailed editing (for 'perito' role), and deletion
    - Automatic date tracking: dataAccettazione (set when status → "in_lavorazione"), dataConclusione (set when status → "completata")
    - Enhanced perizia detail page with organized sections:
        - "Note in Evidenza": Prezzo Congruo, Dichiarazione Regolare, Bene Assemblato Costruttore Non Conosciuto
        - "Note da Attenzionare": Stato Conformità (with visual indicators: ✅ Conforme, ⚠ Non Conforme Lieve, ✖ Non Conforme Grave), Note field
    - Date display in perizia header (dataAccettazione, dataConclusione shown with DESK/Remarketing badges)
- **Chat System:** Secure, role-aware messaging with email notifications.
- **Reporting:** PDF download for completed appraisals.
- **Security:** Extensive Zod validation, password hashing, RBAC, input sanitization, and case-insensitive search.
- **Authentication:** Admin-controlled creation of 'leasing' user credentials; public registration is disabled.

## External Dependencies

- **PostgreSQL:** Primary database for all application data.
- **Passport.js:** Authentication middleware for Node.js.
- **scrypt:** Used for secure password hashing.
- **express-session:** Session management for Express.js.
- **drizzle-orm:** TypeScript ORM for PostgreSQL.
- **Tailwind CSS:** Utility-first CSS framework for styling.
- **shadcn/ui:** Component library for building UI.
- **Zod:** TypeScript-first schema declaration and validation library.
- **Resend:** Email API for transactional email notifications (e.g., appraisal completion, new requests, chat messages).
- **PDFKit:** Library for PDF generation.