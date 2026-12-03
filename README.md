This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Live Website

https://wdd430-portfolio-tan.vercel.app/

## Owner authentication

Public portfolio and products routes remain accessible to everyone. Project management lives under `/dashboard`, with create, edit, and delete Server Actions independently checking the current database owner. Auth.js v5 uses Credentials, bcrypt password hashes, and eight-hour JWT sessions. There is no registration endpoint.

Keep a pooled `POSTGRES_URL` and a random `AUTH_SECRET` in the ignored `.env.local`. For local production-server checks, set `AUTH_TRUST_HOST=true` only in that local file. Vercel supplies its trusted deployment host automatically. Configure `AUTH_SECRET` and the existing database connection for each deployment environment before deployment.

Run `npm run setup:owner` in an interactive terminal to choose the owner's name, email, and password. In PowerShell with script execution disabled, use `npm.cmd run setup:owner`. Password entry is hidden. The command requires at least 12 characters and at most 72 UTF-8 bytes, stores only a bcrypt hash, and never replaces an existing owner. `sql/owner.sql` adds a single-row `portfolio_owner` table without modifying existing projects. The same database supplies the owner identity in every environment connected to it.

Sign in at `/login`, manage projects at `/dashboard/projects`, and use Sign Out to return to the home page. Public project details are available at `/projects/[id]`.

Run `npm test`, `npm run lint`, `npx next typegen`, `npx tsc --noEmit`, and `npm run build` to verify the implementation. The automated authentication tests cover safe identity fields, login validation, redirect handling, owner-only mutations, input validation, parameterized SQL, and cache revalidation without modifying the database.
