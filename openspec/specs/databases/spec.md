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

### Requirement: Inline and linked database embedding
The system SHALL allow users to create a new inline database inside a page or embed a linked view of an existing workspace database as an inline block, displaying its title, icon, and an action to open the underlying database as a full page.

#### Scenario: Creating a new inline database on a page
- **WHEN** a user inserts a new inline database block on a page
- **THEN** the system creates a child database page under the host page and renders the database inline inside the editor

#### Scenario: Embedding an existing database as a linked view
- **WHEN** a user inserts a linked database block and selects an existing workspace database
- **THEN** the system renders the selected database's properties and items inline without creating a duplicate database

#### Scenario: Opening an inline database as a full page
- **WHEN** a user clicks the "Open as full page" action on an inline or linked database block
- **THEN** the system navigates to the underlying database's full-page view

### Requirement: Independent view, filter, and sort state per inline instance
The system SHALL store and persist view configurations (including active tabs, filter rules, sort rules, and layout settings) per inline database block instance, independent of the main database and all other inline instances of the same database.

#### Scenario: Filtering an inline database without affecting the main database
- **WHEN** a user adds a filter or sort rule to an inline database block on Page A
- **THEN** only that inline block instance reflects the filter or sort while the main database and any other inline instances of that database remain unchanged

#### Scenario: Two inline instances of the same database on one page
- **WHEN** a user embeds two linked views of the same database on a page and configures different views, filters, or sorts on each
- **THEN** each instance persists and displays its own independent view configuration while sharing the underlying rows and property values
