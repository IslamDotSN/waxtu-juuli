import { ReactNode } from 'react';

export default function PhonePreview({
  title,
  background,
  children,
}: {
  title: string;
  background?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="w-[320px] rounded-[2rem] border-[10px] border-neutral-800 bg-white overflow-hidden shadow-lg">
      <div className="h-6 bg-neutral-800" />
      <div className="min-h-[420px] p-4" style={{ background: background || '#FAF8F1' }}>
        <p className="text-xs text-neutral-500">{title}</p>
        {children}
      </div>
    </div>
  );
}
