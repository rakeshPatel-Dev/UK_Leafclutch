# Admin Panel - Development Roadmap

This document outlines the planned development phases for the administrative panel. The goal is to build a maintainable, secure and scalable administration interface for managing the company's public website and its content.

The admin panel will be developed and deployed independently from the public website, communicating with the backend through REST APIs.

## Phase 1: Project Foundation

**Objective:** Establish a consistent application structure and development environment.

- [x] Initialize the Next.js application with TypeScript.
- [x] Configure Tailwind CSS.
- [x] Configure shadcn/ui.
- [x] Establish reusable design tokens and styling conventions.
- [x] Set up the application folder structure.
- [x] Add the environment variable template.
- [x] Establish the shared utilities, types and configuration structure.
- [x] Configure ESLint.
- [x] Configure code formatting.
- [x] Install the frontend package set (forms, validation, data fetching, tables, rich text, toasts).
- [x] Configure the testing toolchain (Vitest + Testing Library, Playwright). No specs yet by design.
- [ ] Set up the API client and data-fetching architecture (TanStack Query installed; client, providers and generated OpenAPI types pending the backend spec).
- [x] Establish initial documentation and development guidelines.
- [x] Add the initial admin-panel placeholder page.

**Deliverable:** A functional application foundation ready for feature development.

## Phase 2: Authentication and Access Control

**Objective:** Establish secure administrative access and permission management.

- [ ] Implement the login interface.
- [ ] Integrate authentication with the backend.
- [ ] Handle session persistence and expiration.
- [ ] Implement protected application routes.
- [ ] Support role-based access control (RBAC).
- [ ] Handle unauthorized and expired sessions.
- [ ] Implement logout functionality.
- [ ] Ensure permissions are enforced by the backend.

**Deliverable:** A secure administrative authentication and access-control workflow.

## Phase 3: Dashboard and Application Layout

**Objective:** Build the core administrative interface and navigation system.

- [x] Develop the responsive application shell.
- [x] Implement sidebar navigation.
- [x] Create the header and account menu.
- [x] Develop the dashboard overview.
- [x] Add relevant statistics and summary cards.
- [x] Implement activity and recent-update sections.
- [x] Establish reusable page layouts and navigation patterns.
- [ ] Handle loading, empty and error states.

**Deliverable:** A functional dashboard with consistent navigation and reusable interface components.

## Phase 4: Website Content Management

**Objective:** Provide administrators with the ability to manage public website content.

Modules will be implemented according to the approved PRD.

- [ ] Services management.
- [ ] Products and offerings management.
- [ ] Projects and portfolio management.
- [ ] Blog and article management.
- [ ] Careers and job application management.
- [ ] Policies and reports management.
- [ ] General website content and settings.
- [ ] Media and asset management.

Common functionality where applicable:

- Create, view, update and delete records.
- Draft and published content states.
- Search, filtering and pagination.
- Form validation.
- Content previews.
- Publishing and unpublishing workflows.
- Confirmation for destructive operations.

**Deliverable:** Functional content-management modules integrated with the backend.

## Phase 5: Enquiries and Operational Management

**Objective:** Enable administrators to manage incoming website interactions and operational data.

- [ ] Enquiry management.
- [ ] Enquiry status and categorization.
- [ ] Detailed enquiry views.
- [ ] Search and filtering.
- [ ] Job application review workflows.
- [ ] Relevant status updates and administrative actions.

**Deliverable:** A centralized interface for managing website enquiries and operational workflows.

## Phase 6: Advanced Functionality

**Objective:** Improve the administrative experience and introduce additional capabilities where required.

- [ ] Rich text editing.
- [ ] Advanced media handling.
- [ ] SEO metadata management.
- [ ] Content preview workflows.
- [ ] Audit logs for important administrative actions.
- [ ] Activity tracking.
- [ ] Bulk operations where appropriate.
- [ ] Additional reporting and analytics.
- [ ] Content versioning where required.

**Deliverable:** A more comprehensive administration platform with improved content workflows and operational visibility.

## Phase 7: Testing and Quality Assurance

**Objective:** Ensure application reliability, usability and maintainability.

- [ ] Test critical application logic.
- [ ] Add component and integration tests.
- [ ] Implement end-to-end tests for important workflows.
- [ ] Verify authentication and authorization flows.
- [ ] Validate form submissions and API error handling.
- [ ] Test responsive layouts.
- [ ] Review accessibility.
- [ ] Identify and resolve performance issues.
- [ ] Review application security and dependencies.

**Deliverable:** A tested and stable application ready for production deployment.

## Phase 8: Deployment and Production Readiness

**Objective:** Prepare the admin panel for independent production deployment.

- [ ] Configure production environment variables.
- [ ] Configure the admin subdomain.
- [ ] Set up the production build and deployment workflow.
- [ ] Configure HTTPS and appropriate security headers.
- [ ] Verify backend CORS and cookie configuration.
- [ ] Configure error monitoring.
- [ ] Verify production authentication and API connectivity.
- [ ] Perform final smoke testing.
- [ ] Document deployment and maintenance procedures.

**Deliverable:** An independently deployed administrative application ready for production use.

---

## Development Principles

The following principles will guide implementation throughout the project:

1. **Maintainability:** Prefer modular, reusable and understandable code over unnecessary abstraction.
2. **Type Safety:** Use TypeScript effectively and avoid unnecessary use of `any`.
3. **Security:** Treat authentication, authorization and input validation as essential requirements.
4. **Consistency:** Maintain consistent UI patterns, API interactions and coding conventions.
5. **Performance:** Avoid unnecessary requests, rendering and inefficient data handling.
6. **Accessibility:** Build interfaces that are usable with keyboards and assistive technologies.
7. **Testing:** Prioritize testing of critical business logic and administrative workflows.
8. **Documentation:** Keep technical documentation aligned with actual implementation.

## Notes

- The phases represent the planned development sequence, not fixed deadlines.
- Some phases may overlap depending on backend readiness and team coordination.
- Module scope and implementation priorities will follow the approved project requirements.
- Additional functionality will be introduced based on actual business needs rather than unnecessary complexity.

**Status (26 Nov 2026):** Phase 1 is complete apart from the API client. Next.js 16, React 19, Tailwind 4, shadcn/ui (Base UI), ESLint and Prettier are configured; the package set for forms, data fetching, tables and rich text is installed; Vitest and Playwright are wired up with no specs yet by design. Phase 3 is under way: the responsive shell, role-aware sidebar, header and account menu, and a dashboard with sample data are built, with honest "not built yet" screens for the remaining routes. Loading, empty and error states are still to do, and the dashboard figures are mock data until the API exists. Feature development and backend integration are pending.
