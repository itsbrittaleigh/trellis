import type {
  DatabaseProperty,
  DatabaseRelation,
  Page,
  ViewConfig,
  ViewFilterRule,
} from '../types/database'

export type ValuesByPage = Record<string, Record<string, unknown>>

export function computeRollupValue(
  rowId: string,
  property: DatabaseProperty,
  relations: DatabaseRelation[],
  targetValuesByPage: ValuesByPage,
): unknown {
  const relPropId = property.config.relationPropertyId
  const targetPropId = property.config.targetPropertyId
  const agg = property.config.aggregation ?? 'count'
  if (!relPropId) return agg === 'list' ? [] : 0

  const linkedIds = relations
    .filter((r) => r.source_page_id === rowId && r.source_property_id === relPropId)
    .map((r) => r.target_page_id)

  if (agg === 'count') return linkedIds.length

  const values = linkedIds
    .map((tid) => (targetPropId ? targetValuesByPage[tid]?.[targetPropId] : undefined))
    .filter((v) => v !== undefined && v !== null && v !== '')

  if (agg === 'list') return values

  const nums = values.map((v) => Number(v)).filter((n) => !Number.isNaN(n))
  if (nums.length === 0) return 0
  const sum = nums.reduce((a, b) => a + b, 0)
  return agg === 'sum' ? sum : sum / nums.length
}

export function getEffectiveValue(
  row: Page,
  property: DatabaseProperty,
  valuesByPage: ValuesByPage,
  relations: DatabaseRelation[],
  targetValuesByPage: ValuesByPage,
): unknown {
  if (property.type === 'title') return row.title
  if (property.type === 'rollup') {
    return computeRollupValue(row.id, property, relations, targetValuesByPage)
  }
  if (property.type === 'relation') {
    return relations
      .filter((r) => r.source_page_id === row.id && r.source_property_id === property.id)
      .map((r) => r.target_page_id)
  }
  return valuesByPage[row.id]?.[property.id] ?? null
}

function matchesFilter(val: unknown, rule: ViewFilterRule): boolean {
  const isEmpty =
    val === null ||
    val === undefined ||
    val === '' ||
    (Array.isArray(val) && val.length === 0)

  switch (rule.operator) {
    case 'is_empty':
      return isEmpty
    case 'is_not_empty':
      return !isEmpty
    case 'equals':
      return String(val ?? '') === String(rule.value ?? '')
    case 'not_equals':
      return String(val ?? '') !== String(rule.value ?? '')
    case 'contains':
      if (Array.isArray(val)) return val.map(String).includes(String(rule.value ?? ''))
      return String(val ?? '').toLowerCase().includes(String(rule.value ?? '').toLowerCase())
    case 'gt':
      return Number(val) > Number(rule.value)
    case 'lt':
      return Number(val) < Number(rule.value)
    default:
      return true
  }
}

export function applyViewFiltersAndSorts(
  rows: Page[],
  properties: DatabaseProperty[],
  config: ViewConfig,
  valuesByPage: ValuesByPage,
  relations: DatabaseRelation[],
  targetValuesByPage: ValuesByPage,
): Page[] {
  const propMap = new Map(properties.map((p) => [p.id, p]))
  const filters = config.filters ?? []
  const sorts = config.sorts ?? []

  const filtered = rows.filter((row) => {
    if (row.is_trashed) return false
    return filters.every((rule) => {
      const prop = propMap.get(rule.propertyId)
      if (!prop) return true
      const val = getEffectiveValue(row, prop, valuesByPage, relations, targetValuesByPage)
      return matchesFilter(val, rule)
    })
  })

  if (sorts.length === 0) return filtered

  return [...filtered].sort((a, b) => {
    for (const sort of sorts) {
      const prop = propMap.get(sort.propertyId)
      if (!prop) continue
      const va = getEffectiveValue(a, prop, valuesByPage, relations, targetValuesByPage)
      const vb = getEffectiveValue(b, prop, valuesByPage, relations, targetValuesByPage)

      let cmp = 0
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb
      } else {
        cmp = String(va ?? '').localeCompare(String(vb ?? ''))
      }
      if (cmp !== 0) return sort.direction === 'asc' ? cmp : -cmp
    }
    return 0
  })
}
