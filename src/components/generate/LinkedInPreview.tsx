"use client";

import React, { useState } from "react";
import { ThumbsUp, MessageSquare, Repeat2, Send, Globe } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface LinkedInPreviewProps {
  content: string;
  hashtags?: string[];
  imageUrl?: string | null;
  /** Override author name (defaults to the signed-in user). */
  authorName?: string;
  className?: string;
}

/** LinkedIn truncates feed posts after ~210 chars, then shows "…see more". */
const TRUNCATE_AT = 210;

function initials(name?: string): string {
  if (!name) return "U";
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/**
 * Pixel-accurate LinkedIn feed card so users see exactly how a post will look
 * before publishing — including the "…see more" fold and hashtag styling.
 * Uses a fixed LinkedIn-light palette (inline) so it reads as a real LinkedIn
 * card regardless of the app's theme.
 */
export default function LinkedInPreview({
  content,
  hashtags,
  imageUrl,
  authorName,
  className,
}: LinkedInPreviewProps) {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);

  const name = authorName ?? user?.name ?? "Your Name";
  const body = content.trim();
  const tooLong = body.length > TRUNCATE_AT;
  const shown = !expanded && tooLong ? body.slice(0, TRUNCATE_AT).trimEnd() : body;

  const tags = (hashtags ?? []).filter(Boolean);

  return (
    <div
      className={className}
      style={{
        background: "#ffffff",
        border: "1px solid rgba(0,0,0,0.12)",
        borderRadius: 10,
        boxShadow: "0 0 0 1px rgba(0,0,0,0.02), 0 2px 8px rgba(0,0,0,0.06)",
        color: "rgba(0,0,0,0.9)",
        fontFamily:
          '-apple-system, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        overflow: "hidden",
        maxWidth: 540,
      }}
    >
      {/* Author row */}
      <div style={{ display: "flex", gap: 8, padding: "12px 16px 0" }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            background: "linear-gradient(135deg,#0a66c2,#378fe9)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 600,
            fontSize: 16,
            flexShrink: 0,
          }}
        >
          {initials(name)}
        </div>
        <div style={{ minWidth: 0, lineHeight: 1.3 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: "rgba(0,0,0,0.9)" }}>
            {name}
            <span style={{ fontWeight: 400, color: "rgba(0,0,0,0.6)" }}> • You</span>
          </div>
          <div style={{ fontSize: 12, color: "rgba(0,0,0,0.6)" }}>
            {user?.email ?? "you@example.com"}
          </div>
          <div
            style={{
              fontSize: 12,
              color: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            Now · <Globe size={12} />
          </div>
        </div>
      </div>

      {/* Body */}
      <div
        style={{
          padding: "8px 16px 12px",
          fontSize: 14,
          lineHeight: 1.5,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {shown || (
          <span style={{ color: "rgba(0,0,0,0.4)" }}>Your post preview will appear here…</span>
        )}
        {tooLong && !expanded && (
          <button
            onClick={() => setExpanded(true)}
            style={{
              color: "rgba(0,0,0,0.6)",
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              fontSize: 14,
            }}
          >
            …more
          </button>
        )}
        {tags.length > 0 && (
          <div style={{ marginTop: 8, color: "#0a66c2", fontWeight: 600 }}>
            {tags
              .map((t) => (t.startsWith("#") ? t : `#${t}`))
              .join(" ")}
          </div>
        )}
      </div>

      {/* Image */}
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt="Post media preview"
          style={{ width: "100%", display: "block", borderTop: "1px solid rgba(0,0,0,0.08)" }}
        />
      )}

      {/* Reaction counts strip */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 16px",
          fontSize: 12,
          color: "rgba(0,0,0,0.6)",
          borderTop: "1px solid rgba(0,0,0,0.08)",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span
            style={{
              display: "inline-flex",
              width: 16,
              height: 16,
              borderRadius: "50%",
              background: "#0a66c2",
              color: "#fff",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ThumbsUp size={9} fill="#fff" />
          </span>
          Likes
        </span>
        <span>Comments · Reposts</span>
      </div>

      {/* Action bar */}
      <div
        style={{
          display: "flex",
          borderTop: "1px solid rgba(0,0,0,0.08)",
          padding: "4px 8px",
          color: "rgba(0,0,0,0.6)",
        }}
      >
        {[
          { icon: ThumbsUp, label: "Like" },
          { icon: MessageSquare, label: "Comment" },
          { icon: Repeat2, label: "Repost" },
          { icon: Send, label: "Send" },
        ].map(({ icon: Icon, label }) => (
          <div
            key={label}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              padding: "10px 4px",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <Icon size={18} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
