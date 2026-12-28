# page-navigation Specification

## Purpose

Provides the responsive workspace shell, nested page hierarchy, favorites, trash/restore lifecycle, and full-text quick search across accessible pages.

## Requirements

### Requirement: Responsive collapsible sidebar
The system SHALL render a collapsible sidebar that displays workspaces, favorites, shared pages, private pages, and trash, adapting to desktop and mobile viewports.

#### Scenario: Mobile sidebar toggle
- **WHEN** a user views the application on a narrow mobile viewport
- **THEN** the sidebar collapses into an on-demand drawer that can be opened and dismissed without obscuring page reading

### Requirement: Nested page hierarchy and reordering
The system SHALL allow users to create nested subpages, expand/collapse parent pages, and move or reorder pages within the sidebar tree.

#### Scenario: Creating a nested subpage
- **WHEN** a user clicks the add-subpage action on an existing page
- **THEN** a new page is created with `parent_id` set to that page and appears indented under it in the sidebar

#### Scenario: Moving a page to another parent
- **WHEN** a user moves a page to a different parent or root level
- **THEN** the page's hierarchy and ordering persist and update for all workspace members

### Requirement: Favorites and trash lifecycle
The system SHALL allow users to star/unstar favorite pages and soft-delete pages to Trash, where they can be restored or permanently deleted.

#### Scenario: Soft deleting and restoring a page
- **WHEN** a user moves a page to Trash and later clicks Restore
- **THEN** the page is hidden from the main sidebar while trashed and returns to its prior parent position upon restoration

### Requirement: Full-text quick search
The system SHALL provide a keyboard-accessible quick search modal (`Cmd/Ctrl + K`) that searches page titles and extracted plain-text content across all accessible pages.

#### Scenario: Searching by body text
- **WHEN** a user types a query matching text inside a page's blocks into quick search
- **THEN** the system returns matching accessible pages ranked by relevance and navigates to the selected page on click or Enter
