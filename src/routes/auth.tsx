import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acceso docente — Quiz de Programación" },
      { name: "description", content: "Acceso protegido para el docente del quiz de programación." },
      { property: "og:title", content: "Acceso docente — Quiz de Programación" },
      { property: "og:description", content: "Acceso protegido para el docente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setMessage("Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/docente" });
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <img src={mascot} alt="" width={80} height={80} className="mb-2" />
          <CardTitle>Acceso docente</CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Inicia sesión con tu correo de docente."
              : "Crea la cuenta de docente. La primera cuenta registrada obtiene permisos de administración."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
            </div>
            {message && (
              <p role="alert" className="rounded-md bg-muted px-3 py-2 text-sm font-medium text-foreground">
                {message}
              </p>
            )}
            <Button type="submit" size="lg" disabled={loading}>
              {loading ? "Un momento…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setMessage("");
              }}
            >
              {mode === "login" ? "Crear cuenta de docente" : "Ya tengo cuenta"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
