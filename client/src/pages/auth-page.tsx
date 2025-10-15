import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Loader2, ArrowRight, CheckCircle2, Building2, Briefcase } from "lucide-react";
import logoPath from "@assets/RESNOVA - Blu Navy-Photoroom_1760536196759.png";

type UserType = 'perito' | 'leasing' | null;

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [userType, setUserType] = useState<UserType>(null);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
  });

  // Pre-fill demo credentials when user type is selected
  const handleUserTypeSelect = (type: UserType) => {
    setUserType(type);
    if (isLogin && type) {
      setFormData({
        username: type === 'perito' ? 'admin' : 'client',
        password: type === 'perito' ? 'admin' : 'client',
        fullName: "",
      });
    }
  };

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

  // Handle mode toggle (login/register)
  const handleToggleMode = () => {
    setIsLogin(!isLogin);
    // Reset form but keep user type selection
    if (!isLogin && userType) {
      // Switching to login - pre-fill demo credentials
      setFormData({
        username: userType === 'perito' ? 'admin' : 'client',
        password: userType === 'perito' ? 'admin' : 'client',
        fullName: "",
      });
    } else {
      // Switching to register - clear form
      setFormData({
        username: "",
        password: "",
        fullName: "",
      });
    }
  };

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

          {/* User Type Selection */}
          <div className="mb-8">
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-foreground mb-3 text-center">
                Seleziona il tuo profilo
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {/* Azienda Perito Card */}
                <button
                  type="button"
                  onClick={() => handleUserTypeSelect('perito')}
                  className={`relative p-4 rounded-xl border-2 transition-all duration-200 text-left hover-elevate active-elevate-2 ${
                    userType === 'perito'
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border/50 bg-card hover:border-primary/30'
                  }`}
                  data-testid="button-select-perito"
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className={`p-3 rounded-lg ${
                      userType === 'perito' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                    }`}>
                      <Building2 className="h-6 w-6" />
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-sm">Azienda Perito</div>
                      <div className="text-xs text-muted-foreground mt-1">Gestione perizie</div>
                    </div>
                  </div>
                  {userType === 'perito' && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                  )}
                </button>

                {/* Ente Leasing Card */}
                <button
                  type="button"
                  onClick={() => handleUserTypeSelect('leasing')}
                  className={`relative p-4 rounded-xl border-2 transition-all duration-200 text-left hover-elevate active-elevate-2 ${
                    userType === 'leasing'
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border/50 bg-card hover:border-primary/30'
                  }`}
                  data-testid="button-select-leasing"
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className={`p-3 rounded-lg ${
                      userType === 'leasing' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                    }`}>
                      <Briefcase className="h-6 w-6" />
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-sm">Ente Leasing</div>
                      <div className="text-xs text-muted-foreground mt-1">Richieste perizie</div>
                    </div>
                  </div>
                  {userType === 'leasing' && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              {isLogin ? "Benvenuto" : "Crea Account"}
            </h1>
            <p className="text-muted-foreground">
              {isLogin 
                ? userType === 'perito' 
                  ? "Accedi per gestire le perizie e il workflow completo" 
                  : userType === 'leasing'
                  ? "Accedi per monitorare le tue richieste perizie"
                  : "Seleziona il tuo profilo per continuare"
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
              onClick={handleToggleMode}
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
