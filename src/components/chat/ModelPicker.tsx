import type { ModelOption } from "@/lib/chat/types";
import { formatPerM } from "@/lib/cost/format";

export interface ModelPickerProps {
  models: ModelOption[];
  value: string;
  onChange: (modelId: string) => void;
  /** Providers the user has a key for; others are shown but disabled. */
  availableProviders?: string[];
}

function priceLabel(m: ModelOption) {
  return `${formatPerM(m.pricing.inputPerM)} in / ${formatPerM(m.pricing.outputPerM)} out per 1M`;
}

export function ModelPicker({ models, value, onChange, availableProviders }: ModelPickerProps) {
  const groups = Object.groupBy(models, (m) => m.providerName);
  const selected = models.find((m) => m.id === value);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="model-picker" className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
        Model
      </label>
      <select
        id="model-picker"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      >
        {Object.entries(groups).map(([provider, list]) => (
          <optgroup key={provider} label={provider}>
            {list!.map((m) => {
              const disabled = availableProviders ? !availableProviders.includes(m.provider) && m.id !== value : false;
              return (
                <option key={m.id} value={m.id} disabled={disabled}>
                  {m.displayName}
                  {availableProviders && !availableProviders.includes(m.provider) ? " (add key)" : ""}
                </option>
              );
            })}
          </optgroup>
        ))}
      </select>
      {selected && <p className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">{priceLabel(selected)}</p>}
    </div>
  );
}
