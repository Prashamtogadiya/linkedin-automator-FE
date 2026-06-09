import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

export type PostStatus = "PUBLISHED" | "DRAFT" | "FAILED" | "SCHEDULED";
export type GenerateMode = "quick" | "detailed";

export interface RawPost {
  _id: string;
  topic: string;
  mode?: string;
  postType?: string;
  brief?: string;
  content?: string;
  status: PostStatus;
  scheduledAt?: string;
  linkedinPostId?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  id: string;
  topic: string;
  mode?: string;
  postType?: string;
  brief?: string;
  content: string;
  status: PostStatus;
  scheduledAt: string | null;
  linkedinPostId: string | null;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrendingTopic {
  title: string;
  angle: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

export function normalisePost(raw: RawPost): Post {
  return {
    id: raw._id,
    topic: raw.topic,
    mode: raw.mode,
    postType: raw.postType,
    brief: raw.brief,
    content: raw.content ?? "",
    status: raw.status,
    scheduledAt: raw.scheduledAt ?? null,
    linkedinPostId: raw.linkedinPostId ?? null,
    errorMessage: raw.errorMessage,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

// --- Auth ---
export async function fetchMe(): Promise<{ linkedinUserId: string }> {
  const res = await api.get<ApiEnvelope<{ linkedinUserId: string }>>("/auth/me");
  return res.data.data;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

// --- Trending ---
export async function fetchTrending(force = false): Promise<TrendingTopic[]> {
  const res = await api.get<ApiEnvelope<TrendingTopic[]>>(
    `/agent/trending${force ? "?refresh=true" : ""}`
  );
  return res.data.data;
}

// --- Generate / publish / schedule ---
export interface GenerateBody {
  mode: GenerateMode;
  topic: string;
  postType?: string;
  brief?: string;
}

export async function generateDraft(body: GenerateBody): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>("/agent/generate", body);
  return normalisePost(res.data.data);
}

export async function publishPost(postId: string, content?: string): Promise<Post> {
  const res = await api.post<ApiEnvelope<RawPost>>(`/agent/${postId}/publish`, { content });
  return normalisePost(res.data.data);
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
  updates: { content?: string; topic?: string }
): Promise<Post> {
  const res = await api.patch<ApiEnvelope<RawPost>>(`/agent/${postId}`, updates);
  return normalisePost(res.data.data);
}

export async function cancelSchedule(postId: string): Promise<Post> {
  const res = await api.delete<ApiEnvelope<RawPost>>(`/agent/${postId}/cancel`);
  return normalisePost(res.data.data);
}

// --- Lists ---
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
