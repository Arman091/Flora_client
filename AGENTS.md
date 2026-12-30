# AGENTS.md

## Project Overview

FloralCart is an e-commerce frontend built with React 18 and Create React App.

- **Framework:** React 18 (`react-scripts`), JavaScript only
- **State management:** Redux Toolkit and React Redux
- **Routing:** React Router v6
- **Styling:** Tailwind CSS v3.4, Headless UI, and lucide-react
- **Forms and validation:** React Hook Form and Zod
- **API requests:** Axios with JWT authentication and refresh-token handling
- **Notifications:** Firebase Cloud Messaging (FCM)

**Do not introduce TypeScript, Vite, or Next.js** unless explicitly requested.

## Commands

```bash
npm start
npm run build
npm test
```

Use Node.js 22.x.

## Project Structure

- `src/components/` — Reusable UI components
- `src/context/` — React context providers, including authentication
- `src/redux/` — Redux store and slices
- `src/service/` — API client and request methods
- `src/index.js` — Application entry point and provider setup
- `src/App.js` — Main application and routes
- `src/index.css` — Global styles and design tokens
- `tailwind.config.js` — Tailwind configuration

Follow the existing structure when adding features. Avoid unnecessary dependencies and architectural changes.

## Application Architecture

### Provider Setup

The application entry point configures Redux, authentication, routing, and React Strict Mode. `App` includes the FCM and data providers.

Check the existing provider hierarchy before modifying context, routing, or global state.

### Routes

- `/` — Product listing
- `/product/:id` — Product details
- `/cart` — Shopping cart

Preserve existing route behavior when adding or modifying pages.

### Redux

The Redux store is defined in `src/redux/store.js` and currently includes:

- `getAllProducts`
- `getProductDetail`
- `cart`

Follow existing slice and async-action patterns when extending state management.

### Authentication

Authentication is managed by `src/context/AuthProvider.jsx`.

The existing implementation stores authentication data in `localStorage`:

- `authUser`
- `accessToken`
- `refreshToken`

Use `useAuth()` to access the authentication context. Use the existing `login()` and `logout()` methods rather than introducing a parallel authentication mechanism.

### API Layer

The API layer is in `src/service/`.

- `axios-base.js` configures the Axios instance, authentication headers, and refresh-token interceptor.
- `api-methods.js` provides reusable HTTP methods.
- API errors are normalized into `{ status, message, data, originalError }`.

Reuse the existing API layer instead of creating separate Axios instances or duplicating authentication logic.

The backend URL and local/production configuration are managed in `src/lib/config.js`.

## Coding Conventions

- Use JavaScript and JSX; follow existing file naming and component patterns.
- Use PascalCase for React component files and the existing naming convention for utilities and configuration files.
- Prefer reusable components and functions over duplicated logic.
- Preserve existing behavior unless the task explicitly requires a change.
- Avoid unrelated refactoring and unnecessary package installations.
- Check existing implementations before introducing new abstractions.

## Styling

- Use Tailwind CSS and the project's existing design tokens.
- Design tokens are defined in `src/index.css` and mapped in `tailwind.config.js`.
- Prefer semantic classes such as `text-text-primary` and `bg-brand` over hardcoded colors.
- If a required design token does not exist, add it consistently to both files.
- Use the existing shared Button component at `src/components/common/button.jsx`.
- Follow the project's existing responsive breakpoints and styling patterns.

## Testing and Validation

- Tests use Jest and React Testing Library through Create React App.
- Test setup is in `src/setupTests.js`.
- Always ask the user for permission before writing or adding a test case for any component, every time.
- Only add new test cases when the user explicitly approves.
- Run the relevant tests and `npm run build` when practical.
- Do not assume existing boilerplate tests accurately represent the application's current behavior.

## Environment and Security

- Client-side environment variables use the `REACT_APP_` prefix.
- Firebase configuration and VAPID settings are supplied through environment variables.
- Never add new secrets, access tokens, or private credentials to source control.
- Do not expose or log authentication tokens.
- Preserve the existing environment configuration approach.

## General Instructions

1. Inspect the relevant files before making changes.
2. Make the smallest change that correctly solves the requested task.
3. Follow existing project patterns unless there is a clear reason to change them.
4. Avoid unrelated edits and speculative improvements.
5. Summarize the changes and mention any tests or build checks performed.
