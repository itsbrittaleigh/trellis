# databases Specification

## Purpose

Provides Notion-style structured databases where each row is a full page, supporting typed properties, Relations, Rollups, and Table, Board, List, Calendar, and Gallery views.

## Requirements

### Requirement: Page-backed database items and typed properties
The system SHALL allow users to create databases where every row is a page with customizable properties of types `title`, `text`, `number`, `select`, `multi_select`, `checkbox`, `date`, `person`, `relation`, and `rollup`.

#### Scenario: Opening a database row as a page
- **WHEN** a user clicks to open a row in any database view
- **THEN** the system opens the row as a full page containing its typed properties header and a BlockNote block editor body

#### Scenario: Private and shared database visibility inheritance
- **WHEN** a user creates a database under the Private sidebar section or toggles a database's visibility via Share
- **THEN** the database page and its row pages adopt that `private` or `workspace` visibility

### Requirement: Multiple database views
The system SHALL support switching and saving views over a database in `table`, `board` (Kanban grouped by a Select/Person property), `list`, `calendar` (positioned by a Date property), and `gallery` (card grid) layouts.

#### Scenario: Dragging a card in Board view
- **WHEN** a user drags a database item card from one Select-group column to another in Board view
- **THEN** the item's underlying Select property updates immediately and persists for all collaborators

#### Scenario: Viewing items on Calendar view
- **WHEN** a user switches to Calendar view with a configured Date property
- **THEN** database items with dates in the visible month render on their corresponding calendar days

### Requirement: Filtering and sorting per view
The system SHALL allow each database view to define independent filter rules and multi-column sort rules persisted in the view configuration.

#### Scenario: Filtering a Table view
- **WHEN** a user adds a filter where `Status = In Progress` on a Table view
- **THEN** only matching rows display in that view while other views of the same database remain unfiltered

### Requirement: Relations and Rollups across databases
The system SHALL allow a `relation` property to link items from one database to items in a target database, and a `rollup` property to aggregate values (such as count, sum, or list) across related items.

#### Scenario: Computing a Rollup count
- **WHEN** a `Projects` database has a `relation` to `Tasks` and a `rollup` configured to count related tasks
- **THEN** each project row displays the live count of linked tasks and updates when links change
