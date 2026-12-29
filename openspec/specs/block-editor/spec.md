# block-editor Specification

## Purpose

Delivers Notion-style rich block editing with slash commands, page header customization, media uploads, and conflict-free live collaborative editing with presence.

## Requirements

### Requirement: Rich block editing and slash commands
The system SHALL provide a block-based editor supporting headings, paragraphs, bulleted/numbered lists, to-do checkboxes, code blocks, quotes, callouts, toggles, dividers, inline formatting, drag-and-drop block reordering, and a `/` slash command menu.

#### Scenario: Inserting a block via slash command
- **WHEN** a user types `/` in the editor and selects a block type such as Heading or To-do
- **THEN** the editor converts or inserts the corresponding block type at the cursor position

### Requirement: Page header metadata
The system SHALL allow users to set and update a page's title, emoji icon, and cover image.

#### Scenario: Updating page title and icon
- **WHEN** a user edits a page or database title or clicks its emoji icon (or Add/Change icon) to select a new emoji
- **THEN** the updated title and icon persist and immediately reflect in the page header, breadcrumbs, and sidebar tree

### Requirement: Media uploads to object storage
The system SHALL allow users to upload images and file attachments into blocks and page covers, storing them in Supabase Storage and rendering them via authorized URLs.

#### Scenario: Uploading an image block
- **WHEN** a user drops or selects an image file in the editor
- **THEN** the image is uploaded to object storage and rendered inline inside the page

### Requirement: Conflict-free realtime collaboration and presence
The system SHALL synchronize concurrent edits across connected clients using Yjs CRDT updates over Supabase Realtime Broadcast and display active collaborators' live cursors and presence avatars.

#### Scenario: Concurrent editing on the same block
- **WHEN** two users edit the same paragraph simultaneously in different browsers
- **THEN** both users' edits merge without data loss or overwriting and live cursors reflect each user's position

### Requirement: Durable snapshot and search-text persistence
The system SHALL persist Yjs document state snapshots and extracted plain text to Postgres so edits survive reloads and remain searchable without any AI features.

#### Scenario: Reloading after offline or concurrent edits
- **WHEN** a user refreshes the browser after making edits
- **THEN** the latest persisted Yjs state loads seamlessly and its plain-text content is indexed for quick search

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
