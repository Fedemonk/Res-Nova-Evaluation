import { Perizia, User } from "@shared/schema";
import { PeriziaTile } from "./perizia-tile";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Inbox, ClipboardList, Clock, CheckCircle } from "lucide-react";

type KanbanBoardProps = {
  perizie: Perizia[];
  isLoading: boolean;
  isPerito: boolean;
  currentUser: User;
};

export function KanbanBoard({ perizie, isLoading, isPerito, currentUser }: KanbanBoardProps) {
  // Filter perizie by status
  const bozze = perizie.filter((p) => p.status === "bozza");
  const inAttesa = perizie.filter((p) => p.status === "in_attesa");
  const inLavorazione = perizie.filter((p) => p.status === "in_lavorazione");
  const completate = perizie.filter((p) => p.status === "completata");

  // Colonne per ruolo
  const columns = isPerito
    ? [
        {
          id: "in_attesa",
          title: "Accettazione",
          perizie: inAttesa,
          icon: Inbox,
          colorClass: "bg-info/10 border-info/30",
          badgeVariant: "default" as const,
        },
        {
          id: "in_lavorazione",
          title: "In Lavorazione",
          perizie: inLavorazione,
          icon: ClipboardList,
          colorClass: "bg-warning/10 border-warning/30",
          badgeVariant: "default" as const,
        },
        {
          id: "completata",
          title: "Completata",
          perizie: completate,
          icon: CheckCircle,
          colorClass: "bg-success/10 border-success/30",
          badgeVariant: "default" as const,
        },
      ]
    : [
        {
          id: "bozza",
          title: "Bozze",
          perizie: bozze,
          icon: Inbox,
          colorClass: "bg-muted/50 border-muted",
          badgeVariant: "default" as const,
        },
        {
          id: "in_attesa",
          title: "In attesa",
          perizie: inAttesa,
          icon: Clock,
          colorClass: "bg-muted/50 border-muted",
          badgeVariant: "default" as const,
        },
        {
          id: "in_lavorazione",
          title: "In Lavorazione",
          perizie: inLavorazione,
          icon: ClipboardList,
          colorClass: "bg-warning/10 border-warning/30",
          badgeVariant: "default" as const,
        },
        {
          id: "completata",
          title: "Completata",
          perizie: completate,
          icon: CheckCircle,
          colorClass: "bg-success/10 border-success/30",
          badgeVariant: "default" as const,
        },
      ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" data-testid="loading-kanban" />
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {columns.map((column) => {
        const Icon = column.icon;
        return (
          <div key={column.id} className="flex flex-col" data-testid={`column-${column.id}`}>
            {/* Column Header */}
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="h-5 w-5 text-muted-foreground" />
                <h3 className="font-semibold text-foreground">{column.title}</h3>
                <Badge variant={column.badgeVariant} className="ml-2" data-testid={`badge-count-${column.id}`}>
                  {column.perizie.length}
                </Badge>
              </div>
            </div>

            {/* Column Content */}
            <Card className={`flex-1 p-4 min-h-[400px] ${column.colorClass}`}>
              <div className="space-y-3">
                {column.perizie.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Icon className="h-12 w-12 text-muted-foreground/40 mb-3" />
                    <p className="text-sm text-muted-foreground">
                      Nessuna perizia
                    </p>
                  </div>
                ) : (
                  column.perizie.map((perizia) => (
                    <PeriziaTile
                      key={perizia.id}
                      perizia={perizia}
                      isPerito={isPerito}
                      currentUser={currentUser}
                    />
                  ))
                )}
              </div>
            </Card>
          </div>
        );
      })}
    </div>
  );
}
