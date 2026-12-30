# My Foundation Phase Hub

Private personal organisation portal for a Grade 3 educator and Foundation Phase HOD at Genesis Christian College.

This is a source-code export of the published portal, including the latest **Scanned Assessments** feature. It includes fictional sample records only. It does not include the live database, learner information, guardian contact details, uploads, backups, login credentials or site repository credentials.

The existing hosted portal remains unchanged. This export is an independent copy to place in your own GitHub repository.

## What is included

- `web/index.html` — interface shell
- `web/style.css` — responsive botanical styling
- `web/app.js` — portal application and client functionality
- `web/plan-reference.js` — editable Grade 3 planning reference content and term/subject summaries
- `worker/api.js` — Cloudflare Worker private workspace, revision backups and upload/download API
- `worker/build.mjs` — packages the frontend and API as a Worker
- `worker/test.mjs` — automatic storage and authorisation logic tests using a local database and in-memory file storage
- `drizzle/0000_workspace.sql` — database schema
- `hosting.example.json` — example ChatGPT Sites manifest showing binding names (no actual project ID)
- `package.json` — build and test commands
- `.gitignore` — excludes private configuration, generated output and local records

## Put the source in a private GitHub repository

1. Sign in to GitHub and choose **New repository**.
2. Name it `my-foundation-phase-hub` and select **Private**. Keep the repository empty if uploading with Git.
3. Extract the ZIP file on your computer.
4. Open your new repository, select **Add file → Upload files**, or use the upload link on the empty repository screen.
5. Upload the extracted files and folders (not just the ZIP), including `web`, `worker`, `drizzle`, `README.md`, `package.json`, `hosting.example.json` and `.gitignore`. Commit the files.

Alternatively, if you have Git installed, open a terminal in the extracted folder and run:

```sh
git init
git add .
git commit -m "Import My Foundation Phase Hub"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/my-foundation-phase-hub.git
git push -u origin main
```

Replace YOUR-USERNAME with your actual GitHub username. Do not put a password or access token in the remote URL or commit credentials.

## Check and build the source

Install Node.js version 22.13 or later. There are no external JavaScript package dependencies for these commands.

```sh
npm run check
npm test
npm run build
```

The build generates `dist/server/index.js` and a copy of the database migration. The original Sites deployment expects a real `.openai/hosting.json` manifest; this export intentionally excludes the original Site identity. To build a Sites-specific manifest, use the example as a starting point and supply the project ID for the intended Site. The build can also run without that manifest.

## Important: GitHub is source control, not the live portal

Uploading code to GitHub does not automatically deploy the portal or transfer your records. GitHub Pages only hosts static assets; it will not run the private Worker API or store assessment uploads.

The existing portal uses the ChatGPT Sites authentication gateway, Cloudflare D1 (binding `DB`) and Cloudflare R2 (binding `BUCKET`). The API trusts the authenticated user ID header injected by Sites. **Do not deploy the Worker directly to a public external endpoint as-is.** On another host, a caller may be able to forge that header. Before independent hosting, implement a verified authentication gateway or server-side token validation, restrict access to your account, provision your own D1 database and R2 bucket, apply the migration, and test isolation and backups. Do not use real learner or staff records until privacy and security requirements are met and school approval is obtained.

The code contains your personalised name, school name and planning materials. Keep the repository private unless you intentionally remove these details and have permission to publish the planning materials.

## Data and document backups

The repository contains code and sample data only. In the existing portal, export a JSON records backup from Settings & Data and download important uploaded files separately. The JSON contains attachment references, not the uploaded files themselves. Keep backups in a secure approved location, not in GitHub. Migrating existing records and files to a new host requires a separate data migration and validation.

## Export notes

Source snapshot: latest published commit 5ac35a9c59fbcd0f726399f65a59e192153adc11. Application sources, database migration and API/test logic are retained from that version. The packaging script was adjusted to make the private Sites manifest optional during builds; README, package commands, ignore rules and a placeholder hosting example were added. The live portal was not changed.
