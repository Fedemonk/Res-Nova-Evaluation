import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Loader2, ArrowRight, CheckCircle2 } from "lucide-react";
import logoPath from "@assets/RESNOVA - Blu Navy-Photoroom_1760536196759.png";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
  });

  // Redirect if already logged in
  if (user) {
    return <Redirect to="/" />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLogin) {
      loginMutation.mutate({
        username: formData.username,
        password: formData.password,
      });
    } else {
      registerMutation.mutate({
        username: formData.username,
        password: formData.password,
        fullName: formData.fullName,
        role: "client",
      });
    }
  };

  const isPending = loginMutation.isPending || registerMutation.isPending;

  return (
    <div className="min-h-screen flex">
      {/* Left Column - Form */}
      <div className="flex-1 flex flex-col justify-center px-8 py-12 lg:px-16 bg-background">
        <div className="absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md mx-auto">
          {/* Logo Section - Clean Modern Design */}
          <div className="mb-12">
            <div className="relative inline-flex items-center justify-center p-6 rounded-2xl bg-card border border-border/50 shadow-sm hover-elevate transition-all duration-300">
              <img 
                src={logoPath} 
                alt="RESNOVA Logo" 
                className="h-24 w-auto object-contain"
                data-testid="img-logo"
              />
            </div>
            <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              <span className="px-2 font-medium">Piattaforma Perizie B2B</span>
              <div className="h-px flex-1 bg-border" />
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              {isLogin ? "Benvenuto" : "Crea Account"}
            </h1>
            <p className="text-muted-foreground">
              {isLogin 
                ? "Accedi alla piattaforma RESNOVA per gestire le perizie" 
                : "Registrati per iniziare a utilizzare la piattaforma"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-medium">
                  Nome Completo
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Mario Rossi"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  required={!isLogin}
                  data-testid="input-fullname"
                  className="h-12"
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-medium">
                Username
              </Label>
              <Input
                id="username"
                type="text"
                placeholder="admin"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                required
                data-testid="input-username"
                className="h-12"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                required
                data-testid="input-password"
                className="h-12"
              />
            </div>

            <Button
              type="submit"
              className="w-full h-12 text-base font-medium"
              disabled={isPending}
              data-testid="button-submit"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Caricamento...
                </>
              ) : (
                <>
                  {isLogin ? "Accedi" : "Registrati"}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-toggle-mode"
            >
              {isLogin ? (
                <>
                  Non hai un account?{" "}
                  <span className="text-primary font-medium">Registrati</span>
                </>
              ) : (
                <>
                  Hai già un account?{" "}
                  <span className="text-primary font-medium">Accedi</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Right Column - Hero Section */}
      <div className="hidden lg:flex lg:flex-1 bg-primary text-primary-foreground p-16 items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-primary/80" />
        
        <div className="relative z-10 max-w-lg">
          <h2 className="text-4xl font-bold mb-6">
            Remarketing Evaluation Solutions
          </h2>
          <p className="text-lg text-primary-foreground/90 mb-8">
            Piattaforma professionale per la gestione e l'evasione delle perizie.
            Workflow efficiente, collaborazione semplice, risultati eccellenti.
          </p>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="mt-1">
                <CheckCircle2 className="h-6 w-6 text-gold" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Dashboard Kanban</h3>
                <p className="text-sm text-primary-foreground/80">
                  Visualizza lo stato delle perizie in tempo reale con colonne Accettazione, In Lavorazione e Completata
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-1">
                <CheckCircle2 className="h-6 w-6 text-gold" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Perizie DESK e FULL</h3>
                <p className="text-sm text-primary-foreground/80">
                  Gestione completa di perizie New Business e Remarketing con generazione PDF automatica
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-1">
                <CheckCircle2 className="h-6 w-6 text-gold" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Filtri Avanzati</h3>
                <p className="text-sm text-primary-foreground/80">
                  Ricerca rapida per Società, Contratto, Richiedente e Data con esportazione Excel
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
