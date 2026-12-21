# DibsFrontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Connexion Google

The client login and registration pages use Google Identity Services. To enable the button:

1. Create a Google OAuth **Web application** client and add `http://localhost:4200` (and the deployed frontend origin) to its authorized JavaScript origins.
2. Set the same public client ID in `GOOGLE_CLIENT_ID` in the backend `.env` and `googleClientId` in `src/environments/environment.ts`.
3. Run `database/migrations/002_google_auth.sql` against `dibs_db`.

The backend verifies the Google ID token and only permits accounts with a verified email. Google sign-in is for clients; administrators continue to use their password login. No Google client secret is needed for this flow.

## WhatsApp contact

The home page and service catalogue link each service card to the DIBS WhatsApp account. Configure `whatsappNumber` in `src/environments/environment.ts` using the international phone number with digits only (country code included, without `+`, spaces, or punctuation). Each link opens WhatsApp with a message naming the selected service.

## Service images

Put local service images in the project-root `images/` folder and map each service name to its filename in `src/app/core/service-image.ts`. Angular publishes that folder under `/images/`. An image saved on the service record takes precedence; services without a matching asset or saved image keep the placeholder.

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
