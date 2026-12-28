import { useState } from 'react'
import { ChevronDown, ChevronRight, FileText, Plus, Star, Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import type { PageTreeNode } from '../../lib/pageTree'

export function PageTreeItem({
  node,
  depth = 0,
  favorites,
  onCreateSubpage,
  onToggleFavorite,
  onTrash,
  onNavigate,
}: {
  node: PageTreeNode
  depth?: number
  favorites: Set<string>
  onCreateSubpage: (parentId: string) => void
  onToggleFavorite: (pageId: string, isFavorite: boolean) => void
  onTrash: (pageId: string) => void
  onNavigate?: () => void
}) {
  const [expanded, setExpanded] = useState(true)
  const { pageId } = useParams<{ pageId: string }>()
  const navigate = useNavigate()
  const isActive = pageId === node.page.id
  const isFav = favorites.has(node.page.id)

  return (
    <div>
      <div
        className={`group flex items-center gap-1 pr-1.5 py-1 rounded-md text-sm cursor-pointer transition ${
          isActive ? 'bg-neutral-200/80 text-neutral-900 font-medium' : 'text-neutral-700 hover:bg-neutral-100'
        }`}
        style={{ paddingLeft: `${depth * 14 + 6}px` }}
        onClick={() => {
          navigate(`/page/${node.page.id}`)
          onNavigate?.()
        }}
      >
        <button
          type="button"
          aria-label={expanded ? 'Collapse' : 'Expand'}
          onClick={(e) => {
            e.stopPropagation()
            setExpanded(!expanded)
          }}
          className="p-0.5 rounded hover:bg-neutral-200/70 text-neutral-400"
        >
          {node.children.length > 0 ? (
            expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <span className="w-3.5 h-3.5 inline-block" />
          )}
        </button>

        <span className="shrink-0 text-sm leading-none">
          {node.page.icon || <FileText className="w-3.5 h-3.5 text-neutral-400" />}
        </span>

        <span className="flex-1 truncate text-[13px]">{node.page.title || 'Untitled'}</span>

        <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            title="Favorite"
            onClick={(e) => {
              e.stopPropagation()
              onToggleFavorite(node.page.id, isFav)
            }}
            className="p-0.5 rounded hover:bg-neutral-200"
          >
            <Star className={`w-3 h-3 ${isFav ? 'fill-amber-400 text-amber-400' : 'text-neutral-400'}`} />
          </button>
          <button
            type="button"
            title="Add subpage"
            onClick={(e) => {
              e.stopPropagation()
              setExpanded(true)
              onCreateSubpage(node.page.id)
            }}
            className="p-0.5 rounded hover:bg-neutral-200 text-neutral-500"
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Move to Trash"
            onClick={(e) => {
              e.stopPropagation()
              onTrash(node.page.id)
            }}
            className="p-0.5 rounded hover:bg-neutral-200 text-neutral-400 hover:text-red-600"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {expanded && node.children.length > 0 && (
        <div>
          {node.children.map((child) => (
            <PageTreeItem
              key={child.page.id}
              node={child}
              depth={depth + 1}
              favorites={favorites}
              onCreateSubpage={onCreateSubpage}
              onToggleFavorite={onToggleFavorite}
              onTrash={onTrash}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  )
}
