import * as Y from 'yjs'
import { Awareness, encodeAwarenessUpdate, applyAwarenessUpdate } from 'y-protocols/awareness'
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js'

export function bytesToHex(bytes: Uint8Array): string {
  return '\\x' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function hexOrBase64ToBytes(raw: string): Uint8Array {
  if (raw.startsWith('\\x')) {
    const hex = raw.slice(2)
    const bytes = new Uint8Array(hex.length / 2)
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16)
    }
    return bytes
  }
  const bin = atob(raw)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

function uint8ToBase64(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function base64ToUint8(b64: string): Uint8Array {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

export interface PresencePeer {
  userId: string
  name: string
  color: string
}

export class SupabaseYjsProvider {
  public readonly doc: Y.Doc
  public readonly awareness: Awareness
  private channel: RealtimeChannel | null = null
  private destroyed = false
  private subscribed = false
  private onPeersChange?: (peers: PresencePeer[]) => void

  constructor(
    private supabase: SupabaseClient,
    private pageId: string,
    doc: Y.Doc,
    private userInfo: PresencePeer,
    onPeersChange?: (peers: PresencePeer[]) => void,
    autoConnect = true,
  ) {
    this.doc = doc
    this.awareness = new Awareness(doc)
    this.onPeersChange = onPeersChange
    this.awareness.setLocalStateField('user', { name: userInfo.name, color: userInfo.color })

    this.doc.on('update', this.handleDocUpdate)
    this.awareness.on('update', this.handleAwarenessUpdate)
    if (autoConnect) {
      void this.connect()
    }
  }

  public async connect() {
    this.destroyed = false
    const topic = `realtime:page:${this.pageId}`
    const existing = this.supabase.getChannels?.().find((c) => c.topic === topic)
    if (existing) {
      await this.supabase.removeChannel(existing)
    }
    if (this.destroyed) return

    this.channel = this.supabase.channel(`page:${this.pageId}`, {
      config: { presence: { key: this.userInfo.userId } },
    })

    this.channel
      .on('broadcast', { event: 'yjs-update' }, ({ payload }) => {
        if (this.destroyed || !payload?.update) return
        Y.applyUpdate(this.doc, base64ToUint8(payload.update), 'remote')
      })
      .on('broadcast', { event: 'yjs-sync-req' }, () => {
        if (this.destroyed) return
        const fullUpdate = Y.encodeStateAsUpdate(this.doc)
        this.channel?.send({
          type: 'broadcast',
          event: 'yjs-update',
          payload: { update: uint8ToBase64(fullUpdate) },
        })
      })
      .on('broadcast', { event: 'yjs-awareness' }, ({ payload }) => {
        if (this.destroyed || !payload?.update) return
        applyAwarenessUpdate(this.awareness, base64ToUint8(payload.update), 'remote')
      })
      .on('presence', { event: 'sync' }, () => {
        if (!this.channel || !this.onPeersChange) return
        const state = this.channel.presenceState<PresencePeer>()
        const peers: PresencePeer[] = []
        for (const entries of Object.values(state)) {
          if (entries[0]) peers.push(entries[0])
        }
        this.onPeersChange(peers)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && !this.destroyed) {
          this.subscribed = true
          await this.channel?.track(this.userInfo)
          this.channel?.send({ type: 'broadcast', event: 'yjs-sync-req', payload: {} })
        }
      })
  }

  private handleDocUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === 'remote' || this.destroyed || !this.subscribed) return
    this.channel?.send({
      type: 'broadcast',
      event: 'yjs-update',
      payload: { update: uint8ToBase64(update) },
    })
  }

  private handleAwarenessUpdate = (
    { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
    origin: unknown,
  ) => {
    if (origin === 'remote' || this.destroyed || !this.subscribed) return
    const changed = added.concat(updated, removed)
    const encoded = encodeAwarenessUpdate(this.awareness, changed)
    this.channel?.send({
      type: 'broadcast',
      event: 'yjs-awareness',
      payload: { update: uint8ToBase64(encoded) },
    })
  }

  public destroy() {
    this.destroyed = true
    this.subscribed = false
    this.doc.off('update', this.handleDocUpdate)
    this.awareness.off('update', this.handleAwarenessUpdate)
    this.awareness.destroy()
    if (this.channel) {
      this.supabase.removeChannel(this.channel)
      this.channel = null
    }
  }
}

export function extractPlainText(blocks: unknown[]): string {
  const parts: string[] = []
  const walk = (items: unknown[]) => {
    for (const item of items) {
      if (!item || typeof item !== 'object') continue
      const b = item as { content?: unknown[]; children?: unknown[] }
      if (Array.isArray(b.content)) {
        for (const inline of b.content) {
          if (inline && typeof inline === 'object' && 'text' in inline) {
            parts.push(String((inline as { text: unknown }).text))
          }
        }
      }
      if (Array.isArray(b.children)) walk(b.children)
    }
  }
  walk(blocks)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}
