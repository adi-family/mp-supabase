# Supabase

Connect ADI agents and assistants to [Supabase](https://supabase.com/docs/guides/getting-started/mcp) through Supabase's official remote Model Context Protocol (MCP) server, and react automatically to Supabase Database Webhooks. Inspect schemas, run SQL, manage migrations, check logs, and work with Edge Functions.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `supabase` | Supabase's official Streamable HTTP MCP server (`https://mcp.supabase.com/mcp`) |
| trigger | `supabase-webhook` | Webhook trigger (`POST /api/hooks/supabase-webhook`) that verifies a shared secret header, emits `supabase.<schema>.<table>.<type>` ADI events, and optionally launches an agent |

## What it does

- **Postgres & SQL** — Inspect schemas, run queries, apply migrations, and check advisors.
- **Logs & debugging** — Pull Postgres, Auth, API, and Edge Function logs.
- **Project management** — List projects, branches, and generate typed database definitions.
- **Webhook automation** — Receive Supabase Database Webhooks (`INSERT`, `UPDATE`, `DELETE`), verify a shared HTTP header secret, emit `supabase.<schema>.<table>.<type>` platform events, and optionally launch an agent.

## Install it

```sh
adi-mono marketplace install adi/supabase
```

This registers:

1. The `supabase` MCP server definition (`https://mcp.supabase.com/mcp`, Streamable HTTP transport) in your ADI MCP store.
2. The `supabase-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp supabase
```

Verify both elements:

```sh
adi-mono mcp show supabase
adi-mono triggers show supabase-webhook
```

## Configure the webhook trigger

1. **Register on ADI Relay and enable the trigger**:

```sh
adi-mono triggers save supabase-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

2. **Create a Database Webhook in Supabase** — In the Supabase Dashboard (**Database → Webhooks → Create a new hook**), choose the table and events (`Insert`, `Update`, `Delete`), set **Type** to **HTTP Request (POST)** with your relay URL, and add an HTTP header `x-webhook-secret` with a random secret value.

3. **Store the secret in ADI** so `supabase-webhook` verifies every delivery:

```sh
adi-mono secrets set SUPABASE_WEBHOOK_SECRET "<your-supabase-webhook-secret>"
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `SUPABASE_WEBHOOK_SECRET` | Name of the ADI secret holding the shared webhook header value. |
| `secret_header` | `x-webhook-secret` | Incoming HTTP header checked against the secret (supports `Authorization: Bearer <secret>` if set to `authorization`). |
| `agent` | `""` | Optional ADI agent id to launch when a matching webhook arrives. |
| `events` | `*` | Comma-separated `<schema>.<table>.<op>`, `<table>.<op>`, `<table>`, or `<op>` (`insert`/`update`/`delete`) values that launch `agent` (`*` matches all). |
| `emit_events` | `true` | Emit `supabase.<schema>.<table>.<type>` events onto the ADI event bus. |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://mcp.supabase.com/mcp`)
- **Auth**: OAuth 2.1 — sign in with your Supabase account when prompted. You can optionally scope to a single project or read-only mode via URL parameters (`?project_ref=<id>&read_only=true`).

## Verify

Once connected and authenticated, try asking your agent:

> "List my Supabase projects and summarize the tables in my active database."

## Links

- Official MCP documentation: https://supabase.com/docs/guides/getting-started/mcp
- Supabase Database Webhooks documentation: https://supabase.com/docs/guides/database/webhooks
