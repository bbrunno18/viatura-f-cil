import { createMiddleware, createStart } from "@tanstack/react-start";

// Cabeçalhos de segurança aplicados a toda resposta do servidor.
// Em desenvolvimento (HMR/eval) a CSP não é aplicada para não quebrar o Vite.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://*.tile.openstreetmap.org",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // Permite o painel de pré-visualização do Lovable; qualquer outro site é bloqueado.
  "frame-ancestors 'self' https://*.lovable.app https://*.lovable.dev https://*.lovableproject.com",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = createMiddleware().server(async (ctx) => {
  const result = await ctx.next();
  const h = result.response.headers;
  if (import.meta.env.PROD) h.set("Content-Security-Policy", CSP);
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set(
    "Permissions-Policy",
    "geolocation=(self), camera=(self), microphone=(), payment=(), usb=(), bluetooth=(), interest-cohort=()",
  );
  h.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  h.set("X-Permitted-Cross-Domain-Policies", "none");
  h.delete("X-Powered-By");
  h.delete("Server");
  return result;
});

export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeaders],
}));
