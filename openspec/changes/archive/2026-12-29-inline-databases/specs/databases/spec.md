# Spec Delta

## ADDED Requirements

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
