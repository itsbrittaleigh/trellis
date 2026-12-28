import * as Y from 'yjs'
import { vi } from 'vitest'
import { extractPlainText, SupabaseYjsProvider } from './yjsProvider'

describe('SupabaseYjsProvider & plain-text extraction', () => {
  it('merges concurrent Y.Doc updates across two providers via broadcast', () => {
    const handlers: Record<string, Array<(msg: { payload: unknown }) => void>> = {}

    const makeMockSupabase = () =>
      ({
        channel: () => {
          const ch = {
            on: (_type: string, filter: { event: string }, cb: (msg: { payload: unknown }) => void) => {
              handlers[filter.event] = handlers[filter.event] ?? []
              handlers[filter.event].push(cb)
              return ch
            },
            subscribe: (cb: (status: string) => void) => {
              cb('SUBSCRIBED')
              return ch
            },
            track: vi.fn().mockResolvedValue(undefined),
            send: ({ event, payload }: { event: string; payload: unknown }) => {
              for (const h of handlers[event] ?? []) {
                h({ payload })
              }
            },
            presenceState: () => ({}),
          }
          return ch
        },
        removeChannel: vi.fn(),
      }) as unknown as Parameters<typeof SupabaseYjsProvider['prototype']['destroy'] extends never ? never : never>[0]

    const docA = new Y.Doc()
    const docB = new Y.Doc()

    const provA = new SupabaseYjsProvider(
      makeMockSupabase() as never,
      'page-1',
      docA,
      { userId: 'u1', name: 'Alice', color: '#2563eb' },
    )
    const provB = new SupabaseYjsProvider(
      makeMockSupabase() as never,
      'page-1',
      docB,
      { userId: 'u2', name: 'Bob', color: '#dc2626' },
    )

    docA.getArray('items').insert(0, ['hello'])
    docB.getArray('items').insert(1, ['world'])

    expect(docA.getArray('items').toArray()).toEqual(docB.getArray('items').toArray())
    expect(docA.getArray('items').toArray()).toContain('hello')
    expect(docA.getArray('items').toArray()).toContain('world')

    provA.destroy()
    provB.destroy()
  })

  it('extracts plain text from nested BlockNote blocks', () => {
    const blocks = [
      { content: [{ text: 'Project' }, { text: ' Plan' }], children: [{ content: [{ text: 'Milestone 1' }] }] },
      { content: [{ text: 'Summary' }] },
    ]
    expect(extractPlainText(blocks)).toBe('Project Plan Milestone 1 Summary')
  })
})
