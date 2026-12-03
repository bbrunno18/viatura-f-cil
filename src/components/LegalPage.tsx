import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { DATA_TERMOS_BR } from "@/lib/legal";

export function LegalPage({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <main id="conteudo" className="mx-auto max-w-2xl px-5 py-8 safe-top">
        <Link
          to="/auth"
          className="inline-flex items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar
        </Link>
        <h1 className="mt-4 text-2xl font-bold">{titulo}</h1>
        <p className="mt-1 text-xs text-muted-foreground">Versão de {DATA_TERMOS_BR}</p>
        <div className="mt-6 space-y-6 text-sm leading-relaxed [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
        </div>
        <nav
          aria-label="Documentos legais"
          className="mt-10 flex gap-4 border-t border-border pt-4 text-sm"
        >
          <Link to="/privacidade" className="text-primary underline-offset-4 hover:underline">
            Política de Privacidade
          </Link>
          <Link to="/termos" className="text-primary underline-offset-4 hover:underline">
            Termos de Uso
          </Link>
        </nav>
      </main>
    </div>
  );
}
