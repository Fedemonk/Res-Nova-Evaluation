import {
  type User,
  type InsertUser,
  users,
  type Perizia,
  type InsertPerizia,
  perizie,
  type Message,
  type InsertMessage,
  messages,
} from "@shared/schema";
import { eq, and, gte, lte, or, ilike, desc, sql } from "drizzle-orm";
import session from "express-session";
import { randomUUID, scryptSync } from "crypto";
import createMemoryStore from "memorystore";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Perizia methods
  getPerizie(filters?: {
    societa?: string;
    contratto?: string;
    richiedente?: string;
    dataFrom?: string;
    dataTo?: string;
    stato?: string;
    tipo?: string;
    categoria?: string;
    importoMaggioreDi?: string;
    importoMinoreDi?: string;
    esito?: string;
    userId?: string;
    userRole?: string;
  }): Promise<Perizia[]>;
  getPerizia(id: string): Promise<Perizia | undefined>;
  createPerizia(perizia: InsertPerizia): Promise<Perizia>;
  updatePerizia(id: string, data: Partial<InsertPerizia>): Promise<Perizia | undefined>;
  updatePeriziaStatus(id: string, status: string): Promise<Perizia | undefined>;
  deletePerizia(id: string): Promise<void>;

  // Message methods
  getMessages(periziaId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;

  // Session store
  sessionStore: any;
}

// Database-backed storage (Neon/Postgres + Drizzle)
class DatabaseStorage implements IStorage {
  private db: any;
  sessionStore: any;

  constructor(db: any, sessionStore: any) {
    this.db = db;
    this.sessionStore = sessionStore;
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await this.db.insert(users).values(insertUser).returning();
    return user;
  }

  async getPerizie(filters?: {
    societa?: string;
    contratto?: string;
    richiedente?: string;
    dataFrom?: string;
    dataTo?: string;
    stato?: string;
    tipo?: string;
    categoria?: string;
    importoMaggioreDi?: string;
    importoMinoreDi?: string;
    esito?: string;
    userId?: string;
    userRole?: string;
  }): Promise<Perizia[]> {
    let query = this.db.select().from(perizie);
    const conditions: any[] = [];

    if (filters?.societa) conditions.push(ilike(perizie.societa, `%${filters.societa}%`));
    if (filters?.contratto) conditions.push(ilike(perizie.contratto, `%${filters.contratto}%`));
    if (filters?.richiedente) conditions.push(ilike(perizie.richiedente, `%${filters.richiedente}%`));
    if (filters?.dataFrom) conditions.push(gte(perizie.dataRichiesta, new Date(filters.dataFrom)));
    if (filters?.dataTo) conditions.push(lte(perizie.dataRichiesta, new Date(filters.dataTo)));

    if (filters?.stato && filters.stato !== "tutte") {
      if (filters.stato === "in_corso") {
        conditions.push(or(eq(perizie.status, "in_attesa"), eq(perizie.status, "in_lavorazione"))!);
      } else if (filters.stato === "completate") {
        conditions.push(eq(perizie.status, "completata"));
      }
    }

    if (filters?.tipo && filters.tipo !== "tutti") conditions.push(eq(perizie.tipo, filters.tipo));
    if (filters?.categoria && filters.categoria !== "tutte") conditions.push(eq(perizie.categoria, filters.categoria));

    if (filters?.importoMaggioreDi) {
      const importo = parseFloat(filters.importoMaggioreDi);
      if (!isNaN(importo)) conditions.push(sql`CAST(${perizie.importo} AS NUMERIC) >= ${importo}`);
    }
    if (filters?.importoMinoreDi) {
      const importo = parseFloat(filters.importoMinoreDi);
      if (!isNaN(importo)) conditions.push(sql`CAST(${perizie.importo} AS NUMERIC) <= ${importo}`);
    }

    if (filters?.esito && ["congruo", "non_congruo"].includes(filters.esito)) {
      conditions.push(eq(perizie.valoreCongruo, filters.esito));
    }

    if (filters?.userRole === "leasing" && filters?.userId) conditions.push(eq(perizie.createdBy, filters.userId));
    if (conditions.length > 0) query = query.where(and(...conditions)) as any;

    const result = await query.orderBy(desc(perizie.createdAt));
    return result;
  }

