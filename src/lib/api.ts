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
  | "sketch_notes"
  | "cartoon_doodle";

export const COLOR_THEME_OPTIONS: { key: ColorTheme; name: string; bg: string; accent: string; note?: string }[] = [
  { key: "dark_tech",      name: "Dark Tech",      bg: "#262624", accent: "#38bdf8" },
  { key: "dark_gold",      name: "Dark Gold",      bg: "#0a0a0a", accent: "#f5a623" },
  { key: "light_blue",     name: "Light Blue",     bg: "#f0f8ff", accent: "#1565c0" },
  { key: "pastel_purple",  name: "Pastel Purple",  bg: "#f5f0ff", accent: "#7c3aed" },
  { key: "editorial",      name: "Editorial",      bg: "#fafaf5", accent: "#dc2626" },
  { key: "warm_cream",     name: "Warm Cream",     bg: "#fef9e7", accent: "#d97706" },
  { key: "sketch_notes",   name: "Sketch Notes",   bg: "#fdfcf7", accent: "#2563eb", note: "Hand-drawn doodle · crisp text" },
  { key: "cartoon_doodle", name: "Cartoon Doodle", bg: "#ffffff", accent: "#16a34a", note: "Illustrated cartoon · AI-drawn, may garble text" },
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
  linkedinPostId?: string;
  errorMessage?: string;
  imageGoogleDriveId?: string | null;
  imageGoogleDriveUrl?: string | null;
  imagePrompt?: string | null;
  includeImage?: boolean;
  colorTheme?: ColorTheme;
  brandHandle?: string | null;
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
  linkedinPostId: string | null;
  errorMessage?: string;
  imageGoogleDriveId: string | null;
  imageGoogleDriveUrl: string | null;
  imagePrompt: string | null;
  includeImage: boolean;
  colorTheme: ColorTheme;
  brandHandle: string | null;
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
    linkedinPostId: raw.linkedinPostId ?? null,
    errorMessage: raw.errorMessage,
    imageGoogleDriveId: raw.imageGoogleDriveId ?? null,
    imageGoogleDriveUrl: raw.imageGoogleDriveUrl ?? null,
    imagePrompt: raw.imagePrompt ?? null,
    includeImage: raw.includeImage ?? false,
    colorTheme: raw.colorTheme ?? "dark_tech",
    brandHandle: raw.brandHandle ?? null,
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
  brandHandle?: string;
  provider?: AiProvider;
}

export async function generateDraft(body: GenerateBody): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>("/agent/generate", body);
  return normalisePost(res.data.data);
}

/** Creates a DRAFT post from hand-written content (Prompt Studio) — no AI pipeline. */
export async function createManualPost(body: {
  content: string;
  topic?: string;
  hashtags?: string[];
  colorTheme?: ColorTheme;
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
  brandHandle?: string | null;
}

export async function regenerateImage(
  postId: string,
  colorTheme?: ColorTheme,
  brandHandle?: string | null,
  provider?: AiProvider
): Promise<RegenerateImageResult> {
  const res = await api.post<ApiEnvelope<RegenerateImageResult>>(
    `/agent/${postId}/regenerate-image`,
    {
      ...(colorTheme ? { colorTheme } : {}),
      ...(brandHandle !== undefined ? { brandHandle } : {}),
      ...(provider ? { provider } : {}),
    }
  );
  return res.data.data;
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
  brandHandle?: string;
  brandHandleType?: "account" | "topic";
  provider?: AiProvider;
}

export async function generateCarousel(body: CarouselGenerateBody): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>("/agent/carousel/generate", body);
  return normalisePost(res.data.data);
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
  brandHandle: string | null;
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
