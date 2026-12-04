'use client';

// Compact form controls shared by the admin editors (category groups, certifications,
// projects, experience). Markup and classes match the per-page copies they replace.

const FIELD_LABEL_CLASS = 'mb-1.5 block text-xs font-medium text-gray-400';
const FIELD_CONTROL_CLASS =
  'w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-gray-200 focus:border-emerald-500 focus:outline-none';

/** Single-line text input with a label. */
export function F({ label, val, set, type = 'text', placeholder = '', dir }: {
  label: string;
  val: string;
  set: (value: string) => void;
  type?: string;
  placeholder?: string;
  dir?: string;
}) {
  return (
    <div>
      <label className={FIELD_LABEL_CLASS}>{label}</label>
      <input
        type={type}
        value={val}
        onChange={(event) => set(event.target.value)}
        placeholder={placeholder}
        dir={dir}
        className={FIELD_CONTROL_CLASS}
      />
    </div>
  );
}

/** Multi-line text area with a label. */
export function T({ label, val, set, rows = 3, dir }: {
  label: string;
  val: string;
  set: (value: string) => void;
  rows?: number;
  dir?: string;
}) {
  return (
    <div>
      <label className={FIELD_LABEL_CLASS}>{label}</label>
      <textarea
        rows={rows}
        value={val}
        onChange={(event) => set(event.target.value)}
        dir={dir}
        className={`${FIELD_CONTROL_CLASS} resize-none`}
      />
    </div>
  );
}

/** Checkbox with an inline label. */
export function CheckF({ label, checked, set }: {
  label: string;
  checked: boolean;
  set: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => set(event.target.checked)}
        className="h-4 w-4 rounded accent-emerald-500"
      />
      <span className="text-sm text-gray-300">{label}</span>
    </label>
  );
}
