import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X, Search, Filter } from "lucide-react";
import { FilterValues } from "@/pages/home-page";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type FilterBarProps = {
  filters: FilterValues;
  onFiltersChange: (filters: FilterValues) => void;
};

export function FilterBar({ filters, onFiltersChange }: FilterBarProps) {
  const hasActiveFilters = Object.values(filters).some((value) => value);

  const handleClearFilters = () => {
    onFiltersChange({});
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
          <PopoverContent className="w-80" align="end">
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
                <div>
                  <Label htmlFor="filter-societa" className="text-sm">Società</Label>
                  <Input
                    id="filter-societa"
                    placeholder="Es. Banca Sella"
                    value={filters.societa || ""}
                    onChange={(e) =>
                      onFiltersChange({ ...filters, societa: e.target.value })
                    }
                    data-testid="input-filter-societa"
                    className="mt-1.5"
                  />
                </div>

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
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
