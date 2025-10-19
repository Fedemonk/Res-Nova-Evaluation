import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Perizia } from "@shared/schema";
import { KanbanBoard } from "@/components/kanban-board";
import { FilterBar } from "@/components/filter-bar";
import { UserMenu } from "@/components/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { NewPeriziaDialog } from "@/components/new-perizia-dialog";
import { CreateLeasingDialog } from "@/components/create-leasing-dialog";
import { Button } from "@/components/ui/button";
import { Plus, FileSpreadsheet, UserPlus } from "lucide-react";
import logoPath from "@assets/RESNOVA - Blu Navy-Photoroom_1760536196759.png";

export type FilterValues = {
  societa?: string;
  contratto?: string;
  richiedente?: string;
  dataFrom?: string;
  dataTo?: string;
  // Nuovi filtri
  stato?: "completate" | "in_corso" | "tutte";
  tipo?: "desk" | "full" | "remarketing" | "new_business" | "tutti";
  categoria?: "new_business" | "remarketing" | "tutte";
  importoMaggioreDi?: string;
  importoMinoreDi?: string;
  esito?: "tutti" | "congruo" | "non_congruo";
};

export type ActiveFilters = {
  societa: boolean;
  richiedente: boolean;
  dataRange: boolean;
  stato: boolean;
  tipo: boolean;
  categoria: boolean;
  importo: boolean;
  esito: boolean;
};

export default function HomePage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<FilterValues>({});
  const [isNewPeriziaOpen, setIsNewPeriziaOpen] = useState(false);
  const [isCreateLeasingOpen, setIsCreateLeasingOpen] = useState(false);

  const { data: perizie = [], isLoading } = useQuery<Perizia[]>({
    queryKey: ["/api/perizie", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      const response = await fetch(`/api/perizie?${params}`);
      if (!response.ok) throw new Error("Failed to fetch perizie");
      return response.json();
    },
  });

  const isPerito = user?.role === "perito";
  const isLeasing = user?.role === "leasing";

  const handleExportExcel = () => {
    // Export functionality will be implemented in backend
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    window.open(`/api/perizie/export?${params}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <img 
              src={logoPath} 
              alt="RESNOVA" 
              className="h-56 w-auto object-contain"
              data-testid="img-logo-header"
            />
            <div className="hidden md:block h-6 w-px bg-border" />
            <h1 className="hidden md:block text-lg font-semibold text-foreground">
              Gestione Perizie
            </h1>
          </div>
          
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Filters and Actions */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-1">
                Dashboard Perizie
              </h2>
              <p className="text-sm text-muted-foreground">
                {isPerito 
                  ? "Gestisci tutte le perizie dalla richiesta al completamento" 
                  : "Monitora lo stato delle tue richieste perizie"}
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={handleExportExcel}
                data-testid="button-export"
                className="hover-elevate active-elevate-2"
              >
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Estrai Dati
              </Button>
              
              {/* Solo periti possono creare credenziali leasing */}
              {isPerito && (
                <Button
                  variant="outline"
                  onClick={() => setIsCreateLeasingOpen(true)}
                  data-testid="button-create-leasing"
                  className="hover-elevate active-elevate-2"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Crea Credenziali
                </Button>
              )}
              
              {/* Sia enti leasing che periti possono creare richieste perizie */}
              <Button
                onClick={() => setIsNewPeriziaOpen(true)}
                data-testid="button-new-perizia"
                className="hover-elevate active-elevate-2"
              >
                <Plus className="h-4 w-4 mr-2" />
                {isLeasing ? "Nuova Richiesta" : "Nuova Perizia"}
              </Button>
            </div>
          </div>

          <FilterBar 
            filters={filters} 
            onFiltersChange={setFilters} 
            isPerito={isPerito} 
          />
          <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
            <span>Congrue: {perizie.filter(p => p.valoreCongruo === "congruo").length}</span>
            <span>Non congrue: {perizie.filter(p => p.valoreCongruo === "non_congruo").length}</span>
          </div>
        </div>

        {/* Kanban Board */}
        <KanbanBoard 
          perizie={(filters.esito && filters.esito !== "tutti") ? perizie.filter(p => p.valoreCongruo === filters.esito) : perizie} 
          isLoading={isLoading} 
          isPerito={isPerito}
          currentUser={user!}
        />
      </main>

      {/* New Perizia Dialog */}
      <NewPeriziaDialog
        open={isNewPeriziaOpen}
        onOpenChange={setIsNewPeriziaOpen}
      />

      {/* Create Leasing Dialog */}
      <CreateLeasingDialog
        open={isCreateLeasingOpen}
        onOpenChange={setIsCreateLeasingOpen}
      />
    </div>
  );
}