  async getPerizia(id: string): Promise<Perizia | undefined> {
    const [perizia] = await this.db.select().from(perizie).where(eq(perizie.id, id));
    return perizia || undefined;
  }

  async createPerizia(insertPerizia: InsertPerizia): Promise<Perizia> {
    const [perizia] = await this.db.insert(perizie).values(insertPerizia).returning();
    return perizia;
  }

  async updatePerizia(id: string, data: Partial<InsertPerizia>): Promise<Perizia | undefined> {
    const [perizia] = await this.db
      .update(perizie)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(perizie.id, id))
      .returning();
    return perizia || undefined;
  }

  async updatePeriziaStatus(id: string, status: string): Promise<Perizia | undefined> {
    // When reverting to "in_lavorazione", also nullify dataConclusione
    const setData: any = {
      status,
      updatedAt: new Date(),
    };

    if (status === "in_lavorazione") {
      setData.dataAccettazione = new Date();
      setData.dataConclusione = null;
    } else if (status === "completata") {
      setData.dataConclusione = new Date();
    }

    const [perizia] = await this.db
      .update(perizie)
      .set(setData)
      .where(eq(perizie.id, id))
      .returning();
    return perizia || undefined;
  }

  async deletePerizia(id: string): Promise<void> {
    await this.db.delete(perizie).where(eq(perizie.id, id));
  }

  async getMessages(periziaId: string): Promise<Message[]> {
    const result = await this.db
      .select()
      .from(messages)
      .where(eq(messages.periziaId, periziaId))
      .orderBy(messages.createdAt);
    return result;
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await this.db.insert(messages).values(message).returning();
    return newMessage;
  }
}

// In-memory storage for demo mode (no database required)
class MemoryStorage implements IStorage {
  private usersArr: User[] = [];
  private perizieArr: Perizia[] = [];
  private messagesArr: Message[] = [];
  sessionStore: any;

  constructor() {
    // memorystore provides a proper session store for development
    const MemStore = createMemoryStore(session);
    this.sessionStore = new MemStore({ checkPeriod: 24 * 60 * 60 * 1000 });

    // Seed a demo user to consentire login rapido (username: leasing / perito)
    const peritoId = randomUUID();
    const leasingId = randomUUID();
    // Hash static 'demo' password using scryptSync with a constant salt for reproducibility
    const demoSalt = "demoSalt";
    const demoHashHex = scryptSync("demo", demoSalt, 64).toString("hex");
    const demoPasswordStored = `${demoHashHex}.${demoSalt}`;
    this.usersArr.push(
      { id: peritoId, username: "perito", password: demoPasswordStored, role: "perito", fullName: "Perito Demo", societa: null },
      { id: leasingId, username: "leasing", password: demoPasswordStored, role: "leasing", fullName: "Leasing Demo", societa: null },
    );
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.usersArr.find((u) => u.id === id);
  }
  async getUserByUsername(username: string): Promise<User | undefined> {
    return this.usersArr.find((u) => u.username === username);
  }
  async createUser(insertUser: InsertUser): Promise<User> {
    const user: User = { id: randomUUID(), ...insertUser } as User;
    this.usersArr.push(user);
    return user;
  }

