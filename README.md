# DevFlow
Manage projects, tasks and sprints in a private workspace. React and Vite call an Express API backed by Prisma and PostgreSQL. Accounts use bcrypt and expiring JWTs.

## Local setup
Use Node 24, npm and an empty PostgreSQL database. Set DATABASE_URL and a high-entropy JWT_SECRET in apps/api/.env. Never commit credentials.

1. In apps/api run `npm ci`, `npm run db:generate`, `npx prisma migrate deploy`, then `npm start`.
2. In apps/web run `npm ci` and `npm run dev`. Open http://localhost:5173 and sign up.
3. Create a project and tasks, then sign out and sign back in to verify saved work.

## Vercel
Import the repo root as Other. Connect a dedicated production PostgreSQL database using DATABASE_URL and optionally DATABASE_URL_UNPOOLED. Redeploy after connecting. Production builds apply Prisma migrations. The frontend uses /api on the same origin. Without a database, API requests fail closed. Use a separate database for previews and migrate it independently.

Set JWT_SECRET in private production environment variables for independent key management. Otherwise the function generates a random key once in a server-only database table. Restrict database and backup access. Set JWT_EXPIRES_IN to change the one-hour default.
