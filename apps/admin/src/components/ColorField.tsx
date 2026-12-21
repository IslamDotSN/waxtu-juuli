'use client';

export default function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
}) {
  const hex = value && /^#?[0-9A-Fa-f]{6}$/.test(value) ? (value.startsWith('#') ? value : `#${value}`) : '#214C3B';
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <span className="flex gap-2 items-center">
        <input type="color" className="h-10 w-12 border rounded" value={hex} onChange={(e) => onChange(e.target.value.toUpperCase())} />
        <input
          className="flex-1 border rounded-lg px-3 py-2 font-mono"
          placeholder="#214C3B"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      </span>
    </label>
  );
}
