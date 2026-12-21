import { EmailMessage } from "cloudflare:email";
import { quoteServiceFor } from "./quote-service.mjs";

const ALLOWED_ORIGINS = new Set([
  "https://smartrealty.us",
  "https://www.smartrealty.us",
  "https://letsdothis1155.github.io",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 12_000;
const IP_LIMIT = 8;
const EMAIL_LIMIT = 3;
const MAX_RECONSTRUCTION_BODY_BYTES = 6_000;
const RECONSTRUCTION_LIMIT = 6;
const RECONSTRUCTION_CACHE_SECONDS = 60 * 60 * 24 * 7;
const CANONICAL_SITE = "https://smartrealty.us";

type AppEnv = Env & {
  OPENAI_API_KEY?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
};

function corsHeaders(request: Request): Headers {
  const origin = request.headers.get("Origin") || "";
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  });
  if (!origin) return headers;
  if (ALLOWED_ORIGINS.has(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}

function json(data: unknown, status: number, request: Request): Response {
  const headers = corsHeaders(request);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
}

function cleanHeader(value: string, max = 120): string {
  return value.replace(/[\r\n\0]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function hourBucket(): number {
  return Math.floor(Date.now() / 3_600_000);
}

function dayBucket(): string {
  return new Date().toISOString().slice(0, 10);
}

async function bump(kv: KVNamespace, key: string, ttl: number): Promise<number> {
  const current = Number.parseInt((await kv.get(key)) || "0", 10) || 0;
  const next = current + 1;
  await kv.put(key, String(next), { expirationTtl: ttl });
  return next;
}

type SignupBody = {
  name?: unknown;
  email?: unknown;
  note?: unknown;
  website?: unknown;
  company?: unknown;
  password?: unknown;
  phone?: unknown;
  city?: unknown;
  state?: unknown;
  intent?: unknown;
  service?: unknown;
};

type ReconstructionBody = {
  mode?: unknown;
  imageUrl?: unknown;
  imageUrls?: unknown;
  listingId?: unknown;
  roomType?: unknown;
};

type RoomAnalysis = {
  sceneKind: "interior" | "exterior" | "unusable";
  roomType: "living" | "bedroom" | "dining" | "kitchen" | "office" | "other";
  confidence: "low" | "moderate" | "high";
  width: number;
  depth: number;
  height: number;
  floorFinish: "oak" | "dark-wood" | "tile" | "carpet" | "concrete" | "other";
  floorPolygon: Array<{ x: number; z: number }>;
  walls: Array<{ id: "north" | "west" | "east" | "south"; windows: number; door: boolean }>;
  notes: string;
};

type ReconstructedRoom = {
  id?: string;
  photoIndices?: number[];
  mode: "vision" | "fallback";
  estimated: true;
  label: string;
  roomType: string;
  width: number;
  depth: number;
  height: number;
  photoUrl: string;
  sourcePhotoUrl: string;
  sourcePhotoUrls?: string[];
  floorPolygon?: Array<{ x: number; z: number }>;
  walls: Array<{ id: string; role: "wall"; windows: number; door: boolean }>;
  floor: { role: "floor"; finish: string };
  ceiling: { role: "ceiling" };
  objects: never[];
  analysis: {
    sceneKind: RoomAnalysis["sceneKind"];
    confidence: RoomAnalysis["confidence"];
    notes: string;
  };
};

type ReconstructedHouse = {
  mode: "vision" | "fallback";
  estimated: true;
  rooms: ReconstructedRoom[];
};

const INTENTS: Record<string, string> = {
  browse: "Browse homes / Blue Book",
  buy: "Buy",
  sell: "Sell / list",
  rent: "Rent / stay",
  services: "Listing copy — $150",
  dcw: "Daily Cache Wiper",
  advertise: "Website ad",
  bitcoin: "Bitcoin / node",
  investor: "Investor",
  other: "Other",
};

function cleanPhone(value: string): string {
  return value.replace(/[^\d+().\-\s]/g, "").replace(/\s+/g, " ").trim().slice(0, 32);
}

function cleanState(value: string): string {
  const s = cleanHeader(value, 40).toUpperCase();
  return s.length === 2 ? s : s.slice(0, 40);
}

function cleanIntent(value: string): string {
  const key = cleanHeader(value, 40).toLowerCase();
  return INTENTS[key] ? key : "";
}

function buildMime(opts: {
  fromName: string;
  fromEmail: string;
  to: string;
  replyName: string;
  replyEmail: string;
  subject: string;
  text: string;
  html: string;
}): string {
  const boundary = `b${crypto.randomUUID()}`;
  const fromName = cleanHeader(opts.fromName, 80);
  const replyName = cleanHeader(opts.replyName, 80);
  const subject = cleanHeader(opts.subject, 140);
  return [
    `From: "${fromName}" <${opts.fromEmail}>`,
    `To: <${opts.to}>`,
    `Reply-To: "${replyName}" <${opts.replyEmail}>`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    opts.text,
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    opts.html,
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

function bytesToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function deliverEmail(
  env: AppEnv,
  opts: {
    id: string;
    name: string;
    email: string;
    subject: string;
    attachmentPrefix: "account-request" | "quote-request";
    text: string;
    html: string;
  },
): Promise<{ emailed: boolean; via: string }> {
  const to = env.SIGNUP_TO;
  const from = env.SIGNUP_FROM;
  if (!to || !from) {
    console.error(JSON.stringify({ message: "signup email is not configured" }));
    return { emailed: false, via: "none" };
  }
  const fromName = env.SIGNUP_FROM_NAME || "Smart Realty USA";

  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `signup/${opts.id}`,
        },
        body: JSON.stringify({
          from: env.RESEND_FROM || `${fromName} <${from}>`,
          to: [to],
          reply_to: `${cleanHeader(opts.name, 80)} <${opts.email}>`,
          subject: opts.subject,
          text: opts.text,
          html: opts.html,
          attachments: [
            {
              filename: `${opts.attachmentPrefix}-${opts.id}.txt`,
              content: bytesToBase64(opts.text),
            },
          ],
        }),
      });
      const payload = await res.text();
      if (res.ok) {
        return { emailed: true, via: "resend" };
      }
      console.error(
        JSON.stringify({
          message: "resend email send failed",
          status: res.status,
          body: payload.slice(0, 300),
        }),
      );
    } catch (error) {
      console.error(
        JSON.stringify({
          message: "resend email send threw",
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }

  try {
    await env.EMAIL.send({
      to,
      from: { email: from, name: fromName },
      replyTo: { email: opts.email, name: opts.name },
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
    });
    return { emailed: true, via: "email-binding" };
  } catch (error) {
    console.error(
      JSON.stringify({
        message: "structured email send failed",
        error: error instanceof Error ? error.message : String(error),
        code: error && typeof error === "object" && "code" in error ? error.code : undefined,
      }),
    );
  }

  try {
    const raw = buildMime({
      fromName,
      fromEmail: from,
      to,
      replyName: opts.name,
      replyEmail: opts.email,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
    });
    await env.EMAIL.send(new EmailMessage(from, to, raw));
    return { emailed: true, via: "email-mime" };
  } catch (error) {
    console.error(
      JSON.stringify({
        message: "mime email send failed",
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  }

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: "https://smartrealty.us",
        Referer: "https://smartrealty.us/auth.html",
      },
      body: JSON.stringify({
        name: opts.name,
        email: opts.email,
        _subject: opts.subject,
        _template: "box",
        _captcha: "false",
        message: opts.text,
      }),
    });
    const payload = await res.text();
    if (res.ok && !payload.includes('"success":"false"')) {
      return { emailed: true, via: "formsubmit" };
    }
    console.error(
      JSON.stringify({
        message: "formsubmit failed",
        status: res.status,
        body: payload.slice(0, 300),
      }),
    );
  } catch (error) {
    console.error(
      JSON.stringify({
        message: "formsubmit threw",
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  }

  return { emailed: false, via: "none" };
}

const ROOM_ANALYSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["sceneKind", "roomType", "confidence", "width", "depth", "height", "floorFinish", "floorPolygon", "walls", "notes"],
  properties: {
    sceneKind: { type: "string", enum: ["interior", "exterior", "unusable"] },
    roomType: { type: "string", enum: ["living", "bedroom", "dining", "kitchen", "office", "other"] },
    confidence: { type: "string", enum: ["low", "moderate", "high"] },
    width: { type: "number", minimum: 2.4, maximum: 15 },
    depth: { type: "number", minimum: 2.4, maximum: 15 },
    height: { type: "number", minimum: 2.1, maximum: 6 },
    floorFinish: { type: "string", enum: ["oak", "dark-wood", "tile", "carpet", "concrete", "other"] },
    floorPolygon: {
      type: "array",
      minItems: 4,
      maxItems: 8,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["x", "z"],
        properties: {
          x: { type: "number", minimum: -7.5, maximum: 7.5 },
          z: { type: "number", minimum: -7.5, maximum: 7.5 },
        },
      },
    },
    walls: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "windows", "door"],
        properties: {
          id: { type: "string", enum: ["north", "west", "east", "south"] },
          windows: { type: "integer", minimum: 0, maximum: 4 },
          door: { type: "boolean" },
        },
      },
    },
    notes: { type: "string", maxLength: 240 },
  },
} as const;

const HOUSE_ANALYSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["rooms"],
  properties: {
    rooms: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "label", "photoIndices", ...ROOM_ANALYSIS_SCHEMA.required],
        properties: {
          id: { type: "string", maxLength: 60 },
          label: { type: "string", maxLength: 80 },
          photoIndices: { type: "array", minItems: 1, maxItems: 8, items: { type: "integer", minimum: 0, maximum: 7 } },
          ...ROOM_ANALYSIS_SCHEMA.properties,
        },
      },
    },
  },
} as const;

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function outputText(payload: unknown): string {
  const root = record(payload);
  if (!root) return "";
  if (typeof root.output_text === "string") return root.output_text;
  if (!Array.isArray(root.output)) return "";
  for (const item of root.output) {
    const message = record(item);
    if (!message || !Array.isArray(message.content)) continue;
    for (const part of message.content) {
      const content = record(part);
      if (content && content.type === "output_text" && typeof content.text === "string") return content.text;
    }
  }
  return "";
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.round(Math.min(max, Math.max(min, number)) * 100) / 100;
}

