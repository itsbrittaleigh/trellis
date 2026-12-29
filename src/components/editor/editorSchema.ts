import { Fragment, createElement, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { BlockNoteSchema, createBlockSpec, defaultBlockSpecs } from '@blocknote/core'
import { InlineDatabaseBlock } from '../database/InlineDatabaseBlock'

interface PortalEntry {
  id: string
  dom: HTMLElement
  databaseId: string
  instanceId: string
  onSelectDatabase: (databaseId: string) => void
}

let portals: PortalEntry[] = []
const listeners = new Set<() => void>()

function notify() {
  queueMicrotask(() => {
    listeners.forEach((listener) => listener())
  })
}

function upsertPortal(entry: PortalEntry) {
  portals = [...portals.filter((p) => p.id !== entry.id), entry]
  notify()
}

function removePortal(id: string, dom: HTMLElement) {
  if (!portals.some((p) => p.id === id && p.dom === dom)) return
  portals = portals.filter((p) => !(p.id === id && p.dom === dom))
  notify()
}

export function InlineDatabasePortals() {
  const entries = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => portals,
    () => portals,
  )

  return createElement(
    Fragment,
    null,
    entries.map((entry) =>
      createPortal(
        createElement(InlineDatabaseBlock, {
          databaseId: entry.databaseId,
          instanceId: entry.instanceId,
          onSelectDatabase: entry.onSelectDatabase,
        }),
        entry.dom,
        entry.id,
      ),
    ),
  )
}

const InlineDatabaseSpec = createBlockSpec(
  {
    type: 'inlineDatabase',
    propSchema: {
      databaseId: { default: '' },
      instanceId: { default: '' },
    },
    content: 'none',
    isSelectable: false,
  },
  {
    render: (block, editor) => {
      const dom = document.createElement('div')
      dom.className = 'w-full'
      const blockId = block.id
      upsertPortal({
        id: blockId,
        dom,
        databaseId: block.props.databaseId,
        instanceId: block.props.instanceId,
        onSelectDatabase: (databaseId: string) => {
          queueMicrotask(() => {
            editor.updateBlock(block, {
              props: {
                databaseId,
                instanceId: block.props.instanceId || crypto.randomUUID(),
              },
            })
          })
        },
      })
      return {
        dom,
        destroy: () => removePortal(blockId, dom),
      }
    },
  },
)

export const editorSchema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    inlineDatabase: InlineDatabaseSpec,
  },
})

export type TrellisBlockNoteEditor = typeof editorSchema.BlockNoteEditor
