import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUSES, type CampaignFilters } from "@/lib/pacing";

type Props = {
  filters: CampaignFilters;
  formats: string[];
  onChange: (next: Partial<CampaignFilters>) => void;
};

export function CampaignFiltersBar({ filters, formats, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2 md:flex md:items-center">
      <div className="relative col-span-2 md:w-72">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={filters.query}
          onChange={(event) => onChange({ query: event.target.value })}
          placeholder="Search campaign or advertiser"
          aria-label="Search campaign or advertiser"
          className="h-8 bg-card pl-9 text-sm"
        />
      </div>
      <Select value={filters.status} onValueChange={(status) => onChange({ status })}>
        <SelectTrigger aria-label="Filter by status" className="h-8 bg-card text-sm md:w-40">
          {/* Explicit label so the server-rendered page shows it before the menu mounts */}
          <SelectValue>{filters.status === "all" ? "All statuses" : filters.status}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All statuses</SelectItem>
          {STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              {status}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={filters.format} onValueChange={(format) => onChange({ format })}>
        <SelectTrigger aria-label="Filter by format" className="h-8 bg-card text-sm md:w-36">
          <SelectValue>{filters.format === "all" ? "All formats" : filters.format}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All formats</SelectItem>
          {formats.map((format) => (
            <SelectItem key={format} value={format}>
              {format}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
