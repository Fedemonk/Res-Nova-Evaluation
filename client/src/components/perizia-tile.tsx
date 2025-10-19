import { useState } from "react";
import { Perizia, User as UserType } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "wouter";
import { 
  Building2, 
  User, 
  Calendar, 
  Euro, 
  ArrowRight,
  FileText,
  Edit,
  MoreVertical,
  MessageSquare,
  Save,
  Trash,
  Send
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
// remove: import { format } from "date-fns";
// remove: import { it } from "date-fns/locale";
import { ChatDialog } from "./chat-dialog";
import { EditDraftPeriziaDialog } from "./edit-draft-perizia-dialog";
import { safeFormatDate } from "@/lib/date";

type PeriziaTileProps = {
  perizia: Perizia;
  isPerito: boolean;
  currentUser: UserType;
};

export function PeriziaTile({ perizia, isPerito, currentUser }: PeriziaTileProps) {
  const { toast } = useToast();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [note, setNote] = useState(perizia.note || "");
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Helper per calcolare le iniziali da un nome/società
  const getInitials = (name: string) =>
    name
      ? name
          .split(" ")
          .filter(Boolean)
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2)
      : "";
  
  // Se l'utente è perito, l'altra parte è l'ente leasing: usa societa/richiedente.
  // Se l'utente è leasing, l'altra parte è il perito: usa "PE" come iniziali generiche.
  const otherInitials = isPerito
    ? getInitials(perizia.societa || perizia.richiedente || "Ente Leasing")
    : "PE";

  const otherName = isPerito
    ? (perizia.societa || perizia.richiedente || "Ente Leasing")
    : "Perito";
  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      await apiRequest("PATCH", `/api/perizie/${perizia.id}/status`, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/perizie"] });
      toast({
        title: "Stato aggiornato",
        description: "Lo stato della perizia è stato aggiornato con successo",
      });
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile aggiornare lo stato della perizia",
        variant: "destructive",
      });
    },
  });

  const deletePeriziaMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/perizie/${perizia.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/perizie"] });
      toast({ title: "Bozza eliminata", description: "La bozza è stata eliminata" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile eliminare la bozza", variant: "destructive" });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async (noteText: string) => {
      await apiRequest("PATCH", `/api/perizie/${perizia.id}/note`, { note: noteText });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/perizie"] });
      setIsEditingNote(false);
      toast({
        title: "Nota salvata",
        description: "La nota è stata salvata con successo",
      });
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile salvare la nota",
        variant: "destructive",
      });
    },
  });

  const handleDownloadPDF = async () => {
    try {
      const response = await fetch(`/api/perizie/${perizia.id}/pdf`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `perizia_${perizia.contratto}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "PDF scaricato",
        description: `Perizia ${perizia.contratto} scaricata con successo`,
      });
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile scaricare il PDF",
        variant: "destructive",
      });
    }
  };

  const tipoBadgeColors = {
    desk: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    full: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  };

  const categoriaBadgeColors = {
    new_business: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    remarketing: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  };

  const getNextStatus = (currentStatus: string) => {
    // Workflow PDF: in_attesa → in_lavorazione → completata
    const workflow = ["in_attesa", "in_lavorazione", "completata"];
    const currentIndex = workflow.indexOf(currentStatus);
    return currentIndex < workflow.length - 1 ? workflow[currentIndex + 1] : null;
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      in_attesa: "Accetta",
      in_lavorazione: "Completa",
      completata: "Completata",
    };
    return labels[status] || "Avanza";
  };

  const nextStatus = getNextStatus(perizia.status);

  return (
    <Card 
      className="p-4 hover:shadow-lg transition-shadow border-l-4 border-l-primary hover-elevate"
      data-testid={`card-perizia-${perizia.contratto}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="font-mono text-sm font-semibold text-foreground mb-1" data-testid={`text-contratto-${perizia.contratto}`}>
            {perizia.contratto}
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge className={tipoBadgeColors[perizia.tipo as keyof typeof tipoBadgeColors]} data-testid="badge-tipo">
              {perizia.tipo.toUpperCase()}
            </Badge>
            <Badge className={categoriaBadgeColors[perizia.categoria as keyof typeof categoriaBadgeColors]} data-testid="badge-categoria">
              {perizia.categoria === "new_business" ? "New Business" : "Remarketing"}
            </Badge>
          </div>
        </div>

        {(isPerito || perizia.status === "in_lavorazione" || perizia.status === "completata") && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="button-menu">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isPerito && (
                <DropdownMenuItem asChild data-testid="menu-view">
                  <Link href={`/perizie/${perizia.id}`} className="flex items-center">
                    <FileText className="h-4 w-4 mr-2" />
                    Visualizza Dettagli
                  </Link>
                </DropdownMenuItem>
              )}
              {perizia.status === "in_lavorazione" && (
                <DropdownMenuItem onClick={() => setIsChatOpen(true)} data-testid="menu-chat">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Finestra di dialogo
                </DropdownMenuItem>
              )}
              {perizia.status === "completata" && (
                <DropdownMenuItem asChild data-testid="menu-download">
                  <button onClick={handleDownloadPDF} className="w-full flex items-center">
                    <FileText className="h-4 w-4 mr-2" />
                    Scarica PDF
                  </button>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Details */}
      <div className="space-y-2 text-sm mb-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Building2 className="h-4 w-4" />
          <span className="truncate" data-testid="text-societa">{perizia.societa}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <User className="h-4 w-4" />
          <span className="truncate" data-testid="text-richiedente">{perizia.richiedente}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span data-testid="text-data">
            {(() => {
              const rawDate = perizia.dataRichiesta ?? perizia.createdAt;
              return safeFormatDate(rawDate, "-");
            })()}
          </span>
        </div>
        {perizia.importo && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Euro className="h-4 w-4" />
            <span className="font-medium text-foreground" data-testid="text-importo">
              €{parseFloat(perizia.importo).toLocaleString("it-IT", { minimumFractionDigits: 2 })}
            </span>
          </div>
        )}
      </div>

      {/* Note editabili (solo leasing) */}
      {!isPerito && (
        <div className="mb-4 pt-4 border-t">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-foreground">Note</label>
            {!isEditingNote && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditingNote(true)}
                disabled={updateNoteMutation.isPending}
                className="h-7 hover-elevate active-elevate-2"
                data-testid="button-edit-note"
              >
                <Edit className="h-3 w-3 mr-1" />
                Modifica
              </Button>
            )}
          </div>
          {isEditingNote ? (
            <div className="space-y-2">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Aggiungi note personali..."
                className="min-h-[80px] resize-none text-sm"
                data-testid="textarea-note"
              />
              <div className="flex gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => updateNoteMutation.mutate(note)}
                  disabled={updateNoteMutation.isPending}
                  className="hover-elevate active-elevate-2"
                  data-testid="button-save-note"
                >
                  <Save className="h-3 w-3 mr-1" />
                  Salva
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setNote(perizia.note || "");
                    setIsEditingNote(false);
                  }}
                  disabled={updateNoteMutation.isPending}
                  className="hover-elevate active-elevate-2"
                  data-testid="button-cancel-note"
                >
                  Annulla
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="text-note-display">
              {perizia.note || "Nessuna nota"}
            </p>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2">
        {isPerito && perizia.status === "in_lavorazione" && (
          <Link href={`/perizie/${perizia.id}`}>
            <Button
              variant="outline"
              className="w-full hover-elevate active-elevate-2"
              size="sm"
              data-testid="button-edit-details"
            >
              <Edit className="h-4 w-4 mr-2" />
              Modifica Dettagli
            </Button>
          </Link>
        )}
        
        {isPerito && nextStatus && (
          <Button
            onClick={() => updateStatusMutation.mutate(nextStatus)}
            disabled={updateStatusMutation.isPending}
            className="w-full hover-elevate active-elevate-2"
            size="sm"
            data-testid="button-advance-status"
          >
            {getStatusLabel(perizia.status)}
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        )}

        {isPerito && perizia.status === "completata" && (
          <Button
            onClick={() => updateStatusMutation.mutate("in_lavorazione")}
            disabled={updateStatusMutation.isPending}
            className="w-full hover-elevate active-elevate-2"
            size="sm"
            data-testid="button-reopen-work"
          >
            Rimetti in lavorazione
          </Button>
        )}
        
        {!isPerito && perizia.status === "bozza" && (
          <>
            <Button
              onClick={() => setIsEditOpen(true)}
              variant="outline"
              disabled={deletePeriziaMutation.isPending || updateStatusMutation.isPending}
              className="w-full hover-elevate active-elevate-2"
              size="sm"
              data-testid="button-edit-draft"
            >
              <Edit className="h-4 w-4 mr-2" />
              Modifica Bozza
            </Button>
            <Button
              onClick={() => {
                if (window.confirm("Confermi l'eliminazione della bozza?")) {
                  deletePeriziaMutation.mutate();
                }
              }}
              variant="outline"
              disabled={deletePeriziaMutation.isPending || updateStatusMutation.isPending}
              className="w-full hover-elevate active-elevate-2"
              size="sm"
              data-testid="button-delete-draft"
            >
              <Trash className="h-4 w-4 mr-2" />
              Elimina Bozza
            </Button>
            <Button
              onClick={() => updateStatusMutation.mutate("in_attesa")}
              disabled={updateStatusMutation.isPending}
              className="w-full hover-elevate active-elevate-2"
              size="sm"
              data-testid="button-submit-draft"
            >
              Invia Richiesta
              <Send className="h-4 w-4 ml-2" />
            </Button>
          </>
        )}
      </div>

      {!isPerito && perizia.status === "completata" && (
        <Button
          onClick={handleDownloadPDF}
          variant="outline"
          className="w-full mt-2 hover-elevate active-elevate-2"
          size="sm"
          data-testid="button-download-pdf"
        >
          <FileText className="h-4 w-4 mr-2" />
          Scarica PDF
        </Button>
      )}

      <ChatDialog
         periziaId={perizia.id}
         open={isChatOpen}
         onOpenChange={setIsChatOpen}
         currentUser={currentUser}
         otherInitials={otherInitials}
         otherName={otherName}
       />

      {/* Edit Draft Dialog */}
      {!isPerito && (
        <EditDraftPeriziaDialog perizia={perizia} open={isEditOpen} onOpenChange={setIsEditOpen} />
      )}
    </Card>
  );
}
