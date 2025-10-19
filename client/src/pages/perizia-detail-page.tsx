import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Perizia } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Save, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { safeFormatDate, safeToDateInputValue } from "@/lib/date";

// Schema per modifica perizia in lavorazione
const periziaDetailSchema = z.object({
  // Descrizione
  descrizione: z.string().optional(),
  marca: z.string().optional(),
  modello: z.string().optional(),
  matricola: z.string().optional(),
  annoCostruzione: z.string().optional(),
  statoNuovoUsato: z.enum(["N", "U"]).optional().or(z.literal("")).transform(val => val === "" ? undefined : val),
  
  // Classificazione
  tipologia: z.string().optional(),
  difficoltaAsporto: z.string().optional(),
  ricezione_mercato: z.string().optional(),
  
  // Descrizioni dettagliate
  descrizioneCespite: z.string().optional(),
  noteRicollocamento: z.string().optional(),
  noteAdempimenti: z.string().optional(),
  noteAttenzionare: z.string().optional(),
  
  // Note in evidenza
  dichiarazioneRegolare: z.string().optional(),
  beneAssemblatoCostruttoreNonConosciuto: z.string().optional(),
  
  // Stato conformità
  statoConformita: z.enum(["conforme", "non_conforme_lieve", "non_conforme_grave"]).optional().or(z.literal("")).transform(val => val === "" ? undefined : val),
  
  // Valutazioni
  valoreCongruo: z.string().optional(),
  prezzoCongruo: z.string().optional(),
  valoreCommerciante: z.string().optional(),
  valoreUtilizzatore: z.string().optional(),
  classificazione: z.string().optional(),
  impattoAmbientale: z.enum(["SI", "NO"]).optional().or(z.literal("")).transform(val => val === "" ? undefined : val),
  ddcRegolare: z.enum(["SI", "NO", "NON PERTINENTE"]).optional().or(z.literal("")).transform(val => val === "" ? undefined : val),
  
  // Tabelle depreciation (JSON)
  depreciazioneUtilizzatore: z.string().optional(), // JSON string: {"anno1": 14, "anno2": 9, ...}
  depreciazioneCommerciante: z.string().optional(),
  
  // Sopralluogo (solo FULL)
  dataSopralluogo: z.string().optional(),
  societaSopralluogo: z.string().optional(),
  indirizzoSopralluogo: z.string().optional(),
  referenteSopralluogo: z.string().optional(),
  descrizioneSopralluogo: z.string().optional(),
});

type PeriziaDetailValues = z.infer<typeof periziaDetailSchema>;

