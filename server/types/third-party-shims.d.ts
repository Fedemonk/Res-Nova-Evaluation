// Minimal ambient declarations to satisfy TS for missing third-party types

declare module "express" {
  const e: any;
  export default e;
  export type Express = any;
  export type Request = any;
  export type Response = any;
  export type NextFunction = any;
}

declare module "express-session" {
  const session: any;
  export default session;
  export type Store = any;
  export type Session = any;
  export type SessionData = any;
}

declare module "passport" {
  const passport: any;
  export default passport;
}

declare module "passport-local" {
  export const Strategy: any;
}

declare module "connect-pg-simple" {
  const PgSession: any;
  export default PgSession;
}

declare module "nodemailer" {
  const nodemailer: any;
  export default nodemailer;
}