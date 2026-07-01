import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// ---------------------------------------------------------------------------
// Auto-refresh interceptor
// On 401, attempt a single token refresh then retry the original request.
// Ensures all in-flight 401s share a single refresh call (no stampede).
// ---------------------------------------------------------------------------
let refreshInFlight: Promise<void> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    const isAuthEndpoint =
      original?.url?.includes("/auth/refresh") ||
      original?.url?.includes("/auth/login");

    if (error.response?.status === 401 && !original?._retry && !isAuthEndpoint) {
      original._retry = true;

      if (!refreshInFlight) {
        refreshInFlight = api
          .post("/auth/refresh")
          .then(() => {
            refreshInFlight = null;
          })
          .catch((err) => {
            refreshInFlight = null;
            throw err;
          });
      }

      try {
        await refreshInFlight;
        return api(original);
      } catch {
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------
export type PostStatus = "PUBLISHED" | "DRAFT" | "FAILED" | "SCHEDULED";
export type GenerateMode = "quick" | "detailed";

/** Which AI backend generates content/images. 'free' = Groq, 'claude' = Anthropic. */
export type AiProvider = "claude" | "free";

const AI_PROVIDER_KEY = "ai_provider";

/** Reads the user's chosen AI provider (persisted across sessions). Defaults to free. */
export function getAiProvider(): AiProvider {
  if (typeof window === "undefined") return "free";
  return window.localStorage.getItem(AI_PROVIDER_KEY) === "claude" ? "claude" : "free";
}

/** Persists the user's chosen AI provider. */
export function setAiProvider(p: AiProvider): void {
  if (typeof window !== "undefined") window.localStorage.setItem(AI_PROVIDER_KEY, p);
}
export type ColorTheme =
  | "dark_tech"
  | "dark_gold"
  | "light_blue"
  | "pastel_purple"
  | "editorial"
  | "warm_cream"
  | "neon_aurora"
  | "emerald_lux"
  | "sunset_coral"
  | "mono_slate"
  | "grid_light"
  | "gradient_mesh"
  | "gradient_geo"
  | "gradient_aurora"
  | "sketch_notes"
  | "cartoon_doodle"
  | "dev_poster";

// Selectable gradient color presets for the gradient_mesh / gradient_geo themes.
// Mirrors linkb/src/constants/gradients.js.
export type GradientPreset =
  | "indigo"
  | "sunset"
  | "ocean"
  | "emerald"
  | "rose"
  | "amber"
  | "slate";

export const GRADIENT_PRESETS: {
  key: GradientPreset;
  name: string;
  stops: [string, string, string];
  onDark: string;
  onLight: string;
}[] = [
  { key: "indigo",  name: "Indigo",  stops: ["#6366f1", "#a855f7", "#ec4899"], onDark: "#c4b5fd", onLight: "#6d28d9" },
  { key: "sunset",  name: "Sunset",  stops: ["#f97316", "#ec4899", "#8b5cf6"], onDark: "#fdba74", onLight: "#c2410c" },
  { key: "ocean",   name: "Ocean",   stops: ["#06b6d4", "#3b82f6", "#6366f1"], onDark: "#7dd3fc", onLight: "#0369a1" },
  { key: "emerald", name: "Emerald", stops: ["#10b981", "#14b8a6", "#06b6d4"], onDark: "#6ee7b7", onLight: "#047857" },
  { key: "rose",    name: "Rose",    stops: ["#f43f5e", "#ec4899", "#d946ef"], onDark: "#fda4af", onLight: "#be123c" },
  { key: "amber",   name: "Amber",   stops: ["#f59e0b", "#f97316", "#eab308"], onDark: "#fcd34d", onLight: "#b45309" },
  { key: "slate",   name: "Slate",   stops: ["#94a3b8", "#64748b", "#475569"], onDark: "#cbd5e1", onLight: "#334155" },
];

const gradientPreset = (preset?: GradientPreset | string | null) =>
  GRADIENT_PRESETS.find((p) => p.key === preset) ?? GRADIENT_PRESETS[0];

/** Blob placement options for the gradient_aurora (Mesh Gradient) theme. */
export type MeshLayout = "corners" | "bloom" | "band" | "mesh";

export const MESH_LAYOUTS: { key: MeshLayout; name: string; desc: string }[] = [
  { key: "corners", name: "Corners", desc: "Soft blobs at the corners, white center" },
  { key: "bloom",   name: "Bloom",   desc: "Single bloom from the bottom-left corner" },
  { key: "band",    name: "Top Band", desc: "Color band along the top edge" },
  { key: "mesh",    name: "Full Mesh", desc: "Pastel mesh blended across the whole page" },
];

/**
 * Font pairing presets for the image/carousel renderers. Mirrors
 * linkb/src/constants/fonts.js. Each preset applies a heading family (titles,
 * labels, numbers) + a body family (descriptions, bullets); code stays mono.
 * headingCss/bodyCss are browser font stacks for the picker preview only.
 */
export type FontStyle = "classic" | "friendly" | "editorial" | "bold" | "tech";

export const FONT_STYLE_OPTIONS: {
  key: FontStyle;
  name: string;
  heading: string;
  body: string;
  headingCss: string;
  bodyCss: string;
  note: string;
}[] = [
  { key: "classic",   name: "Classic",   heading: "Inter",           body: "Inter",   headingCss: "'Inter', sans-serif",          bodyCss: "'Inter', sans-serif", note: "Clean modern sans — safe default" },
  { key: "friendly",  name: "Friendly",  heading: "Poppins",         body: "Poppins", headingCss: "'Poppins', sans-serif",        bodyCss: "'Poppins', sans-serif", note: "Rounded, approachable geometric" },
  { key: "editorial", name: "Editorial", heading: "Playfair Display",body: "Lora",    headingCss: "'Playfair Display', serif",    bodyCss: "'Lora', serif", note: "Elegant serif — magazine feel" },
  { key: "bold",      name: "Bold",      heading: "Montserrat",      body: "Inter",   headingCss: "'Montserrat', sans-serif",     bodyCss: "'Inter', sans-serif", note: "Strong display headlines" },
  { key: "tech",      name: "Tech",      heading: "Space Grotesk",   body: "Inter",   headingCss: "'Space Grotesk', sans-serif",  bodyCss: "'Inter', sans-serif", note: "Modern techy headings" },
];

export const DEFAULT_FONT_STYLE: FontStyle = "classic";

/** CSS preview for a mesh layout swatch (approximates the renderer placement). */
export function meshLayoutCss(layout: MeshLayout | string, preset?: GradientPreset | string | null): string {
  const g = gradientPreset(preset);
  // Monochrome mesh: every blob uses the chosen primary color (matches the
  // backend renderer, which points all blobs at G.stops[0]).
  const a = g.stops[0];
  const base = "#fbfaf6"; // matches AURORA.base in the backend renderer
  const blob = (col: string, at: string) => `radial-gradient(circle at ${at}, ${col} 0%, transparent 55%)`;
  // bloom preview = the cover look (bottom-right bloom); content slides use a top band.
  if (layout === "bloom") return `${blob(a, "82% 104%")}, ${blob(a, "104% 78%")}, ${blob(a, "58% 106%")}, ${base}`;
  if (layout === "band") return `${blob(a, "5% 0%")}, ${blob(a, "50% 0%")}, ${blob(a, "95% 0%")}, ${base}`;
  if (layout === "mesh")
    return `${blob(a, "0% 0%")}, ${blob(a, "100% 0%")}, ${blob(a, "100% 50%")}, ${blob(a, "90% 100%")}, ${blob(a, "0% 100%")}, ${base}`;
  // corners
  return `${blob(a, "4% 2%")}, ${blob(a, "100% 4%")}, ${blob(a, "98% 52%")}, ${blob(a, "90% 100%")}, ${blob(a, "4% 100%")}, ${base}`;
}

/** Is this theme one of the user-colorable gradient themes? */
export function isGradientTheme(t?: ColorTheme | string | null): boolean {
  return t === "gradient_mesh" || t === "gradient_geo" || t === "gradient_aurora";
}

/** Does this theme expose the mesh-layout placement options? */
export function isMeshLayoutTheme(t?: ColorTheme | string | null): boolean {
  return t === "gradient_aurora";
}

/** CSS gradient string for a preset (used in swatches). */
export function gradientCss(preset?: GradientPreset | string | null, angle = "135deg"): string {
  const g = gradientPreset(preset);
  return `linear-gradient(${angle}, ${g.stops[0]}, ${g.stops[1]}, ${g.stops[2]})`;
}

/** The legible accent color for a preset on a dark (mesh) or light (geo) base. */
export function gradientAccentColor(preset: GradientPreset | string | null | undefined, dark: boolean): string {
  const g = gradientPreset(preset);
  return dark ? g.onDark : g.onLight;
}

/** CSS background for a gradient-theme preview card (gradient_mesh = dark glow / "Glow Gradient", geo = soft light wash, gradient_aurora = true pastel mesh / "Mesh Gradient"). */
export function gradientThemeBg(theme: ColorTheme | string, preset?: GradientPreset | string | null): string {
  const g = gradientPreset(preset);
  if (theme === "gradient_mesh") {
    return (
      `radial-gradient(42% 40% at 90% 10%, ${g.stops[1]}d9, transparent 70%),` +
      `radial-gradient(40% 38% at 10% 6%, ${g.stops[0]}c2, transparent 70%),` +
      `radial-gradient(44% 42% at 88% 96%, ${g.stops[2]}b3, transparent 70%),` +
      `radial-gradient(38% 38% at 6% 94%, ${g.stops[1]}99, transparent 70%),` +
      `#08080f`
    );
  }
  if (theme === "gradient_aurora") {
    // TRUE mesh gradient: full-canvas multi-point pastel blend (corners + edges +
    // center), kept light enough for dark text — matches the slide/infographic
    // renderers' mesh.
    // Monochrome mesh: all blobs use the chosen primary color (matches the
    // slide renderer, which points every blob at G.stops[0]).
    const a = g.stops[0];
    return (
      `radial-gradient(62% 58% at 4% 2%, ${a}80, transparent 70%),` +
      `radial-gradient(62% 58% at 100% 4%, ${a}80, transparent 70%),` +
      `radial-gradient(58% 56% at 98% 52%, ${a}73, transparent 70%),` +
      `radial-gradient(62% 58% at 90% 100%, ${a}73, transparent 72%),` +
      `radial-gradient(62% 58% at 4% 100%, ${a}73, transparent 72%),` +
      `radial-gradient(58% 56% at 50% 46%, ${a}5e, transparent 70%),` +
      `#ffffff`
    );
  }
  return `radial-gradient(80% 60% at 90% 6%, ${g.stops[0]}29, ${g.stops[1]}1f 45%, transparent 75%), #ffffff`;
}

export const COLOR_THEME_OPTIONS: { key: ColorTheme; name: string; bg: string; accent: string; note?: string }[] = [
  { key: "dark_tech",      name: "Dark Tech",      bg: "#262624", accent: "#38bdf8" },
  { key: "dark_gold",      name: "Dark Gold",      bg: "#0a0a0a", accent: "#f5a623" },
  { key: "light_blue",     name: "Light Blue",     bg: "#f0f8ff", accent: "#1565c0" },
  { key: "pastel_purple",  name: "Pastel Purple",  bg: "#f5f0ff", accent: "#7c3aed" },
  { key: "editorial",      name: "Editorial",      bg: "#fafaf5", accent: "#dc2626" },
  { key: "warm_cream",     name: "Warm Cream",     bg: "#fef9e7", accent: "#d97706" },
  { key: "neon_aurora",    name: "Neon Aurora",    bg: "#ffffff", accent: "#c026d3", note: "Vibrant neon · white" },
  { key: "emerald_lux",    name: "Emerald Lux",    bg: "#ffffff", accent: "#059669", note: "Emerald + gold · white" },
  { key: "sunset_coral",   name: "Sunset Coral",   bg: "#fff5f0", accent: "#f97316", note: "Warm coral gradient · light" },
  { key: "mono_slate",     name: "Mono Slate",     bg: "#fafafa", accent: "#6366f1", note: "Swiss minimal · grayscale" },
  { key: "grid_light",     name: "Faded Grid",     bg: "#ffffff", accent: "#1a1a1a", note: "B&W tech grid · light" },
  { key: "gradient_mesh",  name: "Glow Gradient",  bg: "#0b0b14", accent: "#a855f7", note: "Dark glowing gradient · pick color" },
  { key: "gradient_geo",   name: "Geo Shapes",     bg: "#ffffff", accent: "#a855f7", note: "Light gradient + shapes · pick color" },
  { key: "gradient_aurora",name: "Mesh Gradient",  bg: "#ffffff", accent: "#a855f7", note: "Smooth multi-color mesh · pick color" },
  { key: "sketch_notes",   name: "Sketch Notes",   bg: "#fdfcf7", accent: "#2563eb", note: "Hand-drawn doodle · crisp text" },
  { key: "cartoon_doodle", name: "Cartoon Doodle", bg: "#ffffff", accent: "#16a34a", note: "Illustrated cartoon · AI-drawn, may garble text" },
  { key: "dev_poster",     name: "Dev Poster",     bg: "#ffffff", accent: "#4f46e5", note: "Dev cheat-sheet · navy header, color sections" },
];

/** Accept + size hint for the "upload your own image" flow (mirrors backend limits). */
export const IMAGE_UPLOAD_ACCEPT = "image/jpeg,image/png,image/gif,image/webp";
export const IMAGE_UPLOAD_HINT = "JPG, PNG, GIF or WEBP · up to 12MB";

export interface UserInfo {
  userId: string;
  email: string;
  name: string;
  linkedinUserId: string | null;
  hasLinkedIn: boolean;
}

export type PostSource = "manual" | "autopilot" | "cron";
export type PostFormat = "text" | "carousel";

export type SlideStyle = "text" | "image";

export interface Slide {
  title: string;
  body: string;
  imageFileId?: string | null;
  imageUrl?: string | null;
}

export interface PostMetrics {
  likes: number;
  comments: number;
  shares: number;
  available: boolean;
  /** 'ok' | 'no_scope' | 'unsupported' | 'error' — why metrics are/aren't present. */
  reason: string | null;
  lastSyncedAt: string | null;
}

export interface RawPost {
  _id: string;
  topic: string;
  mode?: string;
  source?: string;
  postFormat?: string;
  slideStyle?: string;
  slides?: { title?: string; body?: string; imageFileId?: string | null; imageUrl?: string | null }[];
  postType?: string;
  brief?: string;
  content?: string;
  hashtags?: string[];
  status: PostStatus;
  scheduledAt?: string;
  publishedAt?: string | null;
  linkedinPostId?: string;
  errorMessage?: string;
  imageGoogleDriveId?: string | null;
  imageGoogleDriveUrl?: string | null;
  imagePrompt?: string | null;
  includeImage?: boolean;
  colorTheme?: ColorTheme;
  gradientPreset?: GradientPreset;
  meshLayout?: MeshLayout;
  fontStyle?: FontStyle;
  brandHandle?: string | null;
  metrics?: PostMetrics;
  aiCostUsd?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  id: string;
  topic: string;
  mode?: string;
  source: PostSource;
  postFormat: PostFormat;
  slideStyle: SlideStyle;
  slides: Slide[];
  postType?: string;
  brief?: string;
  content: string;
  hashtags: string[];
  status: PostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  linkedinPostId: string | null;
  errorMessage?: string;
  imageGoogleDriveId: string | null;
  imageGoogleDriveUrl: string | null;
  imagePrompt: string | null;
  includeImage: boolean;
  colorTheme: ColorTheme;
  gradientPreset: GradientPreset;
  meshLayout: MeshLayout;
  fontStyle: FontStyle;
  brandHandle: string | null;
  metrics: PostMetrics | null;
  aiCostUsd: number;
  createdAt: string;
  updatedAt: string;
}

export interface TrendingTopic {
  title: string;
  angle: string;
}

export type TrendingSource = "live" | "cache" | "fallback";

export interface TrendingResult {
  topics: TrendingTopic[];
  /** live = fetched now · cache = real topics from <24h · fallback = evergreen (fetch failed) */
  source: TrendingSource;
  fetchedAt: string | null;
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * Extracts a human-readable message from any thrown API/axios error.
 * Single source of truth — used by every page's catch block.
 */
export function getApiErrorMessage(e: unknown, fallback = "Request failed."): string {
  if (typeof e === "object" && e !== null && "response" in e) {
    const resp = (e as { response?: { data?: { message?: string; error?: string } } }).response;
    return resp?.data?.error || resp?.data?.message || fallback;
  }
  return e instanceof Error ? e.message : fallback;
}

export function normalisePost(raw: RawPost): Post {
  return {
    id: raw._id,
    topic: raw.topic,
    mode: raw.mode,
    source: (raw.source as PostSource) ?? "manual",
    postFormat: raw.postFormat === "carousel" ? "carousel" : "text",
    slideStyle: raw.slideStyle === "image" ? "image" : "text",
    slides: (raw.slides ?? []).map((s) => ({
      title: s.title ?? "",
      body: s.body ?? "",
      imageFileId: s.imageFileId ?? null,
      imageUrl: s.imageUrl ?? null,
    })),
    postType: raw.postType,
    brief: raw.brief,
    content: raw.content ?? "",
    hashtags: raw.hashtags ?? [],
    status: raw.status,
    scheduledAt: raw.scheduledAt ?? null,
    publishedAt: raw.publishedAt ?? null,
    linkedinPostId: raw.linkedinPostId ?? null,
    errorMessage: raw.errorMessage,
    imageGoogleDriveId: raw.imageGoogleDriveId ?? null,
    imageGoogleDriveUrl: raw.imageGoogleDriveUrl ?? null,
    imagePrompt: raw.imagePrompt ?? null,
    includeImage: raw.includeImage ?? false,
    colorTheme: raw.colorTheme ?? "dark_tech",
    gradientPreset: raw.gradientPreset ?? "indigo",
    meshLayout: raw.meshLayout ?? "corners",
    fontStyle: raw.fontStyle ?? "classic",
    brandHandle: raw.brandHandle ?? null,
    metrics: raw.metrics
      ? {
          likes: raw.metrics.likes ?? 0,
          comments: raw.metrics.comments ?? 0,
          shares: raw.metrics.shares ?? 0,
          available: raw.metrics.available ?? false,
          reason: raw.metrics.reason ?? null,
          lastSyncedAt: raw.metrics.lastSyncedAt ?? null,
        }
      : null,
    aiCostUsd: raw.aiCostUsd ?? 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

/** Public LinkedIn permalink for a published post URN (opens native stats on LinkedIn). */
export function linkedinPostUrl(urn: string): string {
  return `https://www.linkedin.com/feed/update/${encodeURIComponent(urn)}`;
}

// ---------------------------------------------------------------------------
// Auth API
// ---------------------------------------------------------------------------

/** Returns the URL for initiating LinkedIn account linking. */
export function getLinkedInConnectUrl(): string {
  return `${API_URL}/auth/linkedin/connect`;
}

export async function fetchMe(): Promise<UserInfo> {
  const res = await api.get<ApiEnvelope<UserInfo>>("/auth/me");
  return res.data.data;
}

export async function login(email: string, password: string): Promise<UserInfo> {
  const res = await api.post<ApiEnvelope<UserInfo>>("/auth/login", { email, password });
  return res.data.data;
}

export async function register(
  email: string,
  name: string,
  password: string,
  registerSecret: string
): Promise<void> {
  await api.post(
    "/auth/register",
    { email, name, password },
    { headers: { "x-register-secret": registerSecret } }
  );
}

export async function refreshAuth(): Promise<UserInfo> {
  const res = await api.post<ApiEnvelope<UserInfo>>("/auth/refresh");
  return res.data.data;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

// ---------------------------------------------------------------------------
// Trending
// ---------------------------------------------------------------------------
export async function fetchTrending(force = false): Promise<TrendingResult> {
  const res = await api.get<
    ApiEnvelope<TrendingTopic[]> & { source?: TrendingSource; fetchedAt?: string }
  >(`/agent/trending${force ? "?refresh=true" : ""}`);
  return {
    topics: res.data.data ?? [],
    source: res.data.source ?? "live",
    fetchedAt: res.data.fetchedAt ?? null,
  };
}

// ---------------------------------------------------------------------------
// Generate / publish / schedule
// ---------------------------------------------------------------------------
export interface GenerateBody {
  mode: GenerateMode;
  topic: string;
  postType?: string;
  brief?: string;
  generateImage?: boolean;
  colorTheme?: ColorTheme;
  gradientPreset?: GradientPreset;
  meshLayout?: MeshLayout;
  fontStyle?: FontStyle;
  brandHandle?: string;
  provider?: AiProvider;
}

// ---------------------------------------------------------------------------
// F6 — background jobs: enqueue → poll. Heavy generation no longer holds the
// request open; we get a jobId and poll until it finishes.
// ---------------------------------------------------------------------------
export type JobState = "queued" | "active" | "completed" | "failed";

export interface JobStatus<T> {
  jobId: string;
  status: JobState;
  progress: number;
  progressLabel: string | null;
  result: T | null;
  error: string | null;
}

export interface JobProgress {
  progress: number;
  label: string | null;
  status: JobState;
}

/** Polls a job until it completes or fails. Returns the job's result. */
async function awaitJob<T>(
  jobId: string,
  onProgress?: (p: JobProgress) => void,
  { intervalMs = 1200, timeoutMs = 6 * 60 * 1000 } = {}
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const res = await api.get<ApiEnvelope<JobStatus<T>>>(`/agent/jobs/${jobId}`);
    const job = res.data.data;
    onProgress?.({ progress: job.progress, label: job.progressLabel, status: job.status });
    if (job.status === "completed") return job.result as T;
    if (job.status === "failed") throw new Error(job.error || "Generation failed.");
    if (Date.now() > deadline) throw new Error("Generation timed out. Please try again.");
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}

/** Enqueues a generation job and returns its id. */
async function enqueueJob(url: string, body: unknown): Promise<string> {
  const res = await api.post<ApiEnvelope<{ jobId: string }>>(url, body);
  return res.data.data.jobId;
}

export async function generateDraft(body: GenerateBody, onProgress?: (p: JobProgress) => void): Promise<Post> {
  const jobId = await enqueueJob("/agent/generate", body);
  const raw = await awaitJob<RawPost>(jobId, onProgress);
  return normalisePost(raw);
}

/** Creates a DRAFT post from hand-written content (Prompt Studio) — no AI pipeline. */
export async function createManualPost(body: {
  content: string;
  topic?: string;
  hashtags?: string[];
  colorTheme?: ColorTheme;
  gradientPreset?: GradientPreset;
  fontStyle?: FontStyle;
  brandHandle?: string;
}): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>("/agent/manual", body);
  return normalisePost(res.data.data);
}

export async function publishPost(
  postId: string,
  content?: string,
  includeImage?: boolean
): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>(`/agent/${postId}/publish`, {
    content,
    includeImage,
  });
  return normalisePost(res.data.data);
}

/** Backend image proxy URL for a Drive file (avoids Google's hotlink 429s). */
export function imageProxyUrl(fileId: string): string {
  return `${API_URL}/agent/image/${fileId}`;
}

export interface RegenerateImageResult {
  imageGoogleDriveId: string;
  imageGoogleDriveUrl: string;
  imagePrompt: string;
  colorTheme?: ColorTheme;
  gradientPreset?: GradientPreset;
  brandHandle?: string | null;
}

export async function regenerateImage(
  postId: string,
  colorTheme?: ColorTheme,
  brandHandle?: string | null,
  provider?: AiProvider,
  gradientPreset?: GradientPreset,
  fontStyle?: FontStyle
): Promise<RegenerateImageResult> {
  const res = await api.post<ApiEnvelope<RegenerateImageResult>>(
    `/agent/${postId}/regenerate-image`,
    {
      ...(colorTheme ? { colorTheme } : {}),
      ...(gradientPreset ? { gradientPreset } : {}),
      ...(fontStyle ? { fontStyle } : {}),
      ...(brandHandle !== undefined ? { brandHandle } : {}),
      ...(provider ? { provider } : {}),
    }
  );
  return res.data.data;
}

export interface ImageVariant {
  imageGoogleDriveId: string;
  imageGoogleDriveUrl: string;
  imagePrompt: string;
  colorTheme?: ColorTheme;
  gradientPreset?: GradientPreset;
}

export interface VariantTheme {
  colorTheme: ColorTheme;
  gradientPreset?: GradientPreset;
}

/**
 * F7: generate candidate cover images without committing any to the post.
 * Pass `themes` (one image per theme — genuinely distinct looks) OR `count`
 * (N images of a single theme). `themes` wins when both are given.
 */
export async function generateImageVariants(
  postId: string,
  opts: {
    themes?: VariantTheme[];
    count?: number;
    colorTheme?: ColorTheme;
    gradientPreset?: GradientPreset;
    fontStyle?: FontStyle;
    brandHandle?: string | null;
    provider?: AiProvider;
  },
  onProgress?: (p: JobProgress) => void
): Promise<ImageVariant[]> {
  const jobId = await enqueueJob(`/agent/${postId}/image-variants`, {
    ...(opts.themes ? { themes: opts.themes } : {}),
    ...(opts.count ? { count: opts.count } : {}),
    ...(opts.colorTheme ? { colorTheme: opts.colorTheme } : {}),
    ...(opts.gradientPreset ? { gradientPreset: opts.gradientPreset } : {}),
    ...(opts.fontStyle ? { fontStyle: opts.fontStyle } : {}),
    ...(opts.brandHandle !== undefined ? { brandHandle: opts.brandHandle } : {}),
    ...(opts.provider ? { provider: opts.provider } : {}),
  });
  const result = await awaitJob<{ variants: ImageVariant[] }>(jobId, onProgress);
  return result.variants;
}

/** F7: commit one previously-generated image variant as the post's cover. */
export async function setPostImage(
  postId: string,
  fileId: string,
  viewUrl?: string,
  colorTheme?: ColorTheme,
  gradientPreset?: GradientPreset
): Promise<void> {
  await api.post(`/agent/${postId}/set-image`, {
    fileId,
    ...(viewUrl ? { viewUrl } : {}),
    ...(colorTheme ? { colorTheme } : {}),
    ...(gradientPreset ? { gradientPreset } : {}),
  });
}

/**
 * Uploads the user's own image for a post (multipart). The backend normalizes
 * it for the LinkedIn Images API (format + pixel cap), stores it on Drive, and
 * swaps it onto the post. Returns the new image fields.
 */
export async function uploadPostImage(postId: string, file: File): Promise<RegenerateImageResult> {
  const form = new FormData();
  form.append("image", file);
  // Let the browser/axios set the multipart boundary header automatically.
  const res = await api.post<ApiEnvelope<RegenerateImageResult>>(
    `/agent/${postId}/upload-image`,
    form
  );
  return res.data.data;
}

export async function schedulePost(
  postId: string,
  scheduledAt: string,
  content?: string
): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>(`/agent/${postId}/schedule`, {
    scheduledAt,
    content,
  });
  return normalisePost(res.data.data);
}

export async function reschedulePost(postId: string, scheduledAt: string): Promise<Post> {
  const res = await api.patch<ApiEnvelope<RawPost>>(`/agent/${postId}/reschedule`, {
    scheduledAt,
  });
  return normalisePost(res.data.data);
}

export async function updatePost(
  postId: string,
  updates: { content?: string; topic?: string; includeImage?: boolean }
): Promise<Post> {
  const res = await api.patch<ApiEnvelope<RawPost>>(`/agent/${postId}`, updates);
  return normalisePost(res.data.data);
}

export async function cancelSchedule(postId: string): Promise<Post> {
  const res = await api.delete<ApiEnvelope<RawPost>>(`/agent/${postId}/cancel`);
  return normalisePost(res.data.data);
}

export async function deletePost(postId: string): Promise<void> {
  await api.delete(`/agent/${postId}`);
}

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------
export async function fetchHistory(status?: PostStatus): Promise<Post[]> {
  const res = await api.get<ApiEnvelope<RawPost[]>>(
    `/agent/history${status ? `?status=${status}` : ""}`
  );
  return res.data.data.map(normalisePost);
}

export async function fetchQueue(): Promise<Post[]> {
  const res = await api.get<ApiEnvelope<RawPost[]>>("/agent/queue");
  return res.data.data.map(normalisePost);
}

// ---------------------------------------------------------------------------
// AI writing assist (hooks + inline transforms)
// ---------------------------------------------------------------------------
export type TransformAction =
  | "shorten"
  | "expand"
  | "punch_up"
  | "add_cta"
  | "fix_grammar"
  | "professional"
  | "casual"
  | "format";

/** Generates scroll-stopping opening lines for a topic. */
export async function generateHooks(
  topic: string,
  postType?: string,
  provider?: AiProvider
): Promise<string[]> {
  const res = await api.post<ApiEnvelope<string[]>>("/agent/ai/hooks", {
    topic,
    ...(postType ? { postType } : {}),
    ...(provider ? { provider } : {}),
  });
  return res.data.data;
}

/** Rewrites a snippet per a named action. Returns the rewritten text. */
export async function transformText(
  text: string,
  action: TransformAction,
  provider?: AiProvider
): Promise<string> {
  const res = await api.post<ApiEnvelope<{ text: string }>>("/agent/ai/transform", {
    text,
    action,
    ...(provider ? { provider } : {}),
  });
  return res.data.data.text;
}

// ---------------------------------------------------------------------------
// Carousel (multi-slide document posts)
// ---------------------------------------------------------------------------
export type CaptionLength = "short" | "detailed" | "standard";

export interface CarouselGenerateBody {
  topic: string;
  brief?: string;
  slideCount?: number;
  slideStyle?: SlideStyle;
  captionLength?: CaptionLength;
  colorTheme?: ColorTheme;
  gradientPreset?: GradientPreset;
  meshLayout?: MeshLayout;
  fontStyle?: FontStyle;
  brandHandle?: string;
  brandHandleType?: "account" | "topic";
  provider?: AiProvider;
}

export async function generateCarousel(body: CarouselGenerateBody, onProgress?: (p: JobProgress) => void): Promise<Post> {
  const jobId = await enqueueJob("/agent/carousel/generate", body);
  const raw = await awaitJob<RawPost>(jobId, onProgress);
  return normalisePost(raw);
}

export async function publishCarousel(
  postId: string,
  caption?: string,
  slides?: Slide[]
): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>(`/agent/${postId}/publish-carousel`, {
    ...(caption !== undefined ? { caption } : {}),
    ...(slides ? { slides } : {}),
  });
  return normalisePost(res.data.data);
}

/** Triggers a browser "Save As" for a blob without leaving the page. */
function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke on the next tick so the download has a chance to start.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

/**
 * Downloads a Drive-hosted image (cover or slide) through the backend proxy and
 * saves it locally with the correct extension inferred from its real MIME type.
 */
export async function downloadDriveImage(fileId: string, baseName = "image"): Promise<void> {
  const res = await api.get(imageProxyUrl(fileId), { responseType: "blob" });
  const blob = res.data as Blob;
  const ext = MIME_EXT[blob.type] || "png";
  const safe = baseName.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "image";
  saveBlob(blob, `${safe}.${ext}`);
}

/**
 * Renders the carousel (with current edits) to a PDF on the server and saves it
 * locally — same document that gets published to LinkedIn.
 */
export async function downloadCarouselPdf(
  postId: string,
  caption?: string,
  slides?: Slide[],
  baseName = "carousel"
): Promise<void> {
  const res = await api.post(
    `/agent/${postId}/carousel-pdf`,
    {
      ...(caption !== undefined ? { caption } : {}),
      ...(slides ? { slides } : {}),
    },
    { responseType: "blob" }
  );
  const safe = baseName.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "carousel";
  saveBlob(res.data as Blob, `${safe}.pdf`);
}

export async function scheduleCarousel(
  postId: string,
  scheduledAt: string,
  caption?: string,
  slides?: Slide[]
): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>(`/agent/${postId}/schedule-carousel`, {
    scheduledAt,
    ...(caption !== undefined ? { caption } : {}),
    ...(slides ? { slides } : {}),
  });
  return normalisePost(res.data.data);
}

// ---------------------------------------------------------------------------
// Analytics (F1) + best-time-to-post (F2)
// ---------------------------------------------------------------------------
export interface AnalyticsSyncResult {
  synced: number;
  available: boolean;
  reason: string;
}

/** Human-readable explanation for a metrics `reason` code. */
export function metricsReasonMessage(reason: string | null | undefined): string {
  switch (reason) {
    case "no_scope":
      return "LinkedIn analytics access not granted. Reconnect your LinkedIn account, and ensure the app has the social-actions product approved (see CREDENTIALS.md).";
    case "unsupported":
      return "LinkedIn didn't return metrics for this post.";
    case "error":
      return "Couldn't reach LinkedIn for metrics — try syncing again later.";
    default:
      return "Engagement metrics are not available yet.";
  }
}

/** Triggers a metrics refresh for the user's recent published posts. */
export async function syncAnalytics(): Promise<AnalyticsSyncResult> {
  const res = await api.post<ApiEnvelope<AnalyticsSyncResult>>("/agent/analytics/sync");
  return res.data.data;
}

export interface BestTimeSlot {
  day: number; // 0=Sun … 6=Sat
  hour: number; // 0–23
  score?: number;
}

export interface BestTimes {
  source: "data" | "heuristic";
  suggestion: string;
  slots: BestTimeSlot[];
}

export async function fetchBestTimes(): Promise<BestTimes> {
  const res = await api.get<ApiEnvelope<BestTimes>>("/agent/best-times");
  return res.data.data;
}

// ---------------------------------------------------------------------------
// Autopilot (auto-generate from trending) + approval queue
// ---------------------------------------------------------------------------
export type AutopilotMode = "approval" | "auto_publish";

export interface AutopilotConfig {
  enabled: boolean;
  daysOfWeek: number[];
  hour: number;
  minute: number;
  tzOffset: number;
  mode: AutopilotMode;
  provider: AiProvider;
  postType: string;
  generateImage: boolean;
  colorTheme: ColorTheme;
  gradientPreset: GradientPreset;
  meshLayout: MeshLayout;
  fontStyle: FontStyle;
  brandHandle: string | null;
  postFormat: PostFormat;
  slideStyle: SlideStyle;
  slideCount: number;
  captionLength: CaptionLength;
  brandHandleType: "account" | "topic";
  lastRunAt?: string | null;
  lastError?: string | null;
}

export async function fetchAutopilot(): Promise<AutopilotConfig> {
  const res = await api.get<ApiEnvelope<AutopilotConfig>>("/agent/autopilot");
  return res.data.data;
}

export async function saveAutopilot(
  updates: Partial<AutopilotConfig>
): Promise<AutopilotConfig> {
  const res = await api.put<ApiEnvelope<AutopilotConfig>>("/agent/autopilot", updates);
  return res.data.data;
}

/** Autopilot-generated drafts awaiting approval. */
export async function fetchApprovalQueue(): Promise<Post[]> {
  const res = await api.get<ApiEnvelope<RawPost[]>>("/agent/autopilot/pending");
  return res.data.data.map(normalisePost);
}

// ---------------------------------------------------------------------------
// Shared Claude/Anthropic credit (one API key for the whole app)
// ---------------------------------------------------------------------------
export interface CreditStatus {
  startingCreditUsd: number;
  totalSpentUsd: number;
  /** null when no starting credit has been set (remaining unknown). */
  remainingUsd: number | null;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  totalCalls: number;
  totalPosts: number;
  avgCostPerPostUsd: number;
  updatedAt?: string;
}

export async function fetchCredit(): Promise<CreditStatus> {
  const res = await api.get<ApiEnvelope<CreditStatus>>("/credit");
  return res.data.data;
}

/** Sets the prepaid credit loaded onto the key (so "remaining" can be shown). */
export async function setStartingCredit(startingCreditUsd: number): Promise<CreditStatus> {
  const res = await api.post<ApiEnvelope<CreditStatus>>("/credit/starting", {
    startingCreditUsd,
  });
  return res.data.data;
}

// ---------------------------------------------------------------------------
// F9 — Idea bank + recurring series
// ---------------------------------------------------------------------------
export type IdeaStatus = "active" | "used" | "archived";

export interface Series {
  id: string;
  name: string;
  description: string;
  active: boolean;
  /** Local weekdays (0=Sun … 6=Sat) this series' ideas are preferred by autopilot. */
  daysOfWeek: number[];
  color: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Idea {
  id: string;
  title: string;
  notes: string;
  /** Series id this idea belongs to, or null. */
  series: string | null;
  status: IdeaStatus;
  priority: number;
  postType: string | null;
  origin: "user" | "trending";
  usedCount: number;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface RawSeries {
  _id: string;
  name: string;
  description?: string;
  active: boolean;
  daysOfWeek?: number[];
  color?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface RawIdea {
  _id: string;
  title: string;
  notes?: string;
  series?: string | null;
  status: IdeaStatus;
  priority?: number;
  postType?: string | null;
  origin?: "user" | "trending";
  usedCount?: number;
  lastUsedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

function normaliseSeries(raw: RawSeries): Series {
  return {
    id: raw._id,
    name: raw.name,
    description: raw.description ?? "",
    active: raw.active,
    daysOfWeek: raw.daysOfWeek ?? [],
    color: raw.color ?? null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function normaliseIdea(raw: RawIdea): Idea {
  return {
    id: raw._id,
    title: raw.title,
    notes: raw.notes ?? "",
    series: raw.series ?? null,
    status: raw.status,
    priority: raw.priority ?? 0,
    postType: raw.postType ?? null,
    origin: raw.origin ?? "user",
    usedCount: raw.usedCount ?? 0,
    lastUsedAt: raw.lastUsedAt ?? null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

// --- Series CRUD ---
export async function fetchSeries(): Promise<Series[]> {
  const res = await api.get<ApiEnvelope<RawSeries[]>>("/ideas/series");
  return res.data.data.map(normaliseSeries);
}

export async function createSeries(
  body: Pick<Series, "name"> & Partial<Pick<Series, "description" | "active" | "daysOfWeek" | "color">>
): Promise<Series> {
  const res = await api.post<ApiEnvelope<RawSeries>>("/ideas/series", body);
  return normaliseSeries(res.data.data);
}

export async function updateSeries(
  id: string,
  body: Partial<Pick<Series, "name" | "description" | "active" | "daysOfWeek" | "color">>
): Promise<Series> {
  const res = await api.patch<ApiEnvelope<RawSeries>>(`/ideas/series/${id}`, body);
  return normaliseSeries(res.data.data);
}

export async function deleteSeries(id: string): Promise<void> {
  await api.delete(`/ideas/series/${id}`);
}

// --- Idea CRUD ---
export async function fetchIdeas(params?: { status?: IdeaStatus; series?: string }): Promise<Idea[]> {
  const res = await api.get<ApiEnvelope<RawIdea[]>>("/ideas", { params });
  return res.data.data.map(normaliseIdea);
}

export async function createIdea(
  body: Pick<Idea, "title"> &
    Partial<Pick<Idea, "notes" | "series" | "status" | "priority" | "postType" | "origin">>
): Promise<Idea> {
  const res = await api.post<ApiEnvelope<RawIdea>>("/ideas", body);
  return normaliseIdea(res.data.data);
}

export async function updateIdea(
  id: string,
  body: Partial<Pick<Idea, "title" | "notes" | "series" | "status" | "priority" | "postType">>
): Promise<Idea> {
  const res = await api.patch<ApiEnvelope<RawIdea>>(`/ideas/${id}`, body);
  return normaliseIdea(res.data.data);
}

export async function deleteIdea(id: string): Promise<void> {
  await api.delete(`/ideas/${id}`);
}
