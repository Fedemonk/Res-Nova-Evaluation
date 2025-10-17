import { 
  type User, 
  type InsertUser, 
  users, 
  type Perizia, 
  type InsertPerizia,
  perizie,
  type Message,
  type InsertMessage,
  messages
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, or, ilike, desc, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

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
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  // Perizia methods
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
    userId?: string;
    userRole?: string;
  }): Promise<Perizia[]> {
    let query = db.select().from(perizie);

    const conditions = [];

    // Apply filters (case-insensitive)
    if (filters?.societa) {
      conditions.push(ilike(perizie.societa, `%${filters.societa}%`));
    }
    if (filters?.contratto) {
      conditions.push(ilike(perizie.contratto, `%${filters.contratto}%`));
    }
    if (filters?.richiedente) {
      conditions.push(ilike(perizie.richiedente, `%${filters.richiedente}%`));
    }
    if (filters?.dataFrom) {
      conditions.push(gte(perizie.dataRichiesta, new Date(filters.dataFrom)));
    }
    if (filters?.dataTo) {
      conditions.push(lte(perizie.dataRichiesta, new Date(filters.dataTo)));
    }

    // Filtro stato: "in_corso" (in_attesa + in_lavorazione) o "completate"
    if (filters?.stato && filters.stato !== "tutte") {
      if (filters.stato === "in_corso") {
        conditions.push(or(
          eq(perizie.status, "in_attesa"),
          eq(perizie.status, "in_lavorazione")
        )!);
      } else if (filters.stato === "completate") {
        conditions.push(eq(perizie.status, "completata"));
      }
    }

    // Filtro tipo: desk, full
    if (filters?.tipo && filters.tipo !== "tutti") {
      conditions.push(eq(perizie.tipo, filters.tipo));
    }

    // Filtro categoria: new_business, remarketing
    if (filters?.categoria && filters.categoria !== "tutte") {
      conditions.push(eq(perizie.categoria, filters.categoria));
    }

    // Filtro importo maggiore di N
    if (filters?.importoMaggioreDi) {
      const importo = parseFloat(filters.importoMaggioreDi);
      if (!isNaN(importo)) {
        conditions.push(sql`CAST(${perizie.importo} AS NUMERIC) >= ${importo}`);
      }
    }

    // Filtro importo minore di N
    if (filters?.importoMinoreDi) {
      const importo = parseFloat(filters.importoMinoreDi);
      if (!isNaN(importo)) {
        conditions.push(sql`CAST(${perizie.importo} AS NUMERIC) <= ${importo}`);
      }
    }

    // Role-based filtering: enti leasing only see their own perizie
    if (filters?.userRole === "leasing" && filters?.userId) {
      conditions.push(eq(perizie.createdBy, filters.userId));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const result = await query.orderBy(desc(perizie.createdAt));
    return result;
  }

  async getPerizia(id: string): Promise<Perizia | undefined> {
    const [perizia] = await db.select().from(perizie).where(eq(perizie.id, id));
    return perizia || undefined;
  }

  async createPerizia(insertPerizia: InsertPerizia): Promise<Perizia> {
    const [perizia] = await db
      .insert(perizie)
      .values(insertPerizia)
      .returning();
    return perizia;
  }

  async updatePerizia(id: string, data: Partial<InsertPerizia>): Promise<Perizia | undefined> {
    const [perizia] = await db
      .update(perizie)
      .set({ 
        ...data, 
        updatedAt: new Date(),
      })
      .where(eq(perizie.id, id))
      .returning();
    return perizia || undefined;
  }

  async updatePeriziaStatus(id: string, status: string): Promise<Perizia | undefined> {
    const [perizia] = await db
      .update(perizie)
      .set({ 
        status, 
        updatedAt: new Date(),
        ...(status === "in_lavorazione" ? { dataAccettazione: new Date() } : {}),
        ...(status === "completata" ? { dataConclusione: new Date() } : {})
      })
      .where(eq(perizie.id, id))
      .returning();
    return perizia || undefined;
  }

  async deletePerizia(id: string): Promise<void> {
    await db.delete(perizie).where(eq(perizie.id, id));
  }

  async getMessages(periziaId: string): Promise<Message[]> {
    const result = await db
      .select()
      .from(messages)
      .where(eq(messages.periziaId, periziaId))
      .orderBy(messages.createdAt);
    return result;
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db
      .insert(messages)
      .values(message)
      .returning();
    return newMessage;
  }
}

export const storage = new DatabaseStorage();
