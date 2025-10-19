import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, decimal, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table with role support (perito/leasing)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("leasing"), // 'perito' (azienda che evade) or 'leasing' (ente leasing)
  fullName: text("full_name"),
  societa: text("societa"), // Azienda/ente di appartenenza per utenti leasing
});

export const insertUserSchema = createInsertSchema(users, {
  password: z.string().min(6),
  role: z.enum(["admin", "valutatore", "leasing"]).default("valutatore"),
  societa: z.string().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Perizie (Appraisals) table
export const perizie = pgTable("perizie", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contratto: text("contratto").notNull(),
  societa: text("societa").notNull(),
  richiedente: text("richiedente").notNull(),
  emailNotifica: text("email_notifica"), // Optional email for completion notifications
  dataRichiesta: timestamp("data_richiesta").notNull().defaultNow(),
  dataAccettazione: timestamp("data_accettazione"), // Set when status changes to 'in_lavorazione'
  dataConclusione: timestamp("data_conclusione"), // Set when status changes to 'completata'
  
  // Asset details
  conduttore: text("conduttore"),
  fornitore: text("fornitore"),
  importo: decimal("importo", { precision: 12, scale: 2 }),
  
  // Perizia type and category
  tipo: text("tipo").notNull(), // 'desk' or 'full'
  categoria: text("categoria").notNull(), // 'new_business' or 'remarketing'
  
  // Status workflow
  status: text("status").notNull().default("in_attesa"), // 'in_attesa', 'in_lavorazione', 'completata'
  
  // Asset description
  descrizione: text("descrizione"),
  marca: text("marca"),
  modello: text("modello"),
  matricola: text("matricola"),
  annoCostruzione: integer("anno_costruzione"),
  statoNuovoUsato: text("stato_nuovo_usato"), // 'N' or 'U'
  
  // Analysis fields
  tipologia: text("tipologia"), // 'strumentale', etc.
  difficoltaAsporto: text("difficolta_asporto"),
  ricezione_mercato: text("ricezione_mercato"),
  
  // Long text fields
  descrizioneCespite: text("descrizione_cespite"),
  noteRicollocamento: text("note_ricollocamento"),
  noteAdempimenti: text("note_adempimenti"),
  noteAttenzionare: text("note_attenzionare"),
  
  // Note in evidenza
  dichiarazioneRegolare: text("dichiarazione_regolare"),
  beneAssemblatoCostruttoreNonConosciuto: text("bene_assemblato_costruttore_non_conosciuto"),
  
  // Stato conformità (per note da attenzionare)
  statoConformita: text("stato_conformita"), // 'conforme', 'non_conforme_lieve', 'non_conforme_grave'
  
  // Valuation fields
  valoreCongruo: text("valore_congruo"), // 'congruo', 'non_congruo'
  prezzoCongruo: decimal("prezzo_congruo", { precision: 12, scale: 2 }),
  valoreCommerciante: decimal("valore_commerciante", { precision: 12, scale: 2 }),
  valoreUtilizzatore: decimal("valore_utilizzatore", { precision: 12, scale: 2 }),
  classificazione: integer("classificazione"), // Renamed from scoreOperazione
  impattoAmbientale: text("impatto_ambientale"), // 'SI' or 'NO'
  ddcRegolare: text("ddc_regolare"), // 'SI', 'NO', or 'NON PERTINENTE'
  
  // Depreciation tables (stored as JSON)
  depreciazioneUtilizzatore: jsonb("depreciazione_utilizzatore"), // {anno1: 14, anno2: 9, ...}
  depreciazioneCommerciante: jsonb("depreciazione_commerciante"),
  
  // FULL perizia specific - sopralluogo data
  dataSopralluogo: timestamp("data_sopralluogo"),
  societaSopralluogo: text("societa_sopralluogo"),
  indirizzoSopralluogo: text("indirizzo_sopralluogo"),
  referenteSopralluogo: text("referente_sopralluogo"),
  descrizioneSopralluogo: text("descrizione_sopralluogo"),
  
  // Documentation (array of document types)
  documentazione: jsonb("documentazione"), // ['dichiarazione_conformita', 'conferma_ordine', 'offerta']
  note: text("note"),
  
  // Attachments (uploaded files per document type)
  allegati: jsonb("allegati"), // { ddc: [{fileName, contentType, base64}], fattura: [...], ... }
  
  // Metadata
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertPeriziaSchema = createInsertSchema(perizie).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  // Date fields - preprocess empty strings to null/undefined, then validate
  dataRichiesta: z.preprocess(
    (val) => (val === "" || val === undefined) ? undefined : val,
    z.coerce.date().optional()
  ),
  dataAccettazione: z.preprocess(
    (val) => (val === "" || val === null || val === undefined) ? null : val,
    z.union([z.coerce.date(), z.null()]).optional()
  ),
  dataConclusione: z.preprocess(
    (val) => (val === "" || val === null || val === undefined) ? null : val,
    z.union([z.coerce.date(), z.null()]).optional()
  ),
  dataSopralluogo: z.preprocess(
    (val) => (val === "" || val === null || val === undefined) ? null : val,
    z.union([z.coerce.date(), z.null()]).optional()
  ),
  
  // Integer fields - safe to coerce to number
  classificazione: z.coerce.number().int().optional().nullable(), // Renamed from scoreOperazione
  annoCostruzione: z.coerce.number().int().optional().nullable(),
  
  // Enum fields for new dropdown values
  impattoAmbientale: z.enum(["SI", "NO"]).optional().nullable(),
  ddcRegolare: z.enum(["SI", "NO", "NON PERTINENTE"]).optional().nullable(),
  statoConformita: z.enum(["conforme", "non_conforme_lieve", "non_conforme_grave"]).optional().nullable(),
  
  // Decimal fields - normalize empty string to null to avoid DB errors
  importo: z.preprocess(
    (val) => (val === "" || val === undefined) ? null : val,
    z.string().optional().nullable()
  ),
  prezzoCongruo: z.preprocess(
    (val) => (val === "" || val === undefined) ? null : val,
    z.string().optional().nullable()
  ),
  valoreCommerciante: z.preprocess(
    (val) => (val === "" || val === undefined) ? null : val,
    z.string().optional().nullable()
  ),
  valoreUtilizzatore: z.preprocess(
    (val) => (val === "" || val === undefined) ? null : val,
    z.string().optional().nullable()
  ),
  
  // Email - normalize empty string to null
  emailNotifica: z.preprocess(
    (val) => (val === "" || val === undefined) ? null : val,
    z.string().email().optional().nullable()
  ),
  
  // Attachments shape (optional)
  allegati: z.record(
    z.string(),
    z.array(
      z.object({
        fileName: z.string(),
        contentType: z.string(),
        base64: z.string(),
        uploadedAt: z.string().optional(),
      })
    )
  ).optional().nullable(),
});

export type InsertPerizia = z.infer<typeof insertPeriziaSchema>;
export type Perizia = typeof perizie.$inferSelect;

// Messages table for chat functionality
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  periziaId: varchar("perizia_id").notNull().references(() => perizie.id, { onDelete: "cascade" }),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
