export type WorkspaceRole = 'owner' | 'admin' | 'member'
export type PageVisibility = 'private' | 'workspace'
export type PropertyType =
  | 'title'
  | 'text'
  | 'number'
  | 'select'
  | 'multi_select'
  | 'checkbox'
  | 'date'
  | 'person'
  | 'relation'
  | 'rollup'

export type DatabaseViewType = 'table' | 'board' | 'list' | 'calendar' | 'gallery'

export interface Profile {
  id: string
  display_name: string
  avatar_url: string | null
  updated_at: string
}

export interface Workspace {
  id: string
  name: string
  icon: string | null
  created_by: string
  created_at: string
}

export interface WorkspaceMember {
  workspace_id: string
  user_id: string
  role: WorkspaceRole
  created_at: string
  profiles?: Profile
}

export interface Page {
  id: string
  workspace_id: string
  parent_id: string | null
  database_id: string | null
  title: string
  icon: string | null
  cover_url: string | null
  visibility: PageVisibility
  share_token: string | null
  is_trashed: boolean
  trashed_at: string | null
  position: number
  yjs_state: string | null
  search_text: string
  created_by: string
  created_at: string
  updated_at: string
}

export interface DatabaseRecord {
  id: string
  page_id: string
  workspace_id: string
  created_at: string
}

export interface SelectOption {
  id: string
  label: string
  color: string
}

export interface PropertyConfig {
  options?: SelectOption[]
  targetDatabaseId?: string
  relationPropertyId?: string
  targetPropertyId?: string
  aggregation?: 'count' | 'sum' | 'avg' | 'list'
}

export interface DatabaseProperty {
  id: string
  database_id: string
  name: string
  type: PropertyType
  config: PropertyConfig
  position: number
}

export interface ViewFilterRule {
  propertyId: string
  operator: 'equals' | 'not_equals' | 'contains' | 'is_empty' | 'is_not_empty' | 'gt' | 'lt'
  value: unknown
}

export interface ViewSortRule {
  propertyId: string
  direction: 'asc' | 'desc'
}

export interface ViewConfig {
  filters?: ViewFilterRule[]
  sorts?: ViewSortRule[]
  groupByPropertyId?: string
  datePropertyId?: string
  coverPropertyId?: string
}

export interface DatabaseView {
  id: string
  database_id: string
  block_instance_id: string | null
  name: string
  type: DatabaseViewType
  config: ViewConfig
  position: number
}

export interface DatabasePropertyValue {
  page_id: string
  property_id: string
  value: unknown
}

export interface DatabaseRelation {
  source_page_id: string
  source_property_id: string
  target_page_id: string
}

export interface PageComment {
  id: string
  page_id: string
  block_id: string | null
  parent_comment_id: string | null
  author_id: string
  body: string
  resolved_at: string | null
  created_at: string
  profiles?: Profile
}
