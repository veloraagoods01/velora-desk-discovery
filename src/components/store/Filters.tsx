import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { activeTier, CATEGORIES, SHIP_SPEEDS } from "@/lib/catalog";
import { formatPrice, TIERS, UZS_PER_USD } from "@/lib/pricing";
import type { CatalogPatch, CatalogSearch } from "@/lib/search";
import { useUiStore } from "@/stores/uiStore";

const PRICE_CEILING = 150;

type Props = {
  search: CatalogSearch;
  setSearch: (patch: CatalogPatch) => void;
  /** Distinguishes the desktop and mobile copies so labels point at the right control. */
  idPrefix: string;
};

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-border py-4 last:border-b-0">
      <legend className="label-caps float-left mb-3 w-full text-muted-foreground">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

export function Filters({ search, setSearch, idPrefix }: Props) {
  const currency = useUiStore((s) => s.currency);
  const max = Math.min(search.max ?? PRICE_CEILING, PRICE_CEILING);
  const radio = (name: string, value: string, label: string, hint?: string) => {
    const id = `${idPrefix}-${name}-${value}`;
    return (
      <div key={value} className="flex items-center gap-2.5">
        <RadioGroupItem id={id} value={value} />
        <Label htmlFor={id} className="flex-1 cursor-pointer text-sm font-normal">
          {label}
        </Label>
        {hint && <span className="font-mono text-xs text-muted-foreground">{hint}</span>}
      </div>
    );
  };

  return (
    <div>
      <Group title="Category">
        <RadioGroup
          value={search.cat ?? "all"}
          onValueChange={(value) => setSearch({ cat: value === "all" ? undefined : value })}
          className="gap-2.5"
        >
          {radio("cat", "all", "All categories")}
          {CATEGORIES.map((c) => radio("cat", c, c))}
        </RadioGroup>
      </Group>

      <Group title="Price range">
        <div className="mb-3 flex justify-between text-sm">
          <span className="text-muted-foreground">Up to</span>
          <span className="font-mono">
            {max >= PRICE_CEILING ? "Any price" : formatPrice(max * UZS_PER_USD, currency)}
          </span>
        </div>
        <Slider
          aria-label="Maximum price"
          min={10}
          max={PRICE_CEILING}
          step={10}
          value={[max]}
          onValueChange={([value]) =>
            setSearch({ max: value === undefined || value >= PRICE_CEILING ? undefined : value })
          }
        />
      </Group>

      <Group title="Rating">
        <div className="space-y-2 opacity-50">
          {[4, 3].map((stars) => (
            <div key={stars} className="flex items-center gap-2 text-sm">
              <span className="size-4 rounded-full border border-border" />
              <span className="flex gap-0.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className={i < stars ? "size-3.5 fill-star text-star" : "size-3.5"} />
                ))}
              </span>
              &amp; up
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Available once products have buyer reviews.
        </p>
      </Group>

      <Group title="Availability">
        <div className="flex items-center justify-between">
          <Label htmlFor={`${idPrefix}-stock`} className="cursor-pointer text-sm font-normal">
            In stock only
          </Label>
          <Switch
            id={`${idPrefix}-stock`}
            checked={search.stock === true}
            onCheckedChange={(checked) => setSearch({ stock: checked ? true : undefined })}
          />
        </div>
      </Group>

      <Group title="Shipping speed">
        <RadioGroup
          value={search.ship ?? "any"}
          onValueChange={(value) => setSearch({ ship: value === "any" ? undefined : value })}
          className="gap-2.5"
        >
          {radio("ship", "any", "Any")}
          {SHIP_SPEEDS.map((s) => radio("ship", s.id, s.label))}
        </RadioGroup>
      </Group>

      <Group title="MOQ / Tiered pricing">
        <RadioGroup
          value={activeTier(search)}
          onValueChange={(value) => setSearch({ tier: value === "1-4" ? undefined : value })}
          className="gap-2.5"
        >
          {TIERS.map((t) => radio("tier", t.id, t.label, t.off === 0 ? "list" : `−${t.off}%`))}
        </RadioGroup>
        <p className="mt-2 text-xs text-muted-foreground">Prices in the grid follow this quantity.</p>
      </Group>

      <Button
        variant="outline"
        size="sm"
        className="mt-2 w-full"
        onClick={() =>
          setSearch({
            cat: undefined,
            tag: undefined,
            sup: undefined,
            max: undefined,
            stock: undefined,
            ship: undefined,
            tier: undefined,
            q: undefined,
          })
        }
      >
        Clear all filters
      </Button>
    </div>
  );
}
