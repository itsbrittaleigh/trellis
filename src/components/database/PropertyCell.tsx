import type { DatabaseProperty, Page, WorkspaceMember } from '../../types/database'

export function PropertyCell({
  property,
  value,
  row,
  members,
  onChange,
  onTitleChange,
  onOpenRow,
}: {
  property: DatabaseProperty
  value: unknown
  row: Page
  members: WorkspaceMember[]
  onChange: (val: unknown) => void
  onTitleChange?: (title: string) => void
  onOpenRow?: () => void
}) {
  if (property.type === 'title') {
    return (
      <div className="flex items-center justify-between gap-2 min-w-[160px]">
        <input
          type="text"
          defaultValue={row.title}
          onBlur={(e) => {
            if (e.target.value !== row.title) onTitleChange?.(e.target.value || 'Untitled')
          }}
          className="w-full text-sm font-medium bg-transparent focus:outline-none"
        />
        {onOpenRow && (
          <button
            type="button"
            onClick={onOpenRow}
            className="text-[11px] px-1.5 py-0.5 rounded border border-neutral-200 text-neutral-500 hover:bg-neutral-100 shrink-0"
          >
            Open
          </button>
        )}
      </div>
    )
  }

  if (property.type === 'checkbox') {
    return (
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-neutral-900"
      />
    )
  }

  if (property.type === 'number') {
    return (
      <input
        type="number"
        defaultValue={value !== null && value !== undefined ? String(value) : ''}
        onBlur={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        className="w-full text-sm bg-transparent focus:outline-none"
      />
    )
  }

  if (property.type === 'date') {
    return (
      <input
        type="date"
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="text-xs bg-transparent focus:outline-none"
      />
    )
  }

  if (property.type === 'select') {
    const options = property.config.options ?? []
    return (
      <select
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="text-xs px-2 py-1 rounded bg-neutral-100 border border-neutral-200 focus:outline-none"
      >
        <option value="">Empty</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.label}>
            {opt.label}
          </option>
        ))}
      </select>
    )
  }

  if (property.type === 'multi_select') {
    const selected = Array.isArray(value) ? (value as string[]) : []
    const options = property.config.options ?? []
    return (
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => {
          const active = selected.includes(opt.label)
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                onChange(
                  active ? selected.filter((s) => s !== opt.label) : [...selected, opt.label],
                )
              }
              className={`text-[11px] px-1.5 py-0.5 rounded border ${
                active ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-neutral-50 text-neutral-600 border-neutral-200'
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    )
  }

  if (property.type === 'person') {
    return (
      <select
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="text-xs px-2 py-1 rounded bg-neutral-50 border border-neutral-200"
      >
        <option value="">Unassigned</option>
        {members.map((m) => (
          <option key={m.user_id} value={m.user_id}>
            {m.profiles?.display_name || m.user_id}
          </option>
        ))}
      </select>
    )
  }

  if (property.type === 'rollup') {
    return (
      <span className="text-xs font-medium text-neutral-600">
        {Array.isArray(value) ? value.join(', ') : String(value ?? 0)}
      </span>
    )
  }

  if (property.type === 'relation') {
    const count = Array.isArray(value) ? value.length : 0
    return <span className="text-xs text-neutral-500">{count} linked</span>
  }

  return (
    <input
      type="text"
      defaultValue={typeof value === 'string' ? value : ''}
      onBlur={(e) => onChange(e.target.value)}
      placeholder="Empty"
      className="w-full text-sm bg-transparent focus:outline-none"
    />
  )
}
