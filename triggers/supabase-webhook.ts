import { timingSafeEqual } from "node:crypto";
import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[supabase-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawBytes = await trigger.rawPayload();
const headers = await trigger.headers();

const secretVar = trigger.extra("webhook_secret_env", "SUPABASE_WEBHOOK_SECRET")!;
const secretHeaderName = trigger.extra("secret_header", "x-webhook-secret")!.toLowerCase();
const webhookSecret = await secrets.get(secretVar);

if (webhookSecret) {
  let provided = headers[secretHeaderName] ?? "";
  if (secretHeaderName === "authorization" && /^bearer\s+/i.test(provided)) {
    provided = provided.replace(/^bearer\s+/i, "").trim();
  }
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(webhookSecret, "utf8");
  if (!provided || a.length !== b.length || !timingSafeEqual(a, b)) {
    console.error(`[supabase-webhook] invalid or missing ${secretHeaderName} header`);
    process.exit(1);
  }
} else {
  console.warn(
    `[supabase-webhook] ${secretVar} is not set — skipping ${secretHeaderName} verification`,
  );
}

let payload: Record<string, any>;
try {
  payload = JSON.parse(new TextDecoder().decode(rawBytes));
} catch (err) {
  console.error(`[supabase-webhook] payload is not valid JSON: ${err}`);
  process.exit(1);
}

function clean(v: string): string {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const opType = clean(String(payload.type ?? payload.event ?? "event")) || "event";
const schema = payload.schema ? clean(String(payload.schema)) : "";
const table = payload.table ? clean(String(payload.table)) : "";
const eventKey =
  schema && table ? `${schema}.${table}.${opType}` : table ? `${table}.${opType}` : opType;
const record = payload.record ?? null;
const oldRecord = payload.old_record ?? null;
const recordId =
  record?.id !== undefined
    ? String(record.id)
    : oldRecord?.id !== undefined
      ? String(oldRecord.id)
      : "";

console.log(`[supabase-webhook] ${eventKey}${recordId ? ` id=${recordId}` : ""}`);

const summary = {
  type: opType,
  ...(schema ? { schema } : {}),
  ...(table ? { table } : {}),
  ...(recordId ? { record_id: recordId } : {}),
  ...(record ? { record } : {}),
  ...(oldRecord ? { old_record: oldRecord } : {}),
};

if (trigger.extraBool("emit_events", true)) {
  const eventName = `supabase.${eventKey}`;
  try {
    await events.emit(eventName, summary);
  } catch (err) {
    console.error(`[supabase-webhook] failed to emit ${eventName}: ${err}`);
  }
}

const agent = trigger.extra("agent");
const eventsRaw = trigger.extra("events", "*")!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      );

const tableOp = table ? `${table}.${opType}` : opType;
const matchesEvent =
  !allowedEvents ||
  allowedEvents.has(eventKey) ||
  allowedEvents.has(tableOp) ||
  (table && allowedEvents.has(table)) ||
  allowedEvents.has(opType);

if (agent && matchesEvent) {
  const preview = JSON.stringify(record ?? oldRecord ?? payload).slice(0, 1200);
  const lines = [
    `Supabase database event: ${eventKey}${recordId ? ` (id: ${recordId})` : ""}`,
    `Payload preview: ${preview}`,
    "",
    "Use the supabase MCP server to inspect related rows, schema context, or logs if needed, then take the appropriate action or summarize what changed.",
  ];

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[supabase-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}
