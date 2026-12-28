# workspace-permissions Specification

## Purpose

Defines workspaces, role-based membership, private versus shared page visibility, public read-only share links, and database-enforced access control.

## Requirements

### Requirement: Workspace creation and membership roles
The system SHALL allow authenticated users to create workspaces and assign member roles of `Owner`, `Admin`, or `Member`.

#### Scenario: Creator becomes workspace Owner
- **WHEN** an authenticated user creates a new workspace
- **THEN** the system assigns that user the `Owner` role in the workspace

#### Scenario: Owner or Admin invites a member
- **WHEN** a workspace `Owner` or `Admin` adds a user to the workspace with a specified role
- **THEN** the invited user gains access to the workspace with that role's permissions

### Requirement: Private and shared page visibility
The system SHALL support `private` (creator-only) and `workspace` (shared with all workspace members) visibility levels for pages, enforced by row-level security.

#### Scenario: Private page isolation
- **WHEN** a user creates a page marked `private`
- **THEN** other members of the same workspace cannot read or modify the page via UI or direct database queries

#### Scenario: Sharing a private page with the workspace
- **WHEN** the creator of a `private` page changes its visibility to `workspace`
- **THEN** all current members of that workspace can view and edit the page

### Requirement: Public read-only share links
The system SHALL allow workspace members with edit access to a page to enable or revoke a public read-only link identified by a unique `share_token`.

#### Scenario: Viewing a publicly shared page
- **WHEN** an unauthenticated or external user visits a valid public share URL containing an active `share_token`
- **THEN** the system renders the page content in read-only mode without exposing private workspace pages or editing controls

#### Scenario: Revoking a public share link
- **WHEN** an authorized user disables public sharing for a page
- **THEN** the existing `share_token` immediately stops granting access to the page
