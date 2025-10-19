import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save, Send } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/use-auth";

const periziaFormSchema = z.object({
  contratto: z.string().min(1, "Contratto richiesto"),
  societa: z.string().min(1, "Società richiesta"),
  richiedente: z.string().min(1, "Richiedente richiesto"),
  dataRichiesta: z.string().optional(), // Campo modificabile come da PDF
  emailNotifica: z.string().email("Email non valida").optional().or(z.literal("")),
  tipo: z.enum(["desk", "full"]),
  categoria: z.enum(["new_business", "remarketing"]),
  conduttore: z.string().optional(),
  fornitore: z.string().optional(),
  importo: z.string().optional(),
  descrizione: z.string().optional(),
  marca: z.string().optional(),
  modello: z.string().optional(),
  matricola: z.string().optional(),
  annoCostruzione: z.string().optional(),
  statoNuovoUsato: z.enum(["N", "U"]).optional(),
  tipologia: z.string().optional(),
  difficoltaAsporto: z.string().optional(),
  ricezione_mercato: z.string().optional(),
  note: z.string().optional(),
  // FULL perizia specific
  dataSopralluogo: z.string().optional(),
  societaSopralluogo: z.string().optional(),
  indirizzoSopralluogo: z.string().optional(),
  referenteSopralluogo: z.string().optional(),
  // Documentation
  documentazione: z.array(z.string()).optional(),
});

type PeriziaFormValues = z.infer<typeof periziaFormSchema>;

type NewPeriziaDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function NewPeriziaDialog({ open, onOpenChange }: NewPeriziaDialogProps) {
  const { toast } = useToast();
  const [saveMode, setSaveMode] = useState<"draft" | "submit">("submit");
  const { user } = useAuth();
  const isLeasing = user?.role === "leasing";
  const actionRef = useRef<"draft" | "submit">("submit");

  const [uploadedDocs, setUploadedDocs] = useState<Record<string, File[]>>({});

  const form = useForm<PeriziaFormValues>({
    resolver: zodResolver(periziaFormSchema),
    defaultValues: {
      // Required
      tipo: "desk",
      categoria: "new_business",
      statoNuovoUsato: "N",
      documentazione: [],
      // Initialize all optional string fields to empty string to keep inputs controlled
      contratto: "",
      societa: "",
      richiedente: "",
      dataRichiesta: "",
      emailNotifica: "",
      conduttore: "",
      fornitore: "",
      importo: "",
      descrizione: "",
      marca: "",
      modello: "",
      matricola: "",
      annoCostruzione: "",
      tipologia: "",
      difficoltaAsporto: "",
      ricezione_mercato: "",
      note: "",
      dataSopralluogo: "",
      societaSopralluogo: "",
      indirizzoSopralluogo: "",
      referenteSopralluogo: "",
    },
  });

  const toBase64 = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // result includes data:...;base64, prefix – strip it
        const base64 = result.split(",")[1] || result;
        resolve(base64);
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });

  const createPeriziaMutation = useMutation({
    mutationFn: async (data: PeriziaFormValues) => {
      const statusToUse = isLeasing && actionRef.current === "draft" ? "bozza" : "in_attesa";
      const payload = {
        ...data,
        status: statusToUse,
        // Normalizza i campi data: vuoto -> undefined/null per coerenza con lo schema server
        dataRichiesta: data.dataRichiesta && data.dataRichiesta.trim() !== "" ? data.dataRichiesta : undefined,
        dataSopralluogo: data.dataSopralluogo && data.dataSopralluogo.trim() !== "" ? data.dataSopralluogo : null,
      };
      const res = await apiRequest("POST", "/api/perizie", payload);
      const created = await res.json();
      return created;
    },
    onSuccess: async (createdPerizia: any) => {
      // After creation, upload selected documents if any
      const uploads: Promise<any>[] = [];
      const selectedDocs = form.getValues("documentazione") || [];
      for (const tipo of selectedDocs) {
        const files = uploadedDocs[tipo] || [];
        if (files.length === 0) continue;
        const payloadFiles = await Promise.all(
          files.map(async (f) => ({
            fileName: f.name,
            contentType: f.type || "application/octet-stream",
            base64: await toBase64(f),
          }))
        );
        uploads.push(
          apiRequest("POST", `/api/perizie/${createdPerizia.id}/allegati`, {
            tipo,
            files: payloadFiles,
          })
        );
      }

      let uploadFailed = false;
      if (uploads.length > 0) {
        try {
          await Promise.all(uploads);
        } catch (e) {
          uploadFailed = true;
          console.error("Upload allegati fallito", e);
        }
      }

      queryClient.invalidateQueries({ queryKey: ["/api/perizie"] });
      toast({
        title: saveMode === "draft" ? "Bozza salvata" : "Perizia creata",
        description:
          saveMode === "draft"
            ? "La perizia è stata salvata come bozza"
            : uploadFailed
            ? "Perizia creata. Attenzione: alcuni allegati non sono stati caricati"
            : "La perizia è stata creata con successo",
      });
      onOpenChange(false);
      form.reset();
      setUploadedDocs({});
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile creare la perizia",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: PeriziaFormValues) => {
    createPeriziaMutation.mutate(data);
  };

  const tipo = form.watch("tipo");
  const categoria = form.watch("categoria");

  const documentOptions = {
    desk_new_business: [
      { value: "offerta", label: "Offerta" },
      { value: "conferma_ordine", label: "Conferma Ordine" },
      { value: "ddc", label: "DDC" },
      { value: "varie", label: "Varie" },
    ],
    desk_remarketing: [
      { value: "fattura", label: "Fattura" },
      { value: "ddc", label: "DDC" },
      { value: "varie", label: "Varie" },
    ],
    full: [
      { value: "offerta", label: "Offerta" },
      { value: "conferma_ordine", label: "Conferma Ordine" },
      { value: "ddc", label: "DDC" },
      { value: "manuale", label: "Manuale" },
      { value: "ddt", label: "DDT" },
      { value: "varie", label: "Varie" },
    ],
  };

  const availableDocs = tipo === "full"
    ? (categoria === "remarketing"
        ? [...documentOptions.full, { value: "fattura", label: "Fattura" }]
        : documentOptions.full)
    : categoria === "new_business"
      ? documentOptions.desk_new_business
      : documentOptions.desk_remarketing;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Nuova Richiesta Perizia</DialogTitle>
          <DialogDescription>
            Compila tutti i campi necessari per creare una nuova perizia
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <Tabs defaultValue="general" className="w-full">
              <TabsList className={`grid w-full ${isLeasing ? "grid-cols-2" : "grid-cols-3"}`}>
                <TabsTrigger value="general">Generale</TabsTrigger>
                {!isLeasing && (
                  <TabsTrigger value="asset">Dettagli Asset</TabsTrigger>
                )}
                <TabsTrigger value="documentation">Documentazione</TabsTrigger>
              </TabsList>

              <TabsContent value="general" className="space-y-4 mt-6">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="contratto"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contratto *</FormLabel>
                        <FormControl>
                          <Input placeholder="A1B55890" {...field} data-testid="input-contratto" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="societa"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Società *</FormLabel>
                        <FormControl>
                          <Input placeholder="Banca Nova" {...field} data-testid="input-societa" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="richiedente"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Richiedente *</FormLabel>
                        <FormControl>
                          <Input placeholder="Mario Rossi" {...field} data-testid="input-richiedente" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="dataRichiesta"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data Richiesta</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-data-richiesta" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="emailNotifica"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Notifica (opzionale)</FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="mario.rossi@example.com" 
                            {...field} 
                            data-testid="input-email-notifica" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="importo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Importo (€)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="125000.00" {...field} data-testid="input-importo" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tipo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipo Perizia *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-tipo">
                              <SelectValue placeholder="Seleziona tipo" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="desk">DESK</SelectItem>
                            <SelectItem value="full">FULL</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="categoria"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categoria *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-categoria">
                              <SelectValue placeholder="Seleziona categoria" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="new_business">New Business</SelectItem>
                            <SelectItem value="remarketing">Remarketing</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="conduttore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Conduttore</FormLabel>
                        <FormControl>
                          <Input placeholder="Federico Srl" {...field} data-testid="input-conduttore" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="fornitore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fornitore</FormLabel>
                        <FormControl>
                          <Input placeholder="Nunzio Srl" {...field} data-testid="input-fornitore" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="note"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Note</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="La pratica è urgente, contattare Mario Rossi al numero 981-887788" 
                            className="min-h-24" 
                            {...field} 
                            data-testid="textarea-note"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {tipo === "full" && (
                  <div className="space-y-4 pt-4 border-t">
                    <h3 className="text-sm font-semibold text-foreground">Dati Sopralluogo</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="dataSopralluogo"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Data Sopralluogo</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} data-testid="input-data-sopralluogo" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="societaSopralluogo"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Società Sopralluogo</FormLabel>
                            <FormControl>
                              <Input placeholder="F.I.S. Ingranaggi S.r.l." {...field} data-testid="input-societa-sopralluogo" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="indirizzoSopralluogo"
                        render={({ field }) => (
                          <FormItem className="col-span-2">
                            <FormLabel>Indirizzo Sopralluogo</FormLabel>
                            <FormControl>
                              <Input placeholder="Via Erio Benassi, 10 – 42124 Reggio Emilia (RE)" {...field} data-testid="input-indirizzo-sopralluogo" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="referenteSopralluogo"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Referente Sopralluogo</FormLabel>
                            <FormControl>
                              <Input placeholder="Mario Rossi" {...field} data-testid="input-referente-sopralluogo" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="asset" className="space-y-4 mt-6">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="descrizione"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Descrizione</FormLabel>
                        <FormControl>
                          <Input placeholder="Un tornio per metallo" {...field} data-testid="input-descrizione" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="marca"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Marca</FormLabel>
                        <FormControl>
                          <Input placeholder="Okuma" {...field} data-testid="input-marca" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="modello"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Modello</FormLabel>
                        <FormControl>
                          <Input placeholder="OPK500" {...field} data-testid="input-modello" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="matricola"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Matricola</FormLabel>
                        <FormControl>
                          <Input placeholder="12345" {...field} data-testid="input-matricola" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="annoCostruzione"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Anno di Costruzione</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="2024" {...field} data-testid="input-anno" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="statoNuovoUsato"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stato</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-stato">
                              <SelectValue placeholder="Seleziona stato" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="N">Nuovo</SelectItem>
                            <SelectItem value="U">Usato</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tipologia"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipologia</FormLabel>
                        <FormControl>
                          <Input placeholder="Strumentale" {...field} data-testid="input-tipologia" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="difficoltaAsporto"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Difficoltà Asporto</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-difficolta">
                              <SelectValue placeholder="Seleziona difficoltà" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Semplice">Semplice</SelectItem>
                            <SelectItem value="Media">Media</SelectItem>
                            <SelectItem value="Elevato">Elevato</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="ricezione_mercato"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Ricezione Mercato</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-mercato">
                              <SelectValue placeholder="Seleziona ricezione" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Ricettivo">Ricettivo</SelectItem>
                            <SelectItem value="Non ricettivo">Non ricettivo</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>

              <TabsContent value="documentation" className="space-y-4 mt-6">
                <FormField
                  control={form.control}
                  name="documentazione"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-base">Documenti</FormLabel>
                      <div className="space-y-3 mt-4">
                        {availableDocs.map((doc) => (
                          <div key={doc.value} className="space-y-2">
                            <FormField
                              control={form.control}
                              name="documentazione"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(doc.value)}
                                      onCheckedChange={(checked) => {
                                        const value = field.value || [];
                                        const next = checked
                                          ? [...value, doc.value]
                                          : value.filter((v) => v !== doc.value);
                                        field.onChange(next);
                                        // Clear uploaded files if unchecked
                                        if (!checked) {
                                          setUploadedDocs((prev) => {
                                            const copy = { ...prev };
                                            delete copy[doc.value];
                                            return copy;
                                          });
                                        }
                                      }}
                                      data-testid={`checkbox-${doc.value}`}
                                    />
                                  </FormControl>
                                  <FormLabel className="font-normal text-sm cursor-pointer">
                                    {doc.label}
                                  </FormLabel>
                                </FormItem>
                              )}
                            />

                            {/* File input - shown when selected */}
                            {(form.getValues("documentazione") || []).includes(doc.value) && (
                              <div className="pl-8">
                                <Input
                                  type="file"
                                  multiple
                                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xlsx,.csv"
                                  onChange={(e) => {
                                    const files = Array.from(e.target.files || []);
                                    setUploadedDocs((prev) => ({
                                      ...prev,
                                      [doc.value]: files,
                                    }));
                                  }}
                                  data-testid={`fileinput-${doc.value}`}
                                />
                                <p className="text-muted-foreground text-xs mt-1">
                                  Carica file per {doc.label} (PDF, immagini, documenti)
                                </p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </FormItem>
                  )}
                />
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-3 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={createPeriziaMutation.isPending}
                data-testid="button-cancel"
              >
                Annulla
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  actionRef.current = "draft";
                  setSaveMode("draft");
                  form.handleSubmit(handleSubmit)();
                }}
                disabled={createPeriziaMutation.isPending}
                data-testid="button-save-draft"
              >
                {createPeriziaMutation.isPending && saveMode === "draft" ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Salva Bozza
              </Button>
              <Button
                type="submit"
                onClick={() => {
                  actionRef.current = "submit";
                  setSaveMode("submit");
                }}
                disabled={createPeriziaMutation.isPending}
                data-testid="button-submit-perizia"
              >
                {createPeriziaMutation.isPending && saveMode === "submit" ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Invia Richiesta
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