  async getPerizie(filters?: {
    societa?: string;
    contratto?: string;
    richiedente?: string;
    dataFrom?: string;
    dataTo?: string;
    stato?: string;
    tipo?: string;
    categoria?: string;
    importoMaggioreDi?: string;
    importoMinoreDi?: string;
    esito?: string;
    userId?: string;
    userRole?: string;
  }): Promise<Perizia[]> {
    let result = [...this.perizieArr];

    const ci = (s?: string) => (s || "").toLowerCase();
    if (filters?.societa) result = result.filter((p) => ci(p.societa).includes(ci(filters.societa)));
    if (filters?.contratto) result = result.filter((p) => ci(p.contratto).includes(ci(filters.contratto)));
    if (filters?.richiedente) result = result.filter((p) => ci(p.richiedente).includes(ci(filters.richiedente)));

    // Use fallback date for comparisons to avoid Invalid Date when dataRichiesta is missing
    const effectiveDate = (p: Perizia) => (p.dataRichiesta ?? p.createdAt ?? new Date());
    if (filters?.dataFrom) {
      const from = new Date(filters.dataFrom!);
      result = result.filter((p) => new Date(effectiveDate(p)!).getTime() >= from.getTime());
    }
    if (filters?.dataTo) {
      const to = new Date(filters.dataTo!);
      result = result.filter((p) => new Date(effectiveDate(p)!).getTime() <= to.getTime());
    }

    if (filters?.stato && filters.stato !== "tutte") {
      if (filters.stato === "in_corso") {
        result = result.filter((p) => p.status === "in_attesa" || p.status === "in_lavorazione");
      } else if (filters.stato === "completate") {
        result = result.filter((p) => p.status === "completata");
      }
    }
    if (filters?.tipo && filters.tipo !== "tutti") result = result.filter((p) => p.tipo === filters.tipo);
    if (filters?.categoria && filters.categoria !== "tutte") result = result.filter((p) => p.categoria === filters.categoria);

    if (filters?.importoMaggioreDi) {
      const v = parseFloat(filters.importoMaggioreDi);
      if (!isNaN(v)) result = result.filter((p) => (p.importo ? parseFloat(String(p.importo)) >= v : false));
    }
    if (filters?.importoMinoreDi) {
      const v = parseFloat(filters.importoMinoreDi);
      if (!isNaN(v)) result = result.filter((p) => (p.importo ? parseFloat(String(p.importo)) <= v : false));
    }

    if (filters?.esito && (filters.esito === "congruo" || filters.esito === "non_congruo")) {
      result = result.filter((p) => p.valoreCongruo === filters.esito);
    }

    if (filters?.userRole === "leasing" && filters?.userId) result = result.filter((p) => p.createdBy === filters.userId);

    result.sort((a, b) => new Date((b.createdAt ?? new Date())!).getTime() - new Date((a.createdAt ?? new Date())!).getTime());
    return result;
  }

  async getPerizia(id: string): Promise<Perizia | undefined> {
    return this.perizieArr.find((p) => p.id === id);
  }

  async createPerizia(insertPerizia: InsertPerizia): Promise<Perizia> {
    const perizia: Perizia = {
      id: randomUUID(),
      ...insertPerizia,
      status: insertPerizia.status ?? "in_attesa",
      // Set a default dataRichiesta if missing to stabilize downstream logic
      dataRichiesta: insertPerizia.dataRichiesta ?? new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Perizia;
    this.perizieArr.push(perizia);
    return perizia;
  }

  async updatePerizia(id: string, data: Partial<InsertPerizia>): Promise<Perizia | undefined> {
    const p = await this.getPerizia(id);
    if (!p) return undefined;
    Object.assign(p, data, { updatedAt: new Date() });
    return p;
  }

  async updatePeriziaStatus(id: string, status: string): Promise<Perizia | undefined> {
    const p = await this.getPerizia(id);
    if (!p) return undefined;
    p.status = status;
    p.updatedAt = new Date();
    if (status === "in_lavorazione") {
      p.dataAccettazione = new Date();
      p.dataConclusione = null as any;
    }
    if (status === "completata") {
      p.dataConclusione = new Date();
    }
    return p;
  }

  async deletePerizia(id: string): Promise<void> {
    this.perizieArr = this.perizieArr.filter((p) => p.id !== id);
  }

  async getMessages(periziaId: string): Promise<Message[]> {
    return this.messagesArr.filter((m) => m.periziaId === periziaId).sort((a, b) => new Date((a.createdAt ?? new Date())!).getTime() - new Date((b.createdAt ?? new Date())!).getTime());
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const newMessage: Message = {
      id: randomUUID(),
      ...message,
      createdAt: new Date(),
    } as Message;
    this.messagesArr.push(newMessage);
    return newMessage;
  }
}

// Export a storage implementation depending on environment
export let storage: IStorage;

if (process.env.DEMO_MODE === "true" || !process.env.DATABASE_URL) {
  // Demo mode or no database available
  storage = new MemoryStorage();
} else {
  // Database mode: import lazily to avoid errors when DATABASE_URL is missing
  const connectPg = (await import("connect-pg-simple")).default;
  const { db, pool } = await import("./db");
  const PostgresSessionStore = connectPg(session);
  const sessionStore = new PostgresSessionStore({ pool, createTableIfMissing: true });
  storage = new DatabaseStorage(db, sessionStore);
}
