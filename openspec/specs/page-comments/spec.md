# page-comments Specification

## Purpose

Enables collaborative page-level and block-anchored comment threads with replies, resolution state, and realtime synchronization across workspace members.

## Requirements

### Requirement: Page-level and block-anchored comments
The system SHALL allow authorized workspace members to create comment threads at the page level or anchored to a specific block ID, and reply to existing threads.

#### Scenario: Adding a block-anchored comment
- **WHEN** a user highlights inline text and clicks Comment in the formatting toolbar, or selects Comment from a block's `⋮⋮` handle menu, and submits a comment
- **THEN** the comment thread is saved with the page ID and block ID and appears in the comments panel for all viewers

#### Scenario: Switching to a page-level comment
- **WHEN** a user opens the Comments panel from the page top bar (or clicks Clear on an active block anchor) and submits a comment
- **THEN** the comment thread is saved with `block_id = null` as a page-level comment

### Requirement: Resolving and reopening comment threads
The system SHALL allow workspace members to mark a comment thread as resolved or reopen a resolved thread.

#### Scenario: Resolving a comment thread
- **WHEN** a user clicks Resolve on an open comment thread
- **THEN** the thread moves to the resolved state and is hidden from the default open-comments filter

### Requirement: Realtime comment synchronization
The system SHALL broadcast new comments, replies, and resolution changes in realtime to all collaborators viewing the page.

#### Scenario: Receiving a reply in realtime
- **WHEN** Collaborator A posts a reply to a comment thread while Collaborator B has the page open
- **THEN** Collaborator B sees the new reply appear without refreshing the page
