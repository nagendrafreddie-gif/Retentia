import { COMMON_COUNTRIES, COUNTRIES } from "@/lib/countries";

/** Alphabetical country dropdown (type a letter to jump) with frequent markets pinned on top. */
export function CountrySelect({
  name = "country", defaultValue, className = "input", emptyLabel = "—", id,
}: { name?: string; defaultValue?: string | null; className?: string; emptyLabel?: string; id?: string }) {
  return (
    <select id={id} name={name} defaultValue={defaultValue ?? ""} className={className}>
      <option value="">{emptyLabel}</option>
      <optgroup label="Common markets">
        {COMMON_COUNTRIES.map((c) => <option key={`c-${c.code}`} value={c.name}>{c.name}</option>)}
      </optgroup>
      <optgroup label="All countries (A–Z)">
        {COUNTRIES.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
      </optgroup>
    </select>
  );
}
