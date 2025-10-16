import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { insertPeriziaSchema } from "@shared/schema";
import { z } from "zod";
import { generatePeriziaPDF } from "./pdf-generator";
import { sendPeriziaCompletataEmail, sendNuovaRichiestaEmail } from "./resend-client";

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
        valoreCongruo: z.string().optional(),
        // Decimal fields - keep as string to preserve precision
        prezzoCongruo: z.string().optional(),
        valoreCommerciante: z.string().optional(),
        valoreUtilizzatore: z.string().optional(),
        // Integer fields
        scoreOperazione: z.coerce.number().int().optional(),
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

  const httpServer = createServer(app);

  return httpServer;
}
