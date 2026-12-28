import { useState } from 'react'
import { ArrowUpDown, Calendar, Filter, Kanban, LayoutGrid, List, Plus, Table2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  applyViewFiltersAndSorts,
  getEffectiveValue,
  type ValuesByPage,
} from '../../lib/databaseEngine'
import type {
  DatabaseProperty,
  DatabaseRelation,
  DatabaseView,
  DatabaseViewType,
  Page,
  PropertyType,
  WorkspaceMember,
} from '../../types/database'
import { PropertyCell } from './PropertyCell'

const VIEW_ICONS: Record<DatabaseViewType, typeof Table2> = {
  table: Table2,
  board: Kanban,
  list: List,
  calendar: Calendar,
  gallery: LayoutGrid,
}

export function DatabaseViews({
  properties,
  views,
  rows,
  valuesByPage,
  relations,
  targetValuesByPage,
  members,
  onAddRow,
  onUpdateRowTitle,
  onSetPropertyValue,
  onAddProperty,
  onCreateView,
  onUpdateViewConfig,
}: {
  properties: DatabaseProperty[]
  views: DatabaseView[]
  rows: Page[]
  valuesByPage: ValuesByPage
  relations: DatabaseRelation[]
  targetValuesByPage: ValuesByPage
  members: WorkspaceMember[]
  onAddRow: () => void
  onUpdateRowTitle: (pageId: string, title: string) => void
  onSetPropertyValue: (pageId: string, propertyId: string, value: unknown) => void
  onAddProperty: (name: string, type: PropertyType) => void
  onCreateView: (name: string, type: DatabaseViewType) => void
  onUpdateViewConfig: (viewId: string, config: DatabaseView['config']) => void
}) {
  const navigate = useNavigate()
  const [activeViewId, setActiveViewId] = useState<string | null>(views[0]?.id ?? null)
  const [calDate, setCalDate] = useState(() => new Date())
  const [draggedPageId, setDraggedPageId] = useState<string | null>(null)
  const [showFilterBar, setShowFilterBar] = useState(false)
  const [showSortBar, setShowSortBar] = useState(false)

  const activeView = views.find((v) => v.id === activeViewId) ?? views[0]
  const visibleRows = activeView
    ? applyViewFiltersAndSorts(
        rows,
        properties,
        activeView.config,
        valuesByPage,
        relations,
        targetValuesByPage,
      )
    : rows

  function handleAddPropertyPrompt() {
    const name = window.prompt('Property name:')
    if (!name?.trim()) return
    const typeInput = window.prompt(
      'Type (text, number, select, multi_select, checkbox, date, person, relation, rollup):',
      'text',
    ) as PropertyType | null
    if (!typeInput) return
    onAddProperty(name.trim(), typeInput)
  }

  return (
    <div className="space-y-4">
      {/* View Tabs + Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-2">
        <div className="flex items-center gap-1 overflow-x-auto">
          {views.map((v) => {
            const Icon = VIEW_ICONS[v.type]
            const active = v.id === activeView?.id
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveViewId(v.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition ${
                  active ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {v.name}
              </button>
            )
          })}

          <select
            aria-label="Add view"
            value=""
            onChange={(e) => {
              const type = e.target.value as DatabaseViewType
              if (!type) return
              onCreateView(type.charAt(0).toUpperCase() + type.slice(1), type)
            }}
            className="text-xs px-2 py-1 text-neutral-500 rounded-md hover:bg-neutral-100 bg-transparent cursor-pointer"
          >
            <option value="">+ View</option>
            <option value="table">Table</option>
            <option value="board">Board</option>
            <option value="list">List</option>
            <option value="calendar">Calendar</option>
            <option value="gallery">Gallery</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilterBar((s) => !s)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-neutral-200 rounded-md hover:bg-neutral-50"
          >
            <Filter className="w-3 h-3" />
            Filter
          </button>
          <button
            type="button"
            onClick={() => setShowSortBar((s) => !s)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-neutral-200 rounded-md hover:bg-neutral-50"
          >
            <ArrowUpDown className="w-3 h-3" />
            Sort
            {(activeView?.config.sorts?.length ?? 0) > 0 && (
              <span className="ml-0.5 text-[10px] px-1 rounded bg-neutral-200 text-neutral-700">
                {activeView!.config.sorts!.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={handleAddPropertyPrompt}
            className="px-2.5 py-1 text-xs border border-neutral-200 rounded-md hover:bg-neutral-50"
          >
            + Property
          </button>
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-neutral-900 rounded-md hover:bg-neutral-800"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      {showFilterBar && activeView && (
        <div className="flex flex-wrap items-center gap-2 p-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs">
          <span>Quick Filter:</span>
          <select
            aria-label="Filter property"
            value={activeView.config.filters?.[0]?.propertyId ?? ''}
            onChange={(e) => {
              const propId = e.target.value
              onUpdateViewConfig(activeView.id, {
                ...activeView.config,
                filters: propId ? [{ propertyId: propId, operator: 'contains', value: '' }] : [],
              })
            }}
            className="px-2 py-1 border border-neutral-200 rounded bg-white"
          >
            <option value="">No filter</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {activeView.config.filters?.[0] && (
            <input
              type="text"
              value={String(activeView.config.filters[0].value ?? '')}
              onChange={(e) =>
                onUpdateViewConfig(activeView.id, {
                  ...activeView.config,
                  filters: [{ ...activeView.config.filters![0], value: e.target.value }],
                })
              }
              placeholder="Contains..."
              className="px-2 py-1 border border-neutral-200 rounded bg-white"
            />
          )}
        </div>
      )}

      {/* Sort Bar */}
      {showSortBar && activeView && (
        <div className="flex flex-wrap items-center gap-2 p-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs">
          <span>Sort by:</span>
          {(activeView.config.sorts ?? []).map((rule, idx) => (
            <div key={`${rule.propertyId}-${idx}`} className="inline-flex items-center gap-1 bg-white border border-neutral-200 rounded px-1.5 py-0.5">
              <select
                aria-label={`Sort property ${idx + 1}`}
                value={rule.propertyId}
                onChange={(e) => {
                  const nextSorts = [...(activeView.config.sorts ?? [])]
                  nextSorts[idx] = { ...rule, propertyId: e.target.value }
                  onUpdateViewConfig(activeView.id, { ...activeView.config, sorts: nextSorts })
                }}
                className="bg-transparent focus:outline-none"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                aria-label={`Sort direction ${idx + 1}`}
                value={rule.direction}
                onChange={(e) => {
                  const nextSorts = [...(activeView.config.sorts ?? [])]
                  nextSorts[idx] = { ...rule, direction: e.target.value as 'asc' | 'desc' }
                  onUpdateViewConfig(activeView.id, { ...activeView.config, sorts: nextSorts })
                }}
                className="bg-transparent text-neutral-600 focus:outline-none"
              >
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
              <button
                type="button"
                aria-label={`Remove sort ${idx + 1}`}
                onClick={() => {
                  const nextSorts = (activeView.config.sorts ?? []).filter((_, i) => i !== idx)
                  onUpdateViewConfig(activeView.id, { ...activeView.config, sorts: nextSorts })
                }}
                className="text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          {properties.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const nextSorts = [
                  ...(activeView.config.sorts ?? []),
                  { propertyId: properties[0].id, direction: 'asc' as const },
                ]
                onUpdateViewConfig(activeView.id, { ...activeView.config, sorts: nextSorts })
              }}
              className="px-2 py-0.5 border border-neutral-200 rounded bg-white hover:bg-neutral-100"
            >
              + Add sort
            </button>
          )}
        </div>
      )}

      {/* TABLE VIEW */}
      {activeView?.type === 'table' && (
        <div className="overflow-x-auto border border-neutral-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-500">
                {properties.map((prop) => (
                  <th key={prop.id} className="px-3 py-2 font-medium border-r border-neutral-200 last:border-r-0">
                    {prop.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {visibleRows.map((row) => (
                <tr key={row.id} className="hover:bg-neutral-50/70">
                  {properties.map((prop) => (
                    <td key={prop.id} className="px-3 py-2 border-r border-neutral-100 last:border-r-0">
                      <PropertyCell
                        property={prop}
                        row={row}
                        members={members}
                        value={getEffectiveValue(row, prop, valuesByPage, relations, targetValuesByPage)}
                        onChange={(val) => onSetPropertyValue(row.id, prop.id, val)}
                        onTitleChange={(t) => onUpdateRowTitle(row.id, t)}
                        onOpenRow={() => navigate(`/page/${row.id}`)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* BOARD (KANBAN) VIEW */}
      {activeView?.type === 'board' && (() => {
        const groupProp =
          properties.find((p) => p.id === activeView.config.groupByPropertyId) ??
          properties.find((p) => p.type === 'select')
        const columns = groupProp?.config.options?.map((o) => o.label) ?? ['Uncategorized']
        if (!columns.includes('Uncategorized')) columns.unshift('Uncategorized')

        return (
          <div className="flex gap-3 overflow-x-auto pb-4">
            {columns.map((col) => {
              const colRows = visibleRows.filter((r) => {
                const v = groupProp ? valuesByPage[r.id]?.[groupProp.id] : null
                return col === 'Uncategorized' ? !v : v === col
              })
              return (
                <div
                  key={col}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedPageId && groupProp) {
                      onSetPropertyValue(
                        draggedPageId,
                        groupProp.id,
                        col === 'Uncategorized' ? null : col,
                      )
                      setDraggedPageId(null)
                    }
                  }}
                  className="w-64 shrink-0 bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-neutral-700 px-1">
                    <span>{col}</span>
                    <span className="text-neutral-400">{colRows.length}</span>
                  </div>
                  {colRows.map((row) => (
                    <div
                      key={row.id}
                      draggable
                      onDragStart={() => setDraggedPageId(row.id)}
                      onClick={() => navigate(`/page/${row.id}`)}
                      className="bg-white border border-neutral-200 rounded-md p-2.5 shadow-xs cursor-pointer hover:border-neutral-400"
                    >
                      <div className="text-sm font-medium">{row.title || 'Untitled'}</div>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        )
      })()}

      {/* LIST VIEW */}
      {activeView?.type === 'list' && (
        <ul className="divide-y divide-neutral-200 border border-neutral-200 rounded-lg">
          {visibleRows.map((row) => (
            <li
              key={row.id}
              onClick={() => navigate(`/page/${row.id}`)}
              className="px-4 py-2.5 flex items-center justify-between hover:bg-neutral-50 cursor-pointer"
            >
              <span className="text-sm font-medium">{row.icon || '📄'} {row.title || 'Untitled'}</span>
              <span className="text-xs text-neutral-400">Open page →</span>
            </li>
          ))}
        </ul>
      )}

      {/* CALENDAR VIEW */}
      {activeView?.type === 'calendar' && (() => {
        const dateProp =
          properties.find((p) => p.id === activeView.config.datePropertyId) ??
          properties.find((p) => p.type === 'date')
        const year = calDate.getFullYear()
        const month = calDate.getMonth()
        const daysInMonth = new Date(year, month + 1, 0).getDate()
        const days = Array.from({ length: daysInMonth }, (_, i) => {
          const d = String(i + 1).padStart(2, '0')
          const m = String(month + 1).padStart(2, '0')
          return `${year}-${m}-${d}`
        })

        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">
                {calDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setCalDate(new Date(year, month - 1, 1))}
                  className="px-2 py-1 text-xs border border-neutral-200 rounded"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setCalDate(new Date(year, month + 1, 1))}
                  className="px-2 py-1 text-xs border border-neutral-200 rounded"
                >
                  Next
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 border border-neutral-200 rounded-lg p-2 bg-neutral-50">
              {days.map((iso) => {
                const dayRows = visibleRows.filter(
                  (r) => dateProp && valuesByPage[r.id]?.[dateProp.id] === iso,
                )
                return (
                  <div key={iso} className="min-h-20 bg-white border border-neutral-100 rounded p-1 space-y-1">
                    <div className="text-[11px] text-neutral-400">{iso.slice(8)}</div>
                    {dayRows.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => navigate(`/page/${r.id}`)}
                        className="w-full text-left text-[11px] px-1 py-0.5 bg-blue-50 text-blue-800 rounded truncate"
                      >
                        {r.title || 'Untitled'}
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })()}

      {/* GALLERY VIEW */}
      {activeView?.type === 'gallery' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleRows.map((row) => (
            <div
              key={row.id}
              onClick={() => navigate(`/page/${row.id}`)}
              className="border border-neutral-200 rounded-lg overflow-hidden bg-white hover:shadow-sm cursor-pointer transition"
            >
              <div className="h-28 bg-neutral-100 flex items-center justify-center text-3xl">
                {row.cover_url ? (
                  <img src={row.cover_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  row.icon || '📄'
                )}
              </div>
              <div className="p-3">
                <h3 className="text-sm font-medium text-neutral-900 truncate">{row.title || 'Untitled'}</h3>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