export default function PeriziaDetailPage() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  // Upload UI local state
  const [selectedDocType, setSelectedDocType] = useState<string>("");
  const [customDocType, setCustomDocType] = useState<string>("");
  const [docFiles, setDocFiles] = useState<File[]>([]);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

  const toBase64 = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1] || result;
        resolve(base64);
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });

  const uploadDocsMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Perizia ID mancante");
      const tipo = (selectedDocType === "altro" ? customDocType.trim() : selectedDocType).trim();
      if (!tipo) {
        toast({ title: "Tipo documento mancante", description: "Seleziona o inserisci il tipo", variant: "destructive" });
        throw new Error("Tipo documento mancante");
      }
      if (docFiles.length === 0) {
        toast({ title: "Nessun file", description: "Seleziona almeno un file da caricare", variant: "destructive" });
        throw new Error("Nessun file");
      }
      const payloadFiles = await Promise.all(
        docFiles.map(async (f) => ({
          fileName: f.name,
          contentType: f.type || "application/octet-stream",
          base64: await toBase64(f),
        }))
      );
      const res = await apiRequest("POST", `/api/perizie/${id}/allegati`, { tipo, files: payloadFiles });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Errore upload documenti");
      }
      return res.json();
    },
    onSuccess: (_data) => {
      const tipo = selectedDocType === "altro" ? customDocType.trim() : selectedDocType;
      toast({ title: "Allegati caricati", description: `Caricati ${docFiles.length} file per "${tipo}"` });
      setDocFiles([]);
      setCustomDocType("");
      queryClient.invalidateQueries({ queryKey: ["/api/perizie", id] });
    },
    onError: (error: any) => {
      toast({ title: "Errore", description: error?.message || "Impossibile caricare i documenti", variant: "destructive" });
    },
  });

  const uploadPhotosMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Perizia ID mancante");
      if (photoFiles.length === 0) {
        toast({ title: "Nessun file", description: "Seleziona almeno una foto", variant: "destructive" });
        throw new Error("Nessun file foto");
      }
      const payloadFiles = await Promise.all(
        photoFiles.map(async (f) => ({
          fileName: f.name,
          contentType: f.type || "image/jpeg",
          base64: await toBase64(f),
        }))
      );
      const res = await apiRequest("POST", `/api/perizie/${id}/allegati`, { tipo: "foto", files: payloadFiles });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Errore upload foto");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Foto caricate", description: `Caricate ${photoFiles.length} foto` });
      setPhotoFiles([]);
      queryClient.invalidateQueries({ queryKey: ["/api/perizie", id] });
    },
    onError: (error: any) => {
      toast({ title: "Errore", description: error?.message || "Impossibile caricare le foto", variant: "destructive" });
    },
  });

  // Download ZIP degli allegati (client-side via JSZip CDN)
  const ensureJSZip = async () => {
    const w: any = window as any;
    if (w.JSZip) return w.JSZip;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
      script.onload = () => resolve(null);
      script.onerror = () => reject(new Error("Impossibile caricare JSZip"));
      document.head.appendChild(script);
    });
    return (window as any).JSZip;
  };

  const downloadZipAllegati = async () => {
    try {
      const allegati: Record<string, { fileName: string; contentType: string; base64: string; uploadedAt?: string }[]> = (perizia as any)?.allegati || {};
      const keys = Object.keys(allegati || {});
      if (keys.length === 0) {
        toast({ title: "Nessun allegato", description: "Non ci sono documenti da scaricare", variant: "destructive" });
        return;
      }
      const JSZip = await ensureJSZip();
      const zip = new JSZip();
      const root = zip.folder("allegati");
      for (const tipo of keys) {
        const files = allegati[tipo] || [];
        for (const f of files) {
          const safeName = (f.fileName || `${tipo}-${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, "_");
          root.file(`${tipo}__${safeName}`, f.base64, { base64: true });
        }
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const safe = `allegati_${((perizia as any)?.contratto || (perizia as any)?.id || id).replace(/[^a-zA-Z0-9_-]/g, "_")}.zip`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = safe;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      toast({ title: "Errore", description: "Impossibile generare lo ZIP", variant: "destructive" });
    }
  };

  // Redirect se non perito
  if (user?.role !== "perito") {
    navigate("/");
    return <div>Reindirizzamento...</div>;
  }

  const { data: perizia, isLoading } = useQuery<Perizia>({
    queryKey: ["/api/perizie", id],
    queryFn: async () => {
      const response = await fetch(`/api/perizie/${id}`);
      if (!response.ok) throw new Error("Perizia non trovata");
      return response.json();
    },
  });

  const form = useForm<PeriziaDetailValues>({
    resolver: zodResolver(periziaDetailSchema),
    values: perizia ? {
      descrizione: perizia.descrizione || "",
      marca: perizia.marca || "",
      modello: perizia.modello || "",
      matricola: perizia.matricola || "",
      annoCostruzione: perizia.annoCostruzione?.toString() || "",
      statoNuovoUsato: perizia.statoNuovoUsato as "N" | "U" | undefined,
      tipologia: perizia.tipologia || "",
      difficoltaAsporto: perizia.difficoltaAsporto || "",
      ricezione_mercato: perizia.ricezione_mercato || "",
      descrizioneCespite: perizia.descrizioneCespite || "",
      noteRicollocamento: perizia.noteRicollocamento || "",
      noteAdempimenti: perizia.noteAdempimenti || "",
      noteAttenzionare: perizia.noteAttenzionare || "",
      dichiarazioneRegolare: perizia.dichiarazioneRegolare || "",
      beneAssemblatoCostruttoreNonConosciuto: perizia.beneAssemblatoCostruttoreNonConosciuto || "",
      statoConformita: perizia.statoConformita as "conforme" | "non_conforme_lieve" | "non_conforme_grave" | undefined,
      valoreCongruo: perizia.valoreCongruo || "",
      prezzoCongruo: perizia.prezzoCongruo?.toString() || "",
      valoreCommerciante: perizia.valoreCommerciante?.toString() || "",
      valoreUtilizzatore: perizia.valoreUtilizzatore?.toString() || "",
      classificazione: perizia.classificazione?.toString() || "",
      impattoAmbientale: perizia.impattoAmbientale as "SI" | "NO" | undefined,
      ddcRegolare: perizia.ddcRegolare as "SI" | "NO" | "NON PERTINENTE" | undefined,
      depreciazioneUtilizzatore: perizia.depreciazioneUtilizzatore ? JSON.stringify(perizia.depreciazioneUtilizzatore) : "",
      depreciazioneCommerciante: perizia.depreciazioneCommerciante ? JSON.stringify(perizia.depreciazioneCommerciante) : "",
      dataSopralluogo: safeToDateInputValue(perizia.dataSopralluogo),
      societaSopralluogo: perizia.societaSopralluogo || "",
      indirizzoSopralluogo: perizia.indirizzoSopralluogo || "",
      referenteSopralluogo: perizia.referenteSopralluogo || "",
      descrizioneSopralluogo: perizia.descrizioneSopralluogo || "",
    } : undefined,
  });

  // Display dinamico dello Score operazione nella Sintesi
  const scoreOperazioneDisplay = (function(){
    const v = form.watch("classificazione");
    return v && v !== "" ? Number(v) : perizia?.classificazione;
  })();

  const updatePeriziaMutation = useMutation({
    mutationFn: async (data: PeriziaDetailValues) => {
      try {
        // Parse JSON fields with validation
        const payload = {
          ...data,
          depreciazioneUtilizzatore: data.depreciazioneUtilizzatore ? JSON.parse(data.depreciazioneUtilizzatore) : null,
          depreciazioneCommerciante: data.depreciazioneCommerciante ? JSON.parse(data.depreciazioneCommerciante) : null,
        };
        await apiRequest("PATCH", `/api/perizie/${id}`, payload);
      } catch (error) {
        if (error instanceof SyntaxError) {
          throw new Error("JSON non valido nelle tabelle depreciation. Usa formato: {\"anno1\": 14, \"anno2\": 9, ...}");
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/perizie"] });
      toast({
        title: "Perizia aggiornata",
        description: "I dettagli della perizia sono stati salvati con successo",
      });
      // Auto-redirect alla dashboard
      setTimeout(() => navigate("/"), 800);
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile aggiornare la perizia",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!perizia) {
    return <div>Perizia non trovata</div>;
  }

  return (
    <div className="container mx-auto px-6 py-8">
      <Button
        variant="ghost"
        onClick={() => navigate("/")}
        className="mb-6"
        data-testid="button-back"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Torna alla Dashboard
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Dettaglio Perizia - {perizia.contratto}
        </h1>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Badge>{perizia.tipo.toUpperCase()}</Badge>
            <Badge>{perizia.categoria === "new_business" ? "New Business" : "Remarketing"}</Badge>
            <Badge variant="outline">{perizia.societa}</Badge>
            {typeof perizia.classificazione === "number" && (
              <Badge variant="outline">Score operazione: {perizia.classificazione}/10</Badge>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            {perizia.dataAccettazione && (
              <div className="flex items-center gap-1">
                <span className="font-medium">Data Accettazione:</span>
                <span>{safeFormatDate(perizia.dataAccettazione)}</span>
              </div>
            )}
            {perizia.dataConclusione && (
              <div className="flex items-center gap-1">
                <span className="font-medium">Data Conclusione:</span>
                <span>{safeFormatDate(perizia.dataConclusione)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((data) => updatePeriziaMutation.mutate(data))} className="space-y-6">
          
          {/* Descrizione */}
          <Card>
            <CardHeader>
              <CardTitle>Descrizione</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="descrizione"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrizione</FormLabel>
                    <FormControl>
                      <Input placeholder="Un tornio per metallo" {...field} />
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
                      <Input placeholder="Okuma" {...field} />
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
                      <Input placeholder="OPK500" {...field} />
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
                      <Input placeholder="12345" {...field} />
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
                      <Input type="number" placeholder="2024" {...field} />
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
                    <FormLabel>Stato Nuovo/Usato</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleziona stato" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="N">Nuovo (N)</SelectItem>
                        <SelectItem value="U">Usato (U)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Sintesi */}
          <Card>
            <CardHeader>
              <CardTitle>Sintesi</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="classificazione"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Score operazione</FormLabel>
                    <FormControl>
                      <Input type="number" min="1" max="10" placeholder="9" {...field} data-testid="input-classificazione" />
                    </FormControl>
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
                      <Input placeholder="Strumentale" {...field} />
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
                    <FormControl>
                      <Input placeholder="Semplice" {...field} />
                    </FormControl>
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
                    <FormControl>
                      <Input placeholder="Ricettivo" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="ddcRegolare"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>DDC Regolare</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-ddc-regolare">
                          <SelectValue placeholder="Seleziona" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="SI">SI</SelectItem>
                        <SelectItem value="NO">NO</SelectItem>
                        <SelectItem value="NON PERTINENTE">NON PERTINENTE</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Descrizioni Dettagliate */}
          <Card>
            <CardHeader>
              <CardTitle>Descrizioni Dettagliate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="descrizioneCespite"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrizione Cespite</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Un tornio per metallo, prodotto da Okuma, modello OPK500, gestito da CNC Fanuc..."
                        rows={4}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="noteRicollocamento"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Note Ricollocamento</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Si tratta di bene destinato ad un mercato secondario ricettivo..."
                        rows={3}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="noteAdempimenti"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Note Adempimenti</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Si tratta di bene soggetto e regolamentato dalla direttiva macchine..."
                        rows={3}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

            </CardContent>
          </Card>

          {/* Note in Evidenza */}
          {perizia.tipo !== "full" && (
            <Card>
              <CardHeader>
                <CardTitle>Note in Evidenza</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="prezzoCongruo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Prezzo Congruo (€)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="125000.00" {...field} data-testid="input-prezzo-congruo" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dichiarazioneRegolare"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dichiarazione Regolare</FormLabel>
                      <FormControl>
                        <Input placeholder="Inserisci se la dichiarazione è regolare" {...field} data-testid="input-dichiarazione-regolare" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="beneAssemblatoCostruttoreNonConosciuto"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Bene Assemblato da Costruttore Non Conosciuto</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Dettagli sul bene assemblato da costruttore non conosciuto"
                          rows={2}
                          {...field} 
                          data-testid="input-bene-assemblato"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
           )}
  
           {/* Valutazioni */}
          <Card>
            <CardHeader>
              <CardTitle>Valutazioni</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              {perizia?.categoria !== "remarketing" && (
                <FormField
                  control={form.control}
                  name="valoreCongruo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valore Congruo</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleziona" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="congruo">Congruo</SelectItem>
                          <SelectItem value="non_congruo">Non Congruo</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}




              <FormField
                control={form.control}
                name="impattoAmbientale"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Impatto Ambientale</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-impatto-ambientale">
                          <SelectValue placeholder="Seleziona" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="SI">SI</SelectItem>
                        <SelectItem value="NO">NO</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Tabelle deprezzamento - Visual Table Format */}
          <Card>
            <CardHeader>
              <CardTitle>Tabelle deprezzamento</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">Percentuali di deprezzamento per anno</p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Valore di vendita a utilizzatore finale */}
              <FormField
                control={form.control}
                name="depreciazioneUtilizzatore"
                render={({ field }) => {
                  const parseValues = (jsonStr: string) => {
                    try {
                      const parsed = jsonStr ? JSON.parse(jsonStr) : {};
                      return {
                        anno1: parsed.anno1 || "",
                        anno2: parsed.anno2 || "",
                        anno3: parsed.anno3 || "",
                        anno4: parsed.anno4 || "",
                        anno5: parsed.anno5 || "",
                      };
                    } catch {
                      return { anno1: "", anno2: "", anno3: "", anno4: "", anno5: "" };
                    }
                  };

                  const values = parseValues(field.value || "");

                  const updateValue = (anno: string, value: string) => {
                    const current = parseValues(field.value || "");
                    current[anno as keyof typeof current] = value;
                    const filtered = Object.fromEntries(
                      Object.entries(current).filter(([_, v]) => v !== "")
                    );
                    field.onChange(Object.keys(filtered).length > 0 ? JSON.stringify(filtered) : "");
                  };

                  return (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Deprezzamento per utilizzatore finale (%)</FormLabel>
                      <FormControl>
                        <div className="overflow-hidden rounded-lg border border-border">
                          <table className="w-full">
                            <thead>
                              <tr className="bg-muted/50">
                                <th className="border-r border-border p-3 text-center font-semibold text-sm">Anno 1</th>
                                <th className="border-r border-border p-3 text-center font-semibold text-sm">Anno 2</th>
                                <th className="border-r border-border p-3 text-center font-semibold text-sm">Anno 3</th>
                                <th className="border-r border-border p-3 text-center font-semibold text-sm">Anno 4</th>
                                <th className="p-3 text-center font-semibold text-sm">Anno 5</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td className="border-r border-border p-2">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="14"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno1}
                                    onChange={(e) => updateValue("anno1", e.target.value)}
                                  />
                                </td>
                                <td className="border-r border-border p-2">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="9"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno2}
                                    onChange={(e) => updateValue("anno2", e.target.value)}
                                  />
                                </td>
                                <td className="border-r border-border p-2">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="6"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno3}
                                    onChange={(e) => updateValue("anno3", e.target.value)}
                                  />
                                </td>
                                <td className="border-r border-border p-2">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="5"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno4}
                                    onChange={(e) => updateValue("anno4", e.target.value)}
                                  />
                                </td>
                                <td className="p-2">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="5"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno5}
                                    onChange={(e) => updateValue("anno5", e.target.value)}
                                  />
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              {/* Valore di vendita a commercianti */}
              <FormField
                control={form.control}
                name="depreciazioneCommerciante"
                render={({ field }) => {
                  const parseValues = (jsonStr: string) => {
                    try {
                      const parsed = jsonStr ? JSON.parse(jsonStr) : {};
                      return {
                        anno1: parsed.anno1 || "",
                        anno2: parsed.anno2 || "",
                        anno3: parsed.anno3 || "",
                        anno4: parsed.anno4 || "",
                        anno5: parsed.anno5 || "",
                      };
                    } catch {
                      return { anno1: "", anno2: "", anno3: "", anno4: "", anno5: "" };
                    }
                  };

                  const values = parseValues(field.value || "");

                  const updateValue = (anno: string, value: string) => {
                    const current = parseValues(field.value || "");
                    current[anno as keyof typeof current] = value;
                    const filtered = Object.fromEntries(
                      Object.entries(current).filter(([_, v]) => v !== "")
                    );
                    field.onChange(Object.keys(filtered).length > 0 ? JSON.stringify(filtered) : "");
                  };

                  return (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Deprezzamento per commercianti (%)</FormLabel>
                      <FormControl>
                        <div className="overflow-hidden rounded-lg border border-border">
                          <table className="w-full">
                            <thead>
                              <tr className="bg-muted/50">
                                <th className="border-r border-border p-3 text-center font-semibold text-sm">Anno 1</th>
                                <th className="border-r border-border p-3 text-center font-semibold text-sm">Anno 2</th>
                                <th className="border-r border-border p-3 text-center font-semibold text-sm">Anno 3</th>
                                <th className="border-r border-border p-3 text-center font-semibold text-sm">Anno 4</th>
                                <th className="p-3 text-center font-semibold text-sm">Anno 5</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td className="border-r border-border p-2">
                                  <Input
                                    type="number"
                                    placeholder="10"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno1}
                                    onChange={(e) => updateValue("anno1", e.target.value)}
                                  />
                                </td>
                                <td className="border-r border-border p-2">
                                  <Input
                                    type="number"
                                    placeholder="5"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno2}
                                    onChange={(e) => updateValue("anno2", e.target.value)}
                                  />
                                </td>
                                <td className="border-r border-border p-2">
                                  <Input
                                    type="number"
                                    placeholder="2"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno3}
                                    onChange={(e) => updateValue("anno3", e.target.value)}
                                  />
                                </td>
                                <td className="border-r border-border p-2">
                                  <Input
                                    type="number"
                                    placeholder="1"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno4}
                                    onChange={(e) => updateValue("anno4", e.target.value)}
                                  />
                                </td>
                                <td className="p-2">
                                  <Input
                                    type="number"
                                    placeholder="1"
                                    className="text-center border-0 focus-visible:ring-1"
                                    value={values.anno5}
                                    onChange={(e) => updateValue("anno5", e.target.value)}
                                  />
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />
            </CardContent>
          </Card>

          {/* Dati Sopralluogo - Solo per FULL */}
          {perizia.tipo === "full" && (
            <Card>
              <CardHeader>
                <CardTitle>Dati Sopralluogo</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="dataSopralluogo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data Sopralluogo</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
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
                        <Input placeholder="F.I.S. Ingranaggi S.r.l." {...field} />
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
                        <Input placeholder="Via Erio Benassi, 10 – 42124 Reggio Emilia (RE)" {...field} />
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
                        <Input placeholder="Mario Rossi" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="descrizioneSopralluogo"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Descrizione Sopralluogo</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Il sopralluogo è stato effettuato presso..."
                          rows={4}
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          )}

          {/* Documenti allegati - per tutte le perizie */}
          <Card>
            <CardHeader>
              <CardTitle>Documenti allegati</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Helper to base64 */}
              {/* Defined inline to avoid imports; used by upload mutations */}
              {/* eslint-disable-next-line @typescript-eslint/no-unused-vars */}
              {(() => {
                return null;
              })()}
              {/* Doc type selection and file input */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <FormLabel>Tipo documento</FormLabel>
                  <Select
                    onValueChange={(val) => setSelectedDocType(val)}
                    value={selectedDocType}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleziona tipo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="offerta">Offerta</SelectItem>
                      <SelectItem value="conferma_ordine">Conferma Ordine</SelectItem>
                      <SelectItem value="ddc">DDC</SelectItem>
                      <SelectItem value="manuale">Manuale</SelectItem>
                      <SelectItem value="ddt">DDT</SelectItem>
                      <SelectItem value="fattura">Fattura</SelectItem>
                      <SelectItem value="varie">Varie</SelectItem>
                      <SelectItem value="altro">Altro…</SelectItem>
                    </SelectContent>
                  </Select>
                  {selectedDocType === "altro" && (
                    <div className="mt-2">
                      <Input
                        placeholder="Inserisci tipo personalizzato"
                        value={customDocType}
                        onChange={(e) => setCustomDocType(e.target.value)}
                      />
                    </div>
                  )}
                </div>
                <div>
                  <FormLabel>File</FormLabel>
                  <Input
                    type="file"
                    multiple
                    accept="*/*"
                    onChange={(e) => setDocFiles(Array.from(e.target.files || []))}
                  />
                  <p className="text-muted-foreground text-xs mt-1">
                    Accetta qualsiasi tipo di file (PDF, immagini, documenti, fogli di calcolo, ecc.)
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  disabled={uploadDocsMutation.isPending || docFiles.length === 0}
                  onClick={() => uploadDocsMutation.mutate()}
                >
                  {uploadDocsMutation.isPending && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  Carica documenti
                </Button>
              </div>
              <div className="flex justify-between">
                <Button type="button" variant="secondary" onClick={downloadZipAllegati}>
                  Scarica pacchetto ZIP
                </Button>
                {/* spacer to keep layout aligned */}
                <div className="flex-1" />
              </div>
            </CardContent>
          </Card>

          {/* Foto - solo per FULL */}
          {perizia.tipo === "full" && (
            <Card>
              <CardHeader>
                <CardTitle>Foto</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <FormLabel>Seleziona foto</FormLabel>
                  <Input
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,.heic"
                    onChange={(e) => setPhotoFiles(Array.from(e.target.files || []))}
                  />
                  <p className="text-muted-foreground text-xs mt-1">
                    Formati consigliati: JPG, PNG, JPEG, HEIC
                  </p>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={uploadPhotosMutation.isPending || photoFiles.length === 0}
                    onClick={() => uploadPhotosMutation.mutate()}
                  >
                    {uploadPhotosMutation.isPending && (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    )}
                    Carica foto
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Note da Attenzionare - In chiusura (non visibile per FULL) */}
          {perizia.tipo !== "full" && (
            <Card>
              <CardHeader>
                <CardTitle>Note da Attenzionare</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="statoConformita"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stato Conformità</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-stato-conformita">
                            <SelectValue placeholder="Seleziona stato conformità" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="conforme">
                            <div className="flex items-center gap-2">
                              <span>✅</span>
                              <span>Conforme</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="non_conforme_lieve">
                            <div className="flex items-center gap-2">
                              <span className="text-yellow-500">⚠</span>
                              <span>Da completare</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="non_conforme_grave">
                            <div className="flex items-center gap-2">
                              <span className="text-red-500">✖</span>
                              <span>Non conforme</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/")}
              data-testid="button-cancel"
            >
              Annulla
            </Button>
            <Button
              type="submit"
              disabled={updatePeriziaMutation.isPending}
              data-testid="button-save"
            >
              {updatePeriziaMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Save className="h-4 w-4 mr-2" />
              Salva Modifiche
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

// Date helpers centralizzati: usa quelli da '@/lib/date' per evitare RangeError.
