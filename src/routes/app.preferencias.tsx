import { createFileRoute, Link } from "@tanstack/react-router";
import { Sun, Moon, Monitor, Type, Contrast, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { CANAL_PRIVACIDADE, DATA_TERMOS_BR } from "@/lib/legal";

export const Route = createFileRoute("/app/preferencias")({
  component: Preferencias,
});

function Preferencias() {
  const { theme, setTheme, fontScale, setFontScale, highContrast, setHighContrast } = usePreferences();
  const { user, orgNome } = useAuth();
  const pedido = (assunto: string, corpo: string) =>
    `mailto:${CANAL_PRIVACIDADE}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
  const ident = `\n\nConta: ${user?.email ?? ""}\nEmpresa: ${orgNome ?? ""}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Preferências</h1>
        <p className="text-sm text-muted-foreground">Tema, tamanho da fonte e acessibilidade.</p>
      </div>

      <Card className="p-5 shadow-card space-y-3">
        <div className="font-semibold flex items-center gap-2"><Sun className="h-4 w-4 text-accent"/> Tema</div>
        <div className="grid grid-cols-3 gap-2">
          {([
            { v: "light", label: "Claro", icon: Sun },
            { v: "dark", label: "Escuro", icon: Moon },
            { v: "system", label: "Sistema", icon: Monitor },
          ] as const).map(({ v, label, icon: I }) => (
            <Button
              key={v}
              variant={theme === v ? "default" : "outline"}
              onClick={() => setTheme(v)}
              className={cn("h-auto py-3 flex-col gap-1", theme === v && "bg-gradient-primary")}
            >
              <I className="h-4 w-4"/>
              <span className="text-xs">{label}</span>
            </Button>
          ))}
        </div>
      </Card>

      <Card className="p-5 shadow-card space-y-3">
        <div className="font-semibold flex items-center gap-2"><Type className="h-4 w-4 text-primary"/> Tamanho da fonte</div>
        <div className="grid grid-cols-4 gap-2">
          {(["sm","md","lg","xl"] as const).map((s) => (
            <Button
              key={s}
              variant={fontScale === s ? "default" : "outline"}
              onClick={() => setFontScale(s)}
              className={cn(fontScale === s && "bg-gradient-primary")}
            >
              {s === "sm" ? "A-" : s === "md" ? "A" : s === "lg" ? "A+" : "A++"}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="p-5 shadow-card flex items-center gap-3">
        <Contrast className="h-5 w-5 text-primary"/>
        <div className="flex-1">
          <Label htmlFor="alto-contraste" className="font-semibold">Alto contraste</Label>
          <div className="text-xs text-muted-foreground">Maior legibilidade em ambientes externos.</div>
        </div>
        <Switch id="alto-contraste" checked={highContrast} onCheckedChange={setHighContrast} />
      </Card>

      <Card className="p-5 shadow-card space-y-3" aria-labelledby="priv-titulo">
        <h2 id="priv-titulo" className="font-semibold flex items-center gap-2 text-base">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Privacidade e seus dados
        </h2>
        <p className="text-sm text-muted-foreground">
          Você aceitou a versão de {DATA_TERMOS_BR} dos textos legais. A localização só é enviada durante uma saída em aberto e é apagada no retorno.
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link to="/privacidade" className="text-primary underline">Política de Privacidade</Link>
          <Link to="/termos" className="text-primary underline">Termos de Uso</Link>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button asChild variant="outline">
            <a href={pedido("Pedido de cópia dos meus dados (LGPD)", "Olá, peço uma cópia dos dados pessoais que o Easy Patrol mantém sobre mim." + ident)}>Pedir cópia dos meus dados</a>
          </Button>
          <Button asChild variant="outline">
            <a href={pedido("Pedido de correção ou exclusão de dados (LGPD)", "Olá, peço a correção/exclusão dos meus dados pessoais no Easy Patrol. Descreva aqui o que deseja:" + ident)}>Pedir correção ou exclusão</a>
          </Button>
        </div>
      </Card>
    </div>
  );
}
