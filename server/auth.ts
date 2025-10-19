import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express, type Request, type Response, type NextFunction } from "express";
import session from "express-session";
// import type { SessionOptions } from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";
import { z } from "zod";

// Derive SessionOptions type from express-session default export
type SessionOptions = Parameters<typeof session>[0];

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

// Validation schemas
const registerSchema = z.object({
  username: z.string().min(3, "Username deve avere almeno 3 caratteri").max(50),
  password: z.string().min(6, "Password deve avere almeno 6 caratteri"),
  fullName: z.string().min(1).max(100).optional(),
});

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  // Determina il secret della sessione: usa env oppure un fallback in DEMO_MODE
  const sessionSecret = process.env.SESSION_SECRET || (process.env.DEMO_MODE === "true" ? "demo-secret-change-me" : undefined);
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET non impostato. Imposta la variabile di ambiente oppure abilita DEMO_MODE=true per usare un secret di sviluppo.");
  }

  const sessionSettings: SessionOptions = {
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 giorni
      sameSite: "lax",
      secure: false,
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username: string, password: string, done: (err: any, user?: Express.User | false | null) => void) => {
      const user = await storage.getUserByUsername(username);
      if (!user || !(await comparePasswords(password, user.password))) {
        return done(null, false);
      } else {
        return done(null, user);
      }
    }),
  );

  passport.serializeUser((user: Express.User, done: (err: any, id?: any) => void) => done(null, user.id));
  passport.deserializeUser(async (id: string, done: (err: any, user?: Express.User | false | null) => void) => {
    const user = await storage.getUser(id);
    done(null, user);
  });

  app.post("/api/register", async (req: Request, res: Response, next: NextFunction) => {
    // Validate input with Zod
    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: "Dati registrazione non validi",
        details: validation.error.errors,
      });
    }

    const existingUser = await storage.getUserByUsername(validation.data.username);
    if (existingUser) {
      return res.status(400).send("Username già esistente");
    }

    // Security: Never trust client-provided role - always set to 'leasing'
    // Perito users must be created by an administrator
    const user = await storage.createUser({
      username: validation.data.username,
      password: await hashPassword(validation.data.password),
      fullName: validation.data.fullName,
      role: "leasing", // Always leasing (ente leasing) for public registration
    });

    req.login(user, (err: any) => {
      if (err) return next(err);
      res.status(201).json(user);
    });
  });

  app.post("/api/login", (req: Request, res: Response, next: NextFunction) => {
    // Validate input with Zod
    const validation = loginSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: "Credenziali non valide",
        details: validation.error.errors,
      });
    }

    passport.authenticate("local")(req, res, next);
  }, (req: Request, res: Response) => {
    res.status(200).json(req.user);
  });

  app.post("/api/logout", (req: Request, res: Response, next: NextFunction) => {
    req.logout((err: any) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });
}
