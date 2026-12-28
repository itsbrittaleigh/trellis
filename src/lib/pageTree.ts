import type { Page } from '../types/database'

export interface PageTreeNode {
  page: Page
  children: PageTreeNode[]
}

export function buildPageTree(pages: Page[]): PageTreeNode[] {
  const active = pages.filter((p) => !p.is_trashed)
  const map = new Map<string, PageTreeNode>()
  for (const p of active) {
    map.set(p.id, { page: p, children: [] })
  }

  const roots: PageTreeNode[] = []
  for (const p of active) {
    const node = map.get(p.id)!
    if (p.parent_id && map.has(p.parent_id)) {
      map.get(p.parent_id)!.children.push(node)
    } else {
      roots.push(node)
    }
  }

  const sortNodes = (nodes: PageTreeNode[]) => {
    nodes.sort((a, b) => a.page.position - b.page.position)
    nodes.forEach((n) => sortNodes(n.children))
  }
  sortNodes(roots)
  return roots
}

export function getBreadcrumbs(pages: Page[], pageId: string): Page[] {
  const byId = new Map(pages.map((p) => [p.id, p]))
  const trail: Page[] = []
  let current = byId.get(pageId)
  const seen = new Set<string>()
  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    trail.unshift(current)
    current = current.parent_id ? byId.get(current.parent_id) : undefined
  }
  return trail
}
