# Supabase MCP

Connect ADI agents and assistants to [Supabase](https://supabase.com/docs/guides/getting-started/mcp) through Supabase's official remote Model Context Protocol (MCP) server. Inspect schemas, run SQL, manage migrations, check logs, and work with Edge Functions.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `supabase` | Supabase's official Streamable HTTP MCP server (`https://mcp.supabase.com/mcp`) |

## What it does

- **Postgres & SQL** — Inspect schemas, run queries, apply migrations, and check advisors.
- **Logs & debugging** — Pull Postgres, Auth, API, and Edge Function logs.
- **Project management** — List projects, branches, and generate typed database definitions.

## Install it

```sh
adi-mono marketplace install adi/supabase
```

This registers the `supabase` MCP server definition (`https://mcp.supabase.com/mcp`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp supabase
```

Verify the server definition:

```sh
adi-mono mcp show supabase
```

## Authentication

- **Transport**: Streamable HTTP (`https://mcp.supabase.com/mcp`)
- **Auth**: OAuth 2.1 — sign in with your Supabase account when prompted. You can optionally scope to a single project or read-only mode via URL parameters (`?project_ref=<id>&read_only=true`).

## Verify

Once connected and authenticated, try asking your agent:

> "List my Supabase projects and summarize the tables in my active database."

## Links

- Official MCP documentation: https://supabase.com/docs/guides/getting-started/mcp
