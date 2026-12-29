# Spec Delta

## ADDED Requirements

### Requirement: Inline database slash commands and custom block
The system SHALL provide `/` slash commands to insert a new inline database or a linked view of an existing database as a custom block inside the BlockNote editor, synchronized via Yjs across collaborators.

#### Scenario: Inserting a new inline database via slash command
- **WHEN** a user types `/` in the editor and selects "Database - Inline"
- **THEN** the editor inserts an inline database block bound to a newly created child database and syncs the block to connected collaborators

#### Scenario: Inserting a linked database view via slash command
- **WHEN** a user types `/` in the editor and selects "Linked view of database"
- **THEN** the editor inserts an inline database block that prompts the user to select an existing workspace database to embed

#### Scenario: Viewing a page with an inline database on a public share link
- **WHEN** an unauthenticated visitor opens a shared public page containing an inline database block
- **THEN** the read-only editor renders a graceful placeholder indicating an embedded database instead of failing
