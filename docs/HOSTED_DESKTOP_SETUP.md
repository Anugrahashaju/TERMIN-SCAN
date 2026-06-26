# TerminScan Hosted Dashboard + Desktop Client

TerminScan now supports a hosted-dashboard model:

- You host the central Next.js and Supabase platform.
- Users sign in to your dashboard.
- Users run TerminScan Desktop on their own machines.
- The desktop client performs the local scan and uploads results to `/api/ingest`.

## Required environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NVD_API_KEY=
```

## Hosted dashboard setup

1. Run the SQL in `supabase/schema.sql`.
2. Start the dashboard with `npm run dev`.
3. Sign in and open `/settings`.
4. Generate an `AGENT_KEY`.

## Desktop client development

```powershell
npm install
npm run desktop:dev
```

## Desktop client packaging

```powershell
npm run desktop:pack
```

The Windows installer is written to `dist-desktop`.

## Desktop client end-user config

```text
INGEST_ENDPOINT=https://your-app.example.com/api/ingest
AGENT_KEY=tsa_...
AGENT_ID=my-laptop
```

## Safety model

- Only `127.0.0.1` and private LAN targets are allowed.
- Public IPs are blocked.
- Uploaded findings containing public hosts are rejected by the server.
