import type { Field, Options } from '../../types';

interface Props { fields: Field[]; options: Options; disabled: boolean; onChange: (key: string, value: string | number | boolean) => void }

export function Settings({ fields, options, disabled, onChange }: Props) {
  return (
    <fieldset disabled={disabled} className="grid min-w-0 gap-4">
      {fields.filter((f) => !f.showIf || f.showIf(options)).map((field) => {
        const id = `opt-${field.key}`;
        const value = options[field.key] ?? field.default;
        const help = field.help && <p className="muted mt-1 text-xs">{field.help}</p>;
        if (field.type === 'checkbox') {
          return (
            <div key={field.key}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
                <input type="checkbox" className="size-5 accent-brand-600" checked={Boolean(value)} onChange={(e) => onChange(field.key, e.target.checked)} />
                {field.label}
              </label>
              {help}
            </div>
          );
        }
        return (
          <div key={field.key} className="min-w-0">
            <label htmlFor={id} className="mb-1 flex justify-between gap-2 text-sm font-medium">
              <span>{field.label}</span>
              {field.type === 'range' && <span className="muted tabular-nums">{String(value)}{field.unit}</span>}
            </label>
            {field.type === 'select' && (
              <select id={id} className="input" value={String(value)} onChange={(e) => onChange(field.key, e.target.value)}>
                {field.choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            )}
            {field.type === 'range' && <input id={id} type="range" className="h-11 w-full accent-brand-600" min={field.min} max={field.max} step={field.step} value={Number(value)} onChange={(e) => onChange(field.key, Number(e.target.value))} />}
            {field.type === 'number' && <input id={id} type="number" inputMode="numeric" className="input" min={field.min} max={field.max} placeholder={field.placeholder} value={value === 0 ? '' : Number(value)} onChange={(e) => onChange(field.key, Math.min(field.max, Math.max(0, Math.floor(Number(e.target.value) || 0))))} />}
            {field.type === 'text' && <input id={id} type="text" className="input" placeholder={field.placeholder} value={String(value)} onChange={(e) => onChange(field.key, e.target.value)} />}
            {field.type === 'color' && <input id={id} type="color" className="h-11 w-20 cursor-pointer rounded-lg border border-slate-300 bg-transparent dark:border-slate-700" value={String(value)} onChange={(e) => onChange(field.key, e.target.value)} />}
            {help}
          </div>
        );
      })}
    </fieldset>
  );
}
