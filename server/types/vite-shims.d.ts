// Minimal ambient module declarations to satisfy TypeScript during type-checking
// These shims avoid missing module/type errors for Vite and related plugins in vite.config.ts

declare module "vite" {
  export type PluginOption = any;
  export type UserConfig = any;
  export function defineConfig(config: any): any;
  export function createServer(options: any): Promise<any>;
  export function createLogger(): any;
}

declare module "@vitejs/plugin-react" {
  const react: any;
  export default react;
}

declare module "@replit/vite-plugin-runtime-error-modal" {
  const runtimeErrorOverlay: any;
  export default runtimeErrorOverlay;
}

declare module "@replit/vite-plugin-cartographer" {
  const cartographer: any;
  export default cartographer;
}

declare module "@replit/vite-plugin-dev-banner" {
  const devBanner: any;
  export default devBanner;
}

declare module "../vite.config" {
  const config: any;
  export default config;
}