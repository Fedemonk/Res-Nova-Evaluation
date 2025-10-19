import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

type CreateLeasingDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CreateLeasingDialog({ open, onOpenChange }: CreateLeasingDialogProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
    societa: "",
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      await apiRequest("POST", "/api/users/leasing", {
        username: data.username,
        password: data.password,
        fullName: data.fullName,
        societa: data.societa,
      });
    },
    onSuccess: () => {
      toast({
        title: "Utente creato",
        description: "Le credenziali sono state create con successo",
      });
      setFormData({ username: "", password: "", fullName: "", societa: "" });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Errore",
        description: error.message || "Impossibile creare l'utente",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const societaTrimmed = formData.societa.trim();
    if (!societaTrimmed) {
      toast({
        title: "Campo obbligatorio",
        description: "Inserisci la Società di leasing.",
        variant: "destructive",
      });
      return;
    }

    // Opzionale: ulteriori controlli minimi
    // if (formData.password.length < 6) { ... }

    createMutation.mutate({ ...formData, societa: societaTrimmed });
  };

  const handleClose = () => {
    if (!createMutation.isPending) {
      setFormData({ username: "", password: "", fullName: "", societa: "" });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]" data-testid="dialog-create-leasing">
        <DialogHeader>
          <DialogTitle>Crea Credenziali Ente Leasing</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="space-y-2">
            <Label htmlFor="fullName" className="text-sm font-medium">
              Nome Completo <span className="text-destructive">*</span>
            </Label>
            <Input
              id="fullName"
              type="text"
              placeholder="Mario Rossi"
              value={formData.fullName}
              onChange={(e) =>
                setFormData({ ...formData, fullName: e.target.value })
              }
              required
              disabled={createMutation.isPending}
              data-testid="input-leasing-fullname"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="societa" className="text-sm font-medium">
              Società <span className="text-destructive">*</span>
            </Label>
            <Input
              id="societa"
              type="text"
              placeholder="Es. Banca Nova"
              value={formData.societa}
              onChange={(e) =>
                setFormData({ ...formData, societa: e.target.value })
              }
              required
              disabled={createMutation.isPending}
              data-testid="input-leasing-societa"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="username" className="text-sm font-medium">
              Username <span className="text-destructive">*</span>
            </Label>
            <Input
              id="username"
              type="text"
              placeholder="username_leasing"
              value={formData.username}
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
              required
              disabled={createMutation.isPending}
              data-testid="input-leasing-username"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-medium">
              Password <span className="text-destructive">*</span>
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Inserisci password (min 6 caratteri)"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required
              disabled={createMutation.isPending}
              data-testid="input-leasing-password"
            />
            <p className="text-xs text-muted-foreground">
              Assicurati di comunicare la password all'utente leasing
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={createMutation.isPending}
            >
              Annulla
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvataggio...
                </>
              ) : (
                "Crea Utente"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
