import { Icon } from "@/components/icons";
import { FAMILY_ICONS } from "@/lib/families/util";

/** Choose the picture shown beside a family's name. Plain radio buttons, so it works in any form. */
export function IconPicker({ value = "family" }: { value?: string }) {
  return (
    <fieldset>
      <legend className="text-[15px] font-semibold">Pick an icon</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {FAMILY_ICONS.map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name="icon" value={n} defaultChecked={n === value} className="peer sr-only" />
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-surface text-ink peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:text-primary peer-checked:shadow-[0_0_0_2px_var(--color-primary)] peer-focus-visible:outline peer-focus-visible:outline-2">
              <Icon name={n} size={22} strokeWidth={2} />
            </span>
            <span className="sr-only">{n}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
