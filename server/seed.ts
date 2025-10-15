import { db } from "./db";
import { users, perizie } from "@shared/schema";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function seed() {
  console.log("🌱 Seeding database...");

  try {
    // Create admin user (internal)
    const hashedAdminPassword = await hashPassword("admin");
    const [adminUser] = await db
      .insert(users)
      .values({
        username: "admin",
        password: hashedAdminPassword,
        role: "internal",
        fullName: "Admin RESNOVA",
      })
      .onConflictDoNothing()
      .returning();

    console.log("✅ Admin user created:", adminUser?.username || "already exists");

    // Create client user for demo
    const hashedClientPassword = await hashPassword("client");
    const [clientUser] = await db
      .insert(users)
      .values({
        username: "client",
        password: hashedClientPassword,
        role: "client",
        fullName: "Mario Rossi",
      })
      .onConflictDoNothing()
      .returning();

    console.log("✅ Client user created:", clientUser?.username || "already exists");

    // Create sample perizie
    const samplePerizie = [
      {
        contratto: "A1B55890",
        societa: "Banca Sella",
        richiedente: "Andrea Panichi",
        tipo: "desk",
        categoria: "new_business",
        status: "accettazione",
        conduttore: "Federico Srl",
        fornitore: "Nunzio Srl",
        importo: "125000.00",
        descrizione: "Un tornio per metallo",
        marca: "Okuma",
        modello: "OPK500",
        matricola: "12345",
        annoCostruzione: 2024,
        statoNuovoUsato: "N",
        tipologia: "Strumentale",
        difficoltaAsporto: "Semplice",
        ricezione_mercato: "Ricettivo",
        note: "La pratica è urgente, contattare Mario Rossi al numero 981-887788",
        documentazione: ["dichiarazione_conformita", "conferma_ordine", "offerta"],
        createdBy: adminUser?.id || clientUser?.id,
      },
      {
        contratto: "B2C66991",
        societa: "MPS Leasing",
        richiedente: "Laura Bianchi",
        tipo: "desk",
        categoria: "remarketing",
        status: "in_lavorazione",
        conduttore: "Rossi Industries",
        fornitore: "Macchinari SPA",
        importo: "85000.00",
        descrizione: "Fresatrice CNC",
        marca: "DMG MORI",
        modello: "DMU 50",
        matricola: "DMU-2021-456",
        annoCostruzione: 2021,
        statoNuovoUsato: "U",
        tipologia: "Strumentale",
        difficoltaAsporto: "Media",
        ricezione_mercato: "Ricettivo",
        documentazione: ["dichiarazione_conformita", "fattura", "ddt"],
        createdBy: adminUser?.id || clientUser?.id,
      },
      {
        contratto: "C3D77892",
        societa: "UniCredit Leasing",
        richiedente: "Giuseppe Verdi",
        tipo: "full",
        categoria: "new_business",
        status: "in_attesa",
        conduttore: "Metallurgica Italiana",
        fornitore: "Tech Solutions",
        importo: "250000.00",
        descrizione: "Centro di lavoro 5 assi",
        marca: "Mazak",
        modello: "VARIAXIS i-700",
        matricola: "VAR-2024-789",
        annoCostruzione: 2024,
        statoNuovoUsato: "N",
        tipologia: "Strumentale",
        difficoltaAsporto: "Elevato",
        ricezione_mercato: "Ricettivo",
        dataSopralluogo: new Date("2025-02-15"),
        societaSopralluogo: "Metallurgica Italiana SpA",
        indirizzoSopralluogo: "Via dell'Industria 45, 20900 Monza (MB)",
        referenteSopralluogo: "Ing. Carlo Neri",
        documentazione: ["dichiarazione_conformita", "conferma_ordine", "offerta"],
        createdBy: adminUser?.id || clientUser?.id,
      },
      {
        contratto: "D4E88993",
        societa: "Intesa Sanpaolo",
        richiedente: "Francesca Moretti",
        tipo: "desk",
        categoria: "new_business",
        status: "completata",
        dataConclusione: new Date("2025-01-20"),
        conduttore: "AutoParts SRL",
        fornitore: "Machinery Europe",
        importo: "45000.00",
        descrizione: "Pressa idraulica",
        marca: "Schuler",
        modello: "HPM 200",
        matricola: "HPM-200-2024",
        annoCostruzione: 2024,
        statoNuovoUsato: "N",
        tipologia: "Strumentale",
        difficoltaAsporto: "Semplice",
        ricezione_mercato: "Ricettivo",
        valoreCongruo: "congruo",
        prezzoCongruo: "45000.00",
        scoreOperazione: 8,
        documentazione: ["dichiarazione_conformita", "conferma_ordine", "offerta"],
        createdBy: adminUser?.id || clientUser?.id,
      },
      {
        contratto: "E5F99994",
        societa: "BNL Leasing",
        richiedente: "Paolo Ferrari",
        tipo: "full",
        categoria: "remarketing",
        status: "in_lavorazione",
        conduttore: "Precision Tools",
        fornitore: "Industrial Equipment",
        importo: "110000.00",
        descrizione: "Tornio parallelo automatico",
        marca: "Gildemeister",
        modello: "CTX 310 ecoline",
        matricola: "CTX-2020-123",
        annoCostruzione: 2020,
        statoNuovoUsato: "U",
        tipologia: "Strumentale",
        difficoltaAsporto: "Media",
        ricezione_mercato: "Non ricettivo",
        dataSopralluogo: new Date("2025-01-25"),
        societaSopralluogo: "Precision Tools Srl",
        indirizzoSopralluogo: "Via Meccanica 78, 10100 Torino (TO)",
        referenteSopralluogo: "Sig. Marco Colombo",
        valoreCommerciante: "65000.00",
        valoreUtilizzatore: "85000.00",
        scoreOperazione: 5,
        documentazione: ["dichiarazione_conformita", "fattura", "ddt"],
        createdBy: adminUser?.id || clientUser?.id,
      },
    ];

    for (const perizia of samplePerizie) {
      await db.insert(perizie).values(perizia).onConflictDoNothing();
    }

    console.log(`✅ Created ${samplePerizie.length} sample perizie`);
    console.log("\n✨ Database seeded successfully!");
    console.log("\n📝 Demo credentials:");
    console.log("   Internal user: admin / admin");
    console.log("   Client user: client / client");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

seed()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
