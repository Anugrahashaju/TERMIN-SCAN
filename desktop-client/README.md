# TerminScan Desktop

TerminScan Desktop is the downloadable local scanning client for your hosted
TerminScan platform.

## What it does

- Runs the TCP scan locally on the end user's machine
- Restricts targets to localhost and the local private subnet
- Uploads findings to the hosted `/api/ingest` endpoint with the user's
  generated `AGENT_KEY`

## Development

From the repo root:

```powershell
npm install
npm run desktop:dev
```

## Packaging a Windows installer

From the repo root:

```powershell
npm install
npm run desktop:pack
```

The packaged output will be written to:

```text
dist-desktop
```

## End-user flow

1. Sign in to the hosted TerminScan dashboard
2. Open `/settings`
3. Generate an `AGENT_KEY`
4. Copy the `AGENT_KEY` and `agent_id`
5. Open TerminScan Desktop
6. Paste:
   - hosted ingest endpoint
   - agent key
   - agent id
   - optional private target
7. Click `Scan and upload`
