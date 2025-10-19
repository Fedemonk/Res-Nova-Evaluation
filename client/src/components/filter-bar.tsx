import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X, Search, Filter, MoreVertical } from "lucide-react";
import { FilterValues, ActiveFilters } from "@/pages/home-page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

type FilterBarProps = {
  filters: FilterValues;
  onFiltersChange: (filters: FilterValues) => void;
  isPerito?: boolean;
};

export function FilterBar({ filters, onFiltersChange, isPerito }: FilterBarProps) {
  const [activeFilters, setActiveFilters] = useState<ActiveFilters>({
    societa: true,
    richiedente: false,
    dataRange: false,
    stato: true,
    tipo: true,
    categoria: true,
    importo: false,
    esito: true,
  });

  const hasActiveFilters = Object.values(filters).some((value) => value);

  const handleClearFilters = () => {
    onFiltersChange({});
  };

  const toggleFilter = (filterKey: keyof ActiveFilters) => {
    setActiveFilters(prev => ({
      ...prev,
      [filterKey]: !prev[filterKey]
    }));
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Quick Search */}
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Cerca per contratto..."
              value={filters.contratto || ""}
              onChange={(e) =>
                onFiltersChange({ ...filters, contratto: e.target.value })
              }
              className="pl-9 h-11"
              data-testid="input-search-contratto"
            />
          </div>
        </div>

        {/* Filter Configuration Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="outline" 
              size="icon"
              className="hover-elevate active-elevate-2"
              data-testid="button-filter-config"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Configura Filtri</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => toggleFilter('stato')}
              className="flex items-center gap-2"
              data-testid="menu-toggle-stato"
            >
              <Checkbox checked={activeFilters.stato} />
              <span>Stato Perizia</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => toggleFilter('tipo')}
              className="flex items-center gap-2"
              data-testid="menu-toggle-tipo"
            >
              <Checkbox checked={activeFilters.tipo} />
              <span>Tipo Perizia</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => toggleFilter('categoria')}
              className="flex items-center gap-2"
              data-testid="menu-toggle-categoria"
            >
              <Checkbox checked={activeFilters.categoria} />
              <span>Categoria</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => toggleFilter('importo')}
              className="flex items-center gap-2"
              data-testid="menu-toggle-importo"
            >
              <Checkbox checked={activeFilters.importo} />
              <span>Filtro Importo</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => toggleFilter('esito')}
              className="flex items-center gap-2"
              data-testid="menu-toggle-esito"
            >
              <Checkbox checked={activeFilters.esito} />
              <span>Esito</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {isPerito && (
              <DropdownMenuItem 
                onClick={() => toggleFilter('societa')}
                className="flex items-center gap-2"
                data-testid="menu-toggle-societa"
              >
                <Checkbox checked={activeFilters.societa} />
                <span>Società</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem 
              onClick={() => toggleFilter('richiedente')}
              className="flex items-center gap-2"
              data-testid="menu-toggle-richiedente"
            >
              <Checkbox checked={activeFilters.richiedente} />
              <span>Richiedente</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => toggleFilter('dataRange')}
              className="flex items-center gap-2"
              data-testid="menu-toggle-data"
            >
              <Checkbox checked={activeFilters.dataRange} />
              <span>Range Date</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Advanced Filters Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button 
              variant="outline" 
              className="hover-elevate active-elevate-2"
              data-testid="button-filters"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filtri
              {activeFilterCount > 0 && (
                <span className="ml-2 bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-medium">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-96" align="end">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Filtri Avanzati</h3>
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearFilters}
                    data-testid="button-clear-filters"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Cancella
                  </Button>
                )}
              </div>

              <div className="space-y-3">
                {/* Stato Perizia */}
                {activeFilters.stato && (
                  <div>
                    <Label htmlFor="filter-stato" className="text-sm">Stato Perizia</Label>
                    <Select 
                      value={filters.stato || "tutte"} 
                      onValueChange={(value) => 
                        onFiltersChange({ ...filters, stato: value as FilterValues['stato'] })
                      }
                    >
                      <SelectTrigger 
                        id="filter-stato" 
                        className="mt-1.5"
                        data-testid="select-filter-stato"
                      >
                        <SelectValue placeholder="Seleziona stato" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tutte">Tutte</SelectItem>
                        <SelectItem value="in_corso">In Corso (In Attesa + In Lavorazione)</SelectItem>
                        <SelectItem value="completate">Completate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Tipo Perizia */}
                {activeFilters.tipo && (
                  <div>
                    <Label htmlFor="filter-tipo" className="text-sm">Tipo Perizia</Label>
                    <Select 
                      value={filters.tipo || "tutti"} 
                      onValueChange={(value) => 
                        onFiltersChange({ ...filters, tipo: value as FilterValues['tipo'] })
                      }
                    >
                      <SelectTrigger 
                        id="filter-tipo" 
                        className="mt-1.5"
                        data-testid="select-filter-tipo"
                      >
                        <SelectValue placeholder="Seleziona tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tutti">Tutti</SelectItem>
                        <SelectItem value="desk">DESK</SelectItem>
                        <SelectItem value="full">FULL</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Categoria */}
                {activeFilters.categoria && (
                  <div>
                    <Label htmlFor="filter-categoria" className="text-sm">Categoria</Label>
                    <Select 
                      value={filters.categoria || "tutte"} 
                      onValueChange={(value) => 
                        onFiltersChange({ ...filters, categoria: value as FilterValues['categoria'] })
                      }
                    >
                      <SelectTrigger 
                        id="filter-categoria" 
                        className="mt-1.5"
                        data-testid="select-filter-categoria"
                      >
                        <SelectValue placeholder="Seleziona categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tutte">Tutte</SelectItem>
                        <SelectItem value="new_business">New Business</SelectItem>
                        <SelectItem value="remarketing">Remarketing</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Esito */}
                {activeFilters.esito && (
                  <div>
                    <Label htmlFor="filter-esito" className="text-sm">Esito</Label>
                    <Select 
                      value={filters.esito || "tutti"} 
                      onValueChange={(value) => 
                        onFiltersChange({ ...filters, esito: value as any })
                      }
                    >
                      <SelectTrigger 
                        id="filter-esito" 
                        className="mt-1.5"
                        data-testid="select-filter-esito"
                      >
                        <SelectValue placeholder="Seleziona esito" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tutti">Tutti</SelectItem>
                        <SelectItem value="congruo">Congruo</SelectItem>
                        <SelectItem value="non_congruo">Non congruo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Filtri Importo */}
                {activeFilters.importo && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="filter-importo-min" className="text-sm">Importo &gt;</Label>
                      <Input
                        id="filter-importo-min"
                        type="number"
                        placeholder="Es. 10000"
                        value={filters.importoMaggioreDi || ""}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, importoMaggioreDi: e.target.value })
                        }
                        data-testid="input-filter-importo-maggiore"
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="filter-importo-max" className="text-sm">Importo &lt;</Label>
                      <Input
                        id="filter-importo-max"
                        type="number"
                        placeholder="Es. 50000"
                        value={filters.importoMinoreDi || ""}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, importoMinoreDi: e.target.value })
                        }
                        data-testid="input-filter-importo-minore"
                        className="mt-1.5"
                      />
                    </div>
                  </div>
                )}

                {/* Società */}
                {isPerito && activeFilters.societa && (
                  <div>
                    <Label htmlFor="filter-societa" className="text-sm">Società</Label>
                    <Input
                      id="filter-societa"
                      placeholder="Es. Banca Nova"
                      value={filters.societa || ""}
                      onChange={(e) =>
                        onFiltersChange({ ...filters, societa: e.target.value })
                      }
                      data-testid="input-filter-societa"
                      className="mt-1.5"
                    />
                  </div>
                )}

                {/* Richiedente */}
                {activeFilters.richiedente && (
                  <div>
                    <Label htmlFor="filter-richiedente" className="text-sm">Richiedente</Label>
                    <Input
                      id="filter-richiedente"
                      placeholder="Nome richiedente"
                      value={filters.richiedente || ""}
                      onChange={(e) =>
                        onFiltersChange({ ...filters, richiedente: e.target.value })
                      }
                      data-testid="input-filter-richiedente"
                      className="mt-1.5"
                    />
                  </div>
                )}

                {/* Range Date */}
                {activeFilters.dataRange && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="filter-date-from" className="text-sm">Data Da</Label>
                      <Input
                        id="filter-date-from"
                        type="date"
                        value={filters.dataFrom || ""}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, dataFrom: e.target.value })
                        }
                        data-testid="input-filter-date-from"
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <Label htmlFor="filter-date-to" className="text-sm">Data A</Label>
                      <Input
                        id="filter-date-to"
                        type="date"
                        value={filters.dataTo || ""}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, dataTo: e.target.value })
                        }
                        data-testid="input-filter-date-to"
                        className="mt-1.5"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
