import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { insertPeriziaSchema, insertMessageSchema, type Message } from "@shared/schema";
import { z } from "zod";
import { generatePeriziaPDF } from "./pdf-generator";
import { sendPeriziaCompletataEmail, sendNuovaRichiestaEmail, sendChatNotificationEmail } from "./resend-client";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication routes (/api/register, /api/login, /api/logout, /api/user)
  setupAuth(app);

  // Middleware to check authentication
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Non autenticato" });
    }
    next();
  };

  // POST /api/users/leasing - Create new leasing user (perito only)
  app.post("/api/users/leasing", requireAuth, async (req, res) => {
    try {
      // Only periti can create leasing users
      if (req.user!.role !== "perito") {
        return res.status(403).json({ error: "Non autorizzato" });
      }

      const createLeasingSchema = z.object({
        username: z.string().min(3, "Username deve avere almeno 3 caratteri").max(50),
        password: z.string().min(6, "Password deve avere almeno 6 caratteri"),
        fullName: z.string().min(1, "Nome completo richiesto").max(100),
      });

      const validation = createLeasingSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          error: "Dati non validi",
          details: validation.error.errors,
        });
      }

      // Check if username already exists
      const existingUser = await storage.getUserByUsername(validation.data.username);
      if (existingUser) {
        return res.status(400).json({ error: "Username già esistente" });
      }

      const user = await storage.createUser({
        username: validation.data.username,
        password: await hashPassword(validation.data.password),
        fullName: validation.data.fullName,
        role: "leasing",
      });

      res.status(201).json({
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      });
    } catch (error) {
      console.error("Error creating leasing user:", error);
      res.status(500).json({ error: "Errore nella creazione dell'utente" });
    }
  });

  // GET /api/perizie/export - Export perizie to Excel (MUST be before :id route)
  app.get("/api/perizie/export", requireAuth, async (req, res) => {
    try {
      const { societa, contratto, richiedente, dataFrom, dataTo } = req.query;
      const filters = {
        societa: societa as string,
        contratto: contratto as string,
        richiedente: richiedente as string,
        dataFrom: dataFrom as string,
        dataTo: dataTo as string,
        userId: req.user!.id,
        userRole: req.user!.role,
      };

      const perizie = await storage.getPerizie(filters);

      // Generate CSV
      const headers = [
        "Contratto",
        "Società",
        "Richiedente",
        "Data Richiesta",
        "Tipo",
        "Categoria",
        "Status",
        "Importo",
      ];
      
      const rows = perizie.map((p) => [
        p.contratto,
        p.societa,
        p.richiedente,
        new Date(p.dataRichiesta).toLocaleDateString("it-IT"),
        p.tipo.toUpperCase(),
        p.categoria === "new_business" ? "New Business" : "Remarketing",
        p.status,
        p.importo || "",
      ]);

      const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=perizie_${new Date().toISOString().split("T")[0]}.csv`
      );
      res.send(csv);
    } catch (error) {
      console.error("Error exporting perizie:", error);
      res.status(500).json({ error: "Errore nell'esportazione dei dati" });
    }
  });

  // GET /api/perizie - Get all perizie with filters
  app.get("/api/perizie", requireAuth, async (req, res) => {
    try {
      const { 
        societa, contratto, richiedente, dataFrom, dataTo,
        stato, tipo, categoria, importoMaggioreDi, importoMinoreDi
      } = req.query;
      const filters = {
        societa: societa as string,
        contratto: contratto as string,
        richiedente: richiedente as string,
        dataFrom: dataFrom as string,
        dataTo: dataTo as string,
        stato: stato as string,
        tipo: tipo as string,
        categoria: categoria as string,
        importoMaggioreDi: importoMaggioreDi as string,
        importoMinoreDi: importoMinoreDi as string,
        userId: req.user!.id,
        userRole: req.user!.role,
      };

      const perizie = await storage.getPerizie(filters);
      res.json(perizie);
    } catch (error) {
      console.error("Error fetching perizie:", error);
      res.status(500).json({ error: "Errore nel recupero delle perizie" });
    }
  });

  // GET /api/perizie/:id - Get single perizia
  app.get("/api/perizie/:id", requireAuth, async (req, res) => {
    try {
      const perizia = await storage.getPerizia(req.params.id);
      if (!perizia) {
        return res.status(404).json({ error: "Perizia non trovata" });
      }

      // Check permissions: enti leasing can only see their own perizie
      if (req.user!.role === "leasing" && perizia.createdBy !== req.user!.id) {
        return res.status(403).json({ error: "Non autorizzato" });
      }

      res.json(perizia);
    } catch (error) {
      console.error("Error fetching perizia:", error);
      res.status(500).json({ error: "Errore nel recupero della perizia" });
    }
  });

  // POST /api/perizie - Create new perizia (with Zod validation)
  app.post("/api/perizie", requireAuth, async (req, res) => {
    try {
      // Validate input with Zod schema
      const validation = insertPeriziaSchema.safeParse({
        ...req.body,
        createdBy: req.user!.id,
      });

      if (!validation.success) {
        return res.status(400).json({ 
          error: "Dati non validi", 
          details: validation.error.errors 
        });
      }

      // Normalize empty email to null
      const data = {
        ...validation.data,
        emailNotifica: validation.data.emailNotifica || null,
      };

      const perizia = await storage.createPerizia(data);
      
      // Send email notification to perito when new perizia is created
      const peritoEmail = process.env.PERITO_EMAIL;
      if (peritoEmail) {
        try {
          await sendNuovaRichiestaEmail(
            peritoEmail,
            perizia.contratto,
            perizia.societa,
            perizia.richiedente,
            perizia.note || undefined
          );
          console.log(`Email notifica perito inviata a ${peritoEmail} per perizia ${perizia.contratto}`);
        } catch (emailError) {
          console.error("Errore invio email notifica perito:", emailError);
          // Non bloccare la creazione se l'email fallisce
        }
      }
      
      res.status(201).json(perizia);
    } catch (error) {
      console.error("Error creating perizia:", error);
      res.status(500).json({ error: "Errore nella creazione della perizia" });
    }
  });

  // PATCH /api/perizie/:id - Update perizia details
  app.patch("/api/perizie/:id", requireAuth, async (req, res) => {
    try {
      // Only periti can update perizia details
      if (req.user!.role !== "perito") {
        return res.status(403).json({ error: "Non autorizzato" });
      }

      // Schema for update - only allowed fields (excludes: id, status, createdBy, createdAt, updatedAt)
      const updatePeriziaSchema = z.object({
        descrizione: z.string().optional(),
        marca: z.string().optional(),
        modello: z.string().optional(),
        matricola: z.string().optional(),
        annoCostruzione: z.coerce.number().int().optional(),
        statoNuovoUsato: z.enum(["N", "U"]).optional(),
        tipologia: z.string().optional(),
        difficoltaAsporto: z.string().optional(),
        ricezione_mercato: z.string().optional(),
        descrizioneCespite: z.string().optional(),
        noteRicollocamento: z.string().optional(),
        noteAdempimenti: z.string().optional(),
        noteAttenzionare: z.string().optional(),
        // Note in evidenza
        dichiarazioneRegolare: z.string().optional(),
        beneAssemblatoCostruttoreNonConosciuto: z.string().optional(),
        valoreCongruo: z.string().optional(),
        // Decimal fields - keep as string to preserve precision
        prezzoCongruo: z.string().optional(),
        valoreCommerciante: z.string().optional(),
        valoreUtilizzatore: z.string().optional(),
        // Integer fields
        classificazione: z.coerce.number().int().optional(),
        // Enum fields
        impattoAmbientale: z.enum(["SI", "NO"]).optional(),
        ddcRegolare: z.enum(["SI", "NO", "NON PERTINENTE"]).optional(),
        statoConformita: z.enum(["conforme", "non_conforme_lieve", "non_conforme_grave"]).optional(),
        depreciazioneUtilizzatore: z.any().optional(), // JSON
        depreciazioneCommerciante: z.any().optional(), // JSON
        // Date fields - preprocess empty strings to null, then validate
        dataRichiesta: z.preprocess(
          (val) => (val === "" || val === undefined) ? undefined : val,
          z.coerce.date().optional()
        ),
        dataConclusione: z.preprocess(
          (val) => (val === "" || val === null || val === undefined) ? null : val,
          z.union([z.coerce.date(), z.null()]).optional()
        ),
        dataSopralluogo: z.preprocess(
          (val) => (val === "" || val === null || val === undefined) ? null : val,
          z.union([z.coerce.date(), z.null()]).optional()
        ),
        societaSopralluogo: z.string().optional(),
        indirizzoSopralluogo: z.string().optional(),
        referenteSopralluogo: z.string().optional(),
        descrizioneSopralluogo: z.string().optional(),
      }).transform((data) => {
        // Convert empty strings to undefined for optional fields, preserve explicit null for clearing
        const cleaned: any = {};
        for (const [key, value] of Object.entries(data)) {
          if (value === "") {
            cleaned[key] = undefined;
          } else {
            cleaned[key] = value;
          }
        }
        return cleaned;
      });

      const validation = updatePeriziaSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Dati non validi", 
          details: validation.error.errors 
        });
      }

      // Filter out undefined values (Zod already converted dates and cleaned empty strings)
      const cleanData = Object.fromEntries(
        Object.entries(validation.data).filter(([_, value]) => value !== undefined)
      );

      const perizia = await storage.updatePerizia(req.params.id, cleanData);

      if (!perizia) {
        return res.status(404).json({ error: "Perizia non trovata" });
      }

      res.json(perizia);
    } catch (error) {
      console.error("Error updating perizia:", error);
      res.status(500).json({ error: "Errore nell'aggiornamento della perizia" });
    }
  });

  // GET /api/perizie/:id/pdf - Download PDF for completed perizia
  app.get("/api/perizie/:id/pdf", requireAuth, async (req, res) => {
    try {
      const perizia = await storage.getPerizia(req.params.id);
      
      if (!perizia) {
        return res.status(404).json({ error: "Perizia non trovata" });
      }

      // Only completed perizie can be downloaded
      if (perizia.status !== "completata") {
        return res.status(400).json({ error: "Solo perizie completate possono essere scaricate" });
      }

      // Check permissions
      if (req.user!.role === "leasing" && perizia.createdBy !== req.user!.id) {
        return res.status(403).json({ error: "Non autorizzato" });
      }

      const pdfDoc = generatePeriziaPDF(perizia);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=perizia_${perizia.contratto}.pdf`);
      
      pdfDoc.pipe(res);
      pdfDoc.end();
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ error: "Errore nella generazione del PDF" });
    }
  });

  // PATCH /api/perizie/:id/status - Update perizia status (with validation & email notification)
  app.patch("/api/perizie/:id/status", requireAuth, async (req, res) => {
    try {
      // Only periti can update status (gestiscono il workflow)
      if (req.user!.role !== "perito") {
        return res.status(403).json({ error: "Non autorizzato" });
      }

      // Validate status value
      const statusSchema = z.object({
        status: z.enum(["in_attesa", "in_lavorazione", "completata"]),
      });

      const validation = statusSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Status non valido", 
          details: validation.error.errors 
        });
      }

      const perizia = await storage.updatePeriziaStatus(req.params.id, validation.data.status);

      if (!perizia) {
        return res.status(404).json({ error: "Perizia non trovata" });
      }

      // Send email notification when perizia is completed
      if (validation.data.status === "completata" && perizia.emailNotifica) {
        try {
          await sendPeriziaCompletataEmail(
            perizia.emailNotifica,
            perizia.contratto,
            perizia.societa
          );
          console.log(`Email inviata a ${perizia.emailNotifica} per perizia ${perizia.contratto}`);
        } catch (emailError) {
          console.error("Errore invio email:", emailError);
          // Non bloccare la risposta se l'email fallisce
        }
      }

      res.json(perizia);
    } catch (error) {
      console.error("Error updating perizia status:", error);
      res.status(500).json({ error: "Errore nell'aggiornamento dello stato" });
    }
  });

  // DELETE /api/perizie/:id - Delete perizia
  app.delete("/api/perizie/:id", requireAuth, async (req, res) => {
    try {
      // Only periti can delete
      if (req.user!.role !== "perito") {
        return res.status(403).json({ error: "Non autorizzato" });
      }

      await storage.deletePerizia(req.params.id);
      res.sendStatus(204);
    } catch (error) {
      console.error("Error deleting perizia:", error);
      res.status(500).json({ error: "Errore nell'eliminazione della perizia" });
    }
  });

  // PATCH /api/perizie/:id/note - Update perizia note (leasing only)
  app.patch("/api/perizie/:id/note", requireAuth, async (req, res) => {
    try {
      // Verify user owns this perizia
      const perizia = await storage.getPerizia(req.params.id);
      if (!perizia) {
        return res.status(404).json({ error: "Perizia non trovata" });
      }

      // Only leasing users can update their own perizie notes
      if (req.user!.role !== "leasing" || perizia.createdBy !== req.user!.id) {
        return res.status(403).json({ error: "Non autorizzato" });
      }

      // Validate note
      const noteSchema = z.object({
        note: z.string().optional(),
      });

      const validation = noteSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Dati non validi", 
          details: validation.error.errors 
        });
      }

      // Normalize empty strings to null
      const noteValue = validation.data.note && validation.data.note.trim() !== "" 
        ? validation.data.note 
        : null;

      const updatedPerizia = await storage.updatePerizia(req.params.id, { note: noteValue });
      res.json(updatedPerizia);
    } catch (error) {
      console.error("Error updating perizia note:", error);
      res.status(500).json({ error: "Errore nell'aggiornamento della nota" });
    }
  });

  // GET /api/perizie/:id/messages - Get all messages for a perizia
  app.get("/api/perizie/:id/messages", requireAuth, async (req, res) => {
    try {
      // Verify user is authorized to access this perizia's messages
      const perizia = await storage.getPerizia(req.params.id);
      if (!perizia) {
        return res.status(404).json({ error: "Perizia non trovata" });
      }

      const isPerito = req.user!.role === "perito";
      const isCreator = perizia.createdBy === req.user!.id;

      if (!isPerito && !isCreator) {
        return res.status(403).json({ error: "Non autorizzato ad accedere a questa chat" });
      }

      const messages = await storage.getMessages(req.params.id);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Errore nel recupero dei messaggi" });
    }
  });

  // POST /api/perizie/:id/messages - Create a new message
  app.post("/api/perizie/:id/messages", requireAuth, async (req, res) => {
    try {
      // Verify user is authorized and perizia is in correct status
      const perizia = await storage.getPerizia(req.params.id);
      if (!perizia) {
        return res.status(404).json({ error: "Perizia non trovata" });
      }

      const isPerito = req.user!.role === "perito";
      const isCreator = perizia.createdBy === req.user!.id;

      if (!isPerito && !isCreator) {
        return res.status(403).json({ error: "Non autorizzato ad inviare messaggi per questa perizia" });
      }

      // Only allow chat when perizia is in lavorazione
      if (perizia.status !== "in_lavorazione") {
        return res.status(400).json({ error: "La chat è disponibile solo per perizie in lavorazione" });
      }

      const validation = insertMessageSchema.safeParse({
        ...req.body,
        periziaId: req.params.id,
        senderId: req.user!.id,
      });

      if (!validation.success) {
        return res.status(400).json({ 
          error: "Dati non validi", 
          details: validation.error.errors 
        });
      }

      const message = await storage.createMessage(validation.data);

      // Send email notification to the other party
      try {
        const senderUser = req.user!;
        let recipientEmail: string | null = null;
        
        if (isPerito) {
          // Perito sent message, notify leasing (creator) if they have emailNotifica
          recipientEmail = perizia.emailNotifica || null;
        } else {
          // Leasing sent message, notify perito
          recipientEmail = process.env.PERITO_EMAIL || null;
        }

        if (recipientEmail) {
          await sendChatNotificationEmail(
            recipientEmail,
            senderUser.fullName || senderUser.username,
            perizia.contratto,
            validation.data.message
          );
        }
      } catch (emailError) {
        // Don't fail the request if email fails
        console.error("Failed to send chat notification email:", emailError);
      }

      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(500).json({ error: "Errore nella creazione del messaggio" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