function safeListingImage(value: unknown): string | null {
  const raw = String(value || "").trim();
  if (!raw || raw.length > 500) return null;
  let url: URL;
  try {
    url = new URL(raw, `${CANONICAL_SITE}/`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  // The existing HUD photo feed uses this Yardi image path. Skip missing-photo placeholders.
  if (url.hostname === "res.cloudinary.com" && /^\/yardi\/image\/upload\/(?:[^/]+\/)*hhs\/[A-Za-z0-9._()-]+\.(?:jpe?g|png|webp)$/i.test(url.pathname)) {
    if (/^NoImage/i.test(url.pathname.split("/").pop() || "")) return null;
    return url.toString();
  }
  if (!["smartrealty.us", "www.smartrealty.us"].includes(url.hostname)) return null;
  if (!url.pathname.startsWith("/images/") || !/\.(jpe?g|png|webp)$/i.test(url.pathname)) return null;
  url.hostname = "smartrealty.us";
  return url.toString();
}

async function imageCacheKey(imageUrls: string[], mode = "room"): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${mode}\n${imageUrls.join("\n")}`));
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `room:v2:${hex}`;
}

function fallbackHouse(imageUrls: string[], reason: string): ReconstructedHouse {
  return {
    mode: "fallback",
    estimated: true,
    rooms: imageUrls.map((imageUrl, index) => ({
      ...fallbackRoom(imageUrl, reason),
      id: `photo-${index + 1}`,
      label: `Photo ${index + 1} · sample 3D room`,
      sourcePhotoUrls: [imageUrl],
      photoIndices: [index],
    })),
  };
}

function fallbackRoom(imageUrl: string, reason: string): ReconstructedRoom {
  return {
    mode: "fallback",
    estimated: true,
    label: reason,
    roomType: "living",
    width: 6.4,
    depth: 5.2,
    height: 2.72,
    photoUrl: "",
    sourcePhotoUrl: imageUrl,
    floorPolygon: [
      { x: -3.2, z: -2.6 }, { x: 3.2, z: -2.6 },
      { x: 3.2, z: 2.6 }, { x: -3.2, z: 2.6 },
    ],
    walls: [
      { id: "north", role: "wall", windows: 0, door: false },
      { id: "west", role: "wall", windows: 2, door: false },
      { id: "east", role: "wall", windows: 1, door: false },
      { id: "south", role: "wall", windows: 0, door: true },
    ],
    floor: { role: "floor", finish: "oak" },
    ceiling: { role: "ceiling" },
    objects: [],
    analysis: { sceneKind: "unusable", confidence: "low", notes: reason },
  };
}

function normalizeAnalysis(value: unknown): RoomAnalysis | null {
  const data = record(value);
  if (!data) return null;
  const sceneKinds = new Set(["interior", "exterior", "unusable"]);
  const roomTypes = new Set(["living", "bedroom", "dining", "kitchen", "office", "other"]);
  const confidences = new Set(["low", "moderate", "high"]);
  const finishes = new Set(["oak", "dark-wood", "tile", "carpet", "concrete", "other"]);
  if (!sceneKinds.has(String(data.sceneKind)) || !roomTypes.has(String(data.roomType))) return null;
  if (!confidences.has(String(data.confidence)) || !finishes.has(String(data.floorFinish))) return null;
  const rawWalls = data.walls;
  if (!Array.isArray(rawWalls) || rawWalls.length !== 4) return null;
  const wallIds = ["north", "west", "east", "south"] as const;
  const width = clampNumber(data.width, 2.4, 15, 6.4);
  const depth = clampNumber(data.depth, 2.4, 15, 5.2);
  const rawPolygon = Array.isArray(data.floorPolygon) ? data.floorPolygon : [];
  const floorPolygon = rawPolygon.slice(0, 8).flatMap((point) => {
    const value = record(point);
    if (!value || typeof value.x !== "number" || typeof value.z !== "number") return [];
    return [{ x: clampNumber(value.x, -width / 2, width / 2, 0), z: clampNumber(value.z, -depth / 2, depth / 2, 0) }];
  });
  if (floorPolygon.length < 4) return null;
  const walls = wallIds.map((id) => {
    const found = rawWalls.map((wall: unknown) => record(wall)).find((wall) => wall?.id === id);
    return {
      id,
      windows: Math.round(clampNumber(found?.windows, 0, 4, 0)),
      door: found?.door === true,
    };
  });
  return {
    sceneKind: String(data.sceneKind) as RoomAnalysis["sceneKind"],
    roomType: String(data.roomType) as RoomAnalysis["roomType"],
    confidence: String(data.confidence) as RoomAnalysis["confidence"],
    width,
    depth,
    height: clampNumber(data.height, 2.1, 6, 2.72),
    floorFinish: String(data.floorFinish) as RoomAnalysis["floorFinish"],
    floorPolygon,
    walls,
    notes: cleanHeader(String(data.notes || ""), 240),
  };
}

async function analyzeRoomPhotos(imageUrls: string[], env: AppEnv): Promise<RoomAnalysis> {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL || "gpt-5.4-mini",
      store: false,
      max_output_tokens: 900,
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `Analyze these ${imageUrls.length} real-estate listing photos as views of one room and reconstruct an EMPTY editable 3D planning shell. Reconcile repeated architectural features across views instead of double-counting them. Ignore movable furniture, rugs, art, lamps, plants, people, and staging; preserve only permanent geometry such as floor, walls, windows, and doors. Determine whether the photos show an interior and appear consistent with the same room. For an interior, conservatively estimate room width, depth, and height in meters, classify the room and floor, and count visible or strongly implied windows and doors across four logical walls. Return floorPolygon as 4-8 ordered x/z vertices centered around 0, tracing the floor boundary without self-intersections; use four rectangle corners when a non-rectangular shape is not clearly supported. Photos cannot prove dimensions or depth, so use moderate or low confidence unless spatial cues are unusually strong. If views conflict, prioritize the first photo and mention the uncertainty in notes. For exterior or unusable images, classify honestly, use safe default dimensions 6.4 by 5.2 by 2.72 meters, and return its four rectangle corners. Do not identify people, infer private information, or claim architectural accuracy.`,
            },
            ...imageUrls.map((imageUrl) => ({ type: "input_image" as const, image_url: imageUrl, detail: "high" as const })),
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "room_reconstruction",
          strict: true,
          schema: ROOM_ANALYSIS_SCHEMA,
        },
      },
    }),
  });
  const payload: unknown = await response.json();
  if (!response.ok) {
    const root = record(payload);
    const apiError = record(root?.error);
    throw new Error(`OpenAI room analysis failed (${response.status}): ${cleanHeader(String(apiError?.message || "request failed"), 160)}`);
  }
  const text = outputText(payload);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("OpenAI room analysis returned invalid JSON");
  }
  const analysis = normalizeAnalysis(parsed);
  if (!analysis) throw new Error("OpenAI room analysis did not match the expected schema");
  return analysis;
}

async function analyzeHousePhotos(imageUrls: string[], env: AppEnv): Promise<Array<RoomAnalysis & { id: string; label: string; photoIndices: number[] }>> {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.OPENAI_MODEL || "gpt-5.4-mini",
      store: false,
      max_output_tokens: 2600,
      input: [{
        role: "user",
        content: [
          {
            type: "input_text",
            text: `These ${imageUrls.length} numbered images are from one real-estate listing. Group images that clearly show the same interior room, and reconstruct one EMPTY editable 3D shell per distinct interior. Ignore movable furniture, rugs, art, lamps, plants, people, and staging; preserve permanent room geometry such as the floor, walls, windows, and doors. Ignore exteriors and unusable images unless no interior exists. photoIndices are zero-based image positions and each used index must belong to only one room. Give rooms short human labels such as Living room, Kitchen, or Primary bedroom. Conservatively estimate dimensions, floor finish, and four logical walls. For each room, return floorPolygon as 4-8 ordered x/z vertices centered around 0, tracing the floor boundary without self-intersections; use four rectangle corners unless the photos clearly support an L-shaped, angled, or other non-rectangular boundary. Photos are not measurements or true depth scans: use low or moderate confidence unless evidence is unusually strong. Never infer private information or claim architectural accuracy.`,
          },
          ...imageUrls.map((imageUrl, index) => ({ type: "input_image" as const, image_url: imageUrl, detail: "high" as const, _index: index })),
        ].map((item) => {
          if (!("_index" in item)) return item;
          const { _index, ...image } = item;
          return [ { type: "input_text" as const, text: `Image ${_index}:` }, image ];
        }).flat(),
      }],
      text: { format: { type: "json_schema", name: "house_reconstruction", strict: true, schema: HOUSE_ANALYSIS_SCHEMA } },
    }),
  });
  const payload: unknown = await response.json();
  if (!response.ok) {
    const apiError = record(record(payload)?.error);
    throw new Error(`OpenAI house analysis failed (${response.status}): ${cleanHeader(String(apiError?.message || "request failed"), 160)}`);
  }
  let parsed: unknown;
  try { parsed = JSON.parse(outputText(payload)); } catch { throw new Error("OpenAI house analysis returned invalid JSON"); }
  const rooms = record(parsed)?.rooms;
  if (!Array.isArray(rooms)) throw new Error("OpenAI house analysis did not return rooms");
  const used = new Set<number>();
  return rooms.flatMap((value, index) => {
    const raw = record(value);
    const analysis = normalizeAnalysis(raw);
    if (!raw || !analysis) return [];
    const photoIndices = Array.isArray(raw.photoIndices)
      ? [...new Set(raw.photoIndices.map(Number).filter((photoIndex) => Number.isInteger(photoIndex) && photoIndex >= 0 && photoIndex < imageUrls.length && !used.has(photoIndex)))].slice(0, 8)
      : [];
    photoIndices.forEach((photoIndex) => used.add(photoIndex));
    if (!photoIndices.length || analysis.sceneKind !== "interior") return [];
    return [{ ...analysis, id: cleanHeader(String(raw.id || `room-${index + 1}`), 60) || `room-${index + 1}`, label: cleanHeader(String(raw.label || analysis.roomType), 80), photoIndices }];
  });
}

function roomFromAnalysis(imageUrls: string[], analysis: RoomAnalysis): ReconstructedRoom {
  const imageUrl = imageUrls[0];
  if (analysis.sceneKind !== "interior") {
    const label = analysis.sceneKind === "exterior"
      ? "Exterior photo detected — showing a sample room. Choose an interior photo for reconstruction."
      : "Photo could not be analyzed — showing a sample room.";
    const room = fallbackRoom(imageUrl, label);
    room.analysis = { sceneKind: analysis.sceneKind, confidence: analysis.confidence, notes: analysis.notes || label };
    return room;
  }
  return {
    mode: "vision",
    estimated: true,
    label: `AI-estimated ${analysis.roomType} from ${imageUrls.length} listing photo${imageUrls.length === 1 ? "" : "s"} — not an architectural measurement.`,
    roomType: analysis.roomType,
    width: analysis.width,
    depth: analysis.depth,
    height: analysis.height,
    photoUrl: imageUrl,
    sourcePhotoUrl: imageUrl,
    sourcePhotoUrls: imageUrls,
    walls: analysis.walls.map((wall) => ({ ...wall, role: "wall" as const })),
    floor: { role: "floor", finish: analysis.floorFinish },
    floorPolygon: analysis.floorPolygon,
    ceiling: { role: "ceiling" },
    objects: [],
    analysis: {
      sceneKind: analysis.sceneKind,
      confidence: analysis.confidence,
      notes: analysis.notes,
    },
  };
}

async function handleReconstruction(request: Request, env: AppEnv, ctx: ExecutionContext): Promise<Response> {
  if (request.method === "GET") return json({ ok: true, service: "room-reconstruction" }, 200, request);
  if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405, request);
  const length = Number(request.headers.get("Content-Length") || "0");
  if (length > MAX_RECONSTRUCTION_BODY_BYTES) return json({ ok: false, error: "Request too large" }, 413, request);

  const rawText = await request.text();
  if (rawText.length > MAX_RECONSTRUCTION_BODY_BYTES) return json({ ok: false, error: "Request too large" }, 413, request);
  let body: ReconstructionBody;
  try {
    body = rawText ? (JSON.parse(rawText) as ReconstructionBody) : {};
  } catch {
    return json({ ok: false, error: "Invalid JSON" }, 400, request);
  }

  const houseMode = body.mode === "house";
  const submittedUrls = Array.isArray(body.imageUrls) ? body.imageUrls : [body.imageUrl];
  const imageUrls = [...new Set(submittedUrls.map(safeListingImage).filter((url): url is string => Boolean(url)))].slice(0, houseMode ? 8 : 4);
  const imageUrl = imageUrls[0];
  if (!imageUrl) return json({ ok: false, error: "Choose a Smart Realty listing photo." }, 400, request);
  if (submittedUrls.some((url) => url && !safeListingImage(url))) {
    return json({ ok: false, error: "Every photo must be a Smart Realty listing image." }, 400, request);
  }
  if (!env.OPENAI_API_KEY) {
    const reason = "Photo analysis unavailable — showing sample rooms.";
    return json(houseMode
      ? { ok: false, error: "Photo analysis is temporarily unavailable.", house: fallbackHouse(imageUrls, reason) }
      : { ok: false, error: "Photo analysis is temporarily unavailable.", room: fallbackRoom(imageUrl, reason) }, 503, request);
  }

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipCount = await bump(env.SIGNUPS, `rl:room:${ip}:${hourBucket()}`, 7200);
  if (ipCount > RECONSTRUCTION_LIMIT) {
    return json({ ok: false, error: "Photo analysis limit reached. Try again later." }, 429, request);
  }

  const cacheKey = await imageCacheKey(imageUrls, houseMode ? "house-v2" : "room-v3");
  const cached = await env.SIGNUPS.get(cacheKey);
  if (cached) {
    try {
      return json(houseMode
        ? { ok: true, cached: true, house: JSON.parse(cached) as ReconstructedHouse }
        : { ok: true, cached: true, room: JSON.parse(cached) as ReconstructedRoom }, 200, request);
    } catch {
      // Ignore a malformed cache entry and refresh it.
    }
  }

  try {
    if (houseMode) {
      const analyses = await analyzeHousePhotos(imageUrls, env);
      const house: ReconstructedHouse = analyses.length ? {
        mode: "vision",
        estimated: true,
        rooms: analyses.map((analysis) => {
          const roomPhotos = analysis.photoIndices.map((index) => imageUrls[index]).filter(Boolean);
          return { ...roomFromAnalysis(roomPhotos, analysis), id: analysis.id, label: analysis.label, photoIndices: analysis.photoIndices };
        }),
      } : fallbackHouse(imageUrls, "No distinct interior rooms were detected — showing sample rooms.");
      ctx.waitUntil(env.SIGNUPS.put(cacheKey, JSON.stringify(house), { expirationTtl: RECONSTRUCTION_CACHE_SECONDS }));
      console.log(JSON.stringify({ message: "house photos analyzed", listingId: cleanHeader(String(body.listingId || ""), 80), photoCount: imageUrls.length, roomCount: house.rooms.length }));
      return json({ ok: true, cached: false, house }, 200, request);
    }
    const analysis = await analyzeRoomPhotos(imageUrls, env);
    const room = roomFromAnalysis(imageUrls, analysis);
    ctx.waitUntil(env.SIGNUPS.put(cacheKey, JSON.stringify(room), { expirationTtl: RECONSTRUCTION_CACHE_SECONDS }));
    console.log(JSON.stringify({ message: "room photos analyzed", listingId: cleanHeader(String(body.listingId || ""), 80), photoCount: imageUrls.length, sceneKind: analysis.sceneKind, confidence: analysis.confidence }));
    return json({ ok: true, cached: false, room }, 200, request);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const creditsExhausted = /no credits remaining|insufficient_quota|billing quota/i.test(errorMessage);
    const publicMessage = creditsExhausted
      ? "AI photo matching needs API credits. Showing a sample room for now."
      : "Photo analysis failed — showing a sample room.";
    console.error(JSON.stringify({
      message: "room photo analysis failed",
      reason: creditsExhausted ? "openai_credits_exhausted" : "upstream_failure",
      error: errorMessage,
    }));
    return json(houseMode ? {
      ok: false,
      code: creditsExhausted ? "openai_credits_exhausted" : "photo_analysis_failed",
      error: publicMessage,
      house: fallbackHouse(imageUrls, publicMessage),
    } : {
      ok: false,
      code: creditsExhausted ? "openai_credits_exhausted" : "photo_analysis_failed",
      error: publicMessage,
      room: fallbackRoom(imageUrl, publicMessage),
    }, creditsExhausted ? 503 : 502, request);
  }
}

export default {
  async fetch(request: Request, env: AppEnv, ctx: ExecutionContext): Promise<Response> {
    try {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: corsHeaders(request) });
      }

      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, "") || "/";
      const isReconstruction = path === "/api/shop/reconstruct" || path === "/shop/reconstruct";
      if (isReconstruction) return handleReconstruction(request, env, ctx);
      const isSignup = path === "/api/signup" || path === "/signup" || path === "/";

      if (!isSignup) {
        return json({ ok: false, error: "Not found" }, 404, request);
      }

      if (request.method === "GET") {
        return json({ ok: true, service: "signup" }, 200, request);
      }

      if (request.method !== "POST") {
        return json({ ok: false, error: "Method not allowed" }, 405, request);
      }

      const length = Number(request.headers.get("Content-Length") || "0");
      if (length > MAX_BODY_BYTES) {
        return json({ ok: false, error: "Request too large" }, 413, request);
      }

      const rawText = await request.text();
      if (rawText.length > MAX_BODY_BYTES) {
        return json({ ok: false, error: "Request too large" }, 413, request);
      }

      let body: SignupBody;
      try {
        body = rawText ? (JSON.parse(rawText) as SignupBody) : {};
      } catch {
        return json({ ok: false, error: "Invalid JSON" }, 400, request);
      }

      const honeypot = cleanHeader(String(body.website || body.company || ""), 80);
      if (honeypot) {
        return json({ ok: true, emailed: true }, 200, request);
      }

      const name = cleanHeader(String(body.name || ""), 80);
      const email = cleanHeader(String(body.email || "").toLowerCase(), 120);
      const note = cleanHeader(String(body.note || ""), 500);
      const phone = cleanPhone(String(body.phone || ""));
      const city = cleanHeader(String(body.city || ""), 80);
      const state = cleanState(String(body.state || ""));
      const intent = cleanIntent(String(body.intent || ""));
      if (name.length < 2) {
        return json({ ok: false, error: "Enter your name." }, 400, request);
      }
      if (!EMAIL_RE.test(email)) {
        return json({ ok: false, error: "Enter a valid email." }, 400, request);
      }

      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const ipCount = await bump(env.SIGNUPS, `rl:ip:${ip}:${hourBucket()}`, 7200);
      if (ipCount > IP_LIMIT) {
        return json({ ok: false, error: "Too many requests. Try again later." }, 429, request);
      }
      const emailCount = await bump(env.SIGNUPS, `rl:em:${email}:${dayBucket()}`, 172800);
      if (emailCount > EMAIL_LIMIT) {
        return json({ ok: false, error: "That email already sent a request today." }, 429, request);
      }

      const id = crypto.randomUUID();
      const receivedAt = new Date().toISOString();
      const record = {
        id,
        name,
        email,
        phone,
        city,
        state,
        intent,
        note,
        receivedAt,
        ip,
      };
      ctx.waitUntil(
        env.SIGNUPS.put(`req:${receivedAt}:${id}`, JSON.stringify(record), {
          expirationTtl: 60 * 60 * 24 * 90,
        }),
      );

      const quoteService = quoteServiceFor(intent, note, body.service);
      const intentLabel = intent ? INTENTS[intent] : "(none)";
      const subject = quoteService
        ? `${quoteService} quote: ${name}`
        : `Account request: ${name}${intent ? ` (${intentLabel})` : ""}`;
      const heading = quoteService ? "New quote request" : "New account request";
      const typeLabel = quoteService ? "Service" : "Intent";
      const typeValue = quoteService || intentLabel;
      const replyLine = quoteService
        ? "Reply to this email to reach the person requesting the quote."
        : "Reply to this email to reach the applicant.";
      const statusLine = quoteService
        ? "No payment was taken. Confirm the scope, price, and delivery date before booking."
        : "No password was collected. This is a request, not a live member login.";
      const text = [
        `${heading} from smartrealty.us`,
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone || "(none)"}`,
        `City: ${city || "(none)"}`,
        `State: ${state || "(none)"}`,
        `${typeLabel}: ${typeValue}`,
        note ? `Note: ${note}` : "Note: (none)",
        `When: ${receivedAt}`,
        `Request ID: ${id}`,
        "",
        replyLine,
        statusLine,
        "The same details are attached as a text file.",
      ].join("\n");
      const html = `
        <p>${heading} from <a href="https://smartrealty.us">smartrealty.us</a></p>
        <ul>
          <li><strong>Name:</strong> ${escapeHtml(name)}</li>
          <li><strong>Email:</strong> ${escapeHtml(email)}</li>
          <li><strong>Phone:</strong> ${phone ? escapeHtml(phone) : "(none)"}</li>
          <li><strong>City:</strong> ${city ? escapeHtml(city) : "(none)"}</li>
          <li><strong>State:</strong> ${state ? escapeHtml(state) : "(none)"}</li>
          <li><strong>${typeLabel}:</strong> ${escapeHtml(typeValue)}</li>
          <li><strong>Note:</strong> ${note ? escapeHtml(note) : "(none)"}</li>
          <li><strong>When:</strong> ${escapeHtml(receivedAt)}</li>
          <li><strong>Request ID:</strong> ${escapeHtml(id)}</li>
        </ul>
        <p>${replyLine}</p>
        <p>${statusLine}</p>
      `.trim();

      const delivered = await deliverEmail(env, {
        id, name, email, subject, text, html,
        attachmentPrefix: quoteService ? "quote-request" : "account-request",
      });
      console.log(
        JSON.stringify({
          message: "signup request",
          id,
          emailed: delivered.emailed,
          via: delivered.via,
        }),
      );

      return json(
        {
          ok: true,
          emailed: delivered.emailed,
          id,
          message: delivered.emailed
            ? (quoteService
              ? "Quote request sent. We will follow up about your quote."
              : "Request sent. We will email you when your account is ready.")
            : "Request saved. We will follow up at this email.",
        },
        200,
        request,
      );
    } catch (error) {
      console.error(
        JSON.stringify({
          message: "unhandled worker error",
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      return json({ ok: false, error: "Could not complete this request right now. Try again." }, 500, request);
    }
  },
} satisfies ExportedHandler<AppEnv>;
