"use client";

import React from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import {
  COLOR_THEME_OPTIONS,
  IMAGE_UPLOAD_ACCEPT,
  IMAGE_UPLOAD_HINT,
  createManualPost,
  publishPost,
  schedulePost,
  uploadPostImage,
  getApiErrorMessage,
  type ColorTheme,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  Wand2, Copy, Check, ExternalLink, ClipboardList, ImageIcon, Eye, Upload, X,
  Send, CalendarClock, Clock, Loader2,
} from "lucide-react";
import LinkedInPreview from "@/components/generate/LinkedInPreview";
import AiTextTools from "@/components/generate/AiTextTools";

// Standalone, 100% client-side prompt builder. Uses NO backend, NO credit — it
// just assembles copy-paste prompts you run yourself on claude.ai (or any image
// tool) to hand-produce a post + cover image when API credit is exhausted.
// Mirrors the real writer/image rules in linkb/src/constants/systemPrompts.js so
// the manual output matches what the app would have generated.

const POST_TYPES = ["Insight", "How-to", "Hot take", "Story", "Tips", "News reaction"];

// Mirrors getPostTypeDirective() on the backend.
const POST_TYPE_STRUCTURE: Record<string, string> = {
  Insight:
    "INSIGHT DROP. Lead with the single sharpest specific fact, explain the real mechanism behind it, then the production implication an engineer hits. Close with a precise reframe or question.",
  "How-to":
    "HOW-TO walkthrough. Hook = the concrete outcome or the problem this solves. Body = 3-4 SEQUENTIAL steps, each an imperative action paired with the specific mechanism and why it works (bold the key verb/tool per step). A reader must be able to reproduce it. Close with the one step people skip or the pitfall that silently breaks it.",
  "Hot take":
    "HOT TAKE. Open with a clear, slightly provocative stance. Back it with evidence. Steelman the strongest counterargument, then say why you still hold the position. Close by inviting precise disagreement.",
  Story:
    "PROBLEM -> LESSON story. Open on a specific failure moment. What was tried and why it failed. What actually worked (with a real detail). Close with the transferable lesson in one line.",
  Tips:
    'NUMBERED TIPS breakdown. 3-4 points, each "*Bold label* — one tight, specific sentence". The setup line says why these matter now; the closing line connects them.',
  "News reaction":
    "NEWS REACTION. Open with exactly what shipped/changed. Why it matters technically. What concretely changes for engineers now. Close with a sharp take, not a summary.",
};

// Per-theme cover-image descriptors. Each mirrors the theme's palette + look in
// COLOR_THEMES (linkb/src/constants/systemPrompts.js), condensed into a precise
// diffusion-model prompt. Diffusion models can't spell, so every theme steers
// AWAY from text and toward palette + composition. {topic} is substituted.
const THEME_IMAGE: Record<ColorTheme, string> = {
  dark_tech:
    "Premium dark tech cover illustrating {topic}. Deep navy gradient background (#0b1220 to #111a2e). Glowing accent nodes and thin connecting lines in sky blue (#38bdf8), indigo (#818cf8) and teal (#2dd4bf). Soft bokeh glow, subtle depth, flat vector, modern SaaS aesthetic, high contrast, generous negative space. Abstract and conceptual — not literal.",
  dark_gold:
    "Luxury executive cover illustrating {topic}. Near-black background (#0a0a0a). Elegant gold and amber accents (#f5a623, #ffd700), thin gold geometric lines, one glowing focal element. High-end premium aesthetic, lots of black negative space. Abstract and conceptual — not literal.",
  light_blue:
    "Clean corporate cover illustrating {topic}. Soft sky-blue background (#f0f8ff). Crisp flat vector shapes in blue (#1565c0, #42a5f5). Notion/Linear minimal aesthetic, flat design, no glow, lots of white space. Abstract and conceptual — not literal.",
  pastel_purple:
    "Playful pastel mind-map cover illustrating {topic}. Soft lavender background (#f5f0ff). Multi-color flat shapes in violet (#7c3aed), blue (#60a5fa), emerald (#34d399) and pink (#f472b6). Educational, friendly, geometric, balanced, airy. Abstract and conceptual — not literal.",
  editorial:
    "Bold editorial magazine cover illustrating {topic}. Warm cream background (#fafaf5). Stark near-black shapes (#1c1c1c) with a single red accent (#dc2626). Newspaper aesthetic, dramatic high-contrast minimal composition, angular, generous negative space. Abstract and conceptual — not literal.",
  warm_cream:
    "Warm event-poster cover illustrating {topic}. Cream background (#fef9e7). Energetic amber (#d97706, #f59e0b) and charcoal (#1a1a1a) flat shapes. Modern flyer aesthetic, friendly and bold, well-spaced. Abstract and conceptual — not literal.",
  neon_aurora:
    "Vivid neon-on-white cover illustrating {topic}. Clean white background (#ffffff). Bright flat shapes in fuchsia (#c026d3), violet (#7c3aed) and cyan (#0891b2), energetic modern SaaS aesthetic, airy, lots of white space. Abstract and conceptual — not literal.",
  emerald_lux:
    "Premium emerald cover illustrating {topic}. Clean white background (#ffffff). Crisp flat shapes in emerald (#059669) and gold (#d97706), calm high-end editorial-tech aesthetic, generous white space. Abstract and conceptual — not literal.",
  sunset_coral:
    "Warm sunset cover illustrating {topic}. Soft coral-cream gradient background (#fff5f0 to #ffe3d3). Energetic flat shapes in orange (#f97316), pink (#ec4899) and amber (#f59e0b), friendly modern creator aesthetic, airy and well-spaced. Abstract and conceptual — not literal.",
  mono_slate:
    "Swiss minimal cover illustrating {topic}. Near-white background (#fafafa). Grayscale composition with a single electric-indigo accent (#6366f1), hairline rules, sharp geometric shapes, maximum whitespace, typography-led editorial restraint. Abstract and conceptual — not literal.",
  grid_light:
    "Monochrome blueprint cover illustrating {topic} on a clean white background (#ffffff) with a faint black technical grid and small \"+\" tick marks that are crisp in the center and fade to the edges. Strictly black, white and gray — precise thin lines and flat shapes, a single black accent, developer/technical aesthetic, crisp white space. Abstract and conceptual — not literal.",
  gradient_mesh:
    "Vivid glassmorphic glow-gradient cover illustrating {topic} on a DARK canvas (#0b0b14). Large soft-blurred gradient blobs in indigo (#6366f1), violet (#a855f7) and pink (#ec4899) glowing from the top, bottom and corners, frosted dark cards, premium modern aesthetic, the center kept readable. Abstract and conceptual — not literal.",
  gradient_geo:
    "Light gradient + geometric-shapes cover illustrating {topic} on a WHITE canvas (#ffffff). Soft pastel gradient wash (indigo #6366f1 to violet #a855f7 to pink #ec4899) in the top-right corner, sharp thin outline rings, a filled triangle and small dots at the edges, crisp white cards, airy. Abstract and conceptual — not literal.",
  gradient_aurora:
    "Soft pastel mesh-gradient cover illustrating {topic} on a NEAR-WHITE canvas (#ffffff). A smooth full-canvas mesh blend of indigo (#6366f1), violet (#a855f7) and pink (#ec4899) — color control points in every corner, the edges and the center melting into a seamless multi-color field, pastelized with a white veil so it stays light. NO shapes, NO hard edges — a pure smooth mesh gradient. Crisp white cards floating over the soft pastel field, calm and premium. Abstract and conceptual — not literal.",
  sketch_notes:
    "Hand-drawn sketchnote cover illustrating {topic} on warm off-white paper (#fdfcf7). Marker-style doodles, thin ink outlines, four-point stars and small curved arrows, marker colors blue/green/red/amber/violet. Simple doodle icons (database, gear, cloud, lightbulb) tied to the topic. Friendly developer whiteboard aesthetic, clean and uncluttered.",
  cartoon_doodle:
    "Hand-drawn cartoon doodle sketchnote on a clean white whiteboard illustrating {topic}. 1-3 cute cartoon software developers or a friendly mascot doing something relevant, expressive round-eyed faces, thick black ink outlines, flat vibrant marker colors (blue, green, red, amber, violet), doodle arrows, stars and sparkles, simple icons (laptop, database, cloud, gear). Single balanced focal scene, generous white background.",
  dev_poster:
    "Developer cheat-sheet poster cover illustrating {topic} on a clean white background (#ffffff). A bold navy header band, crisp color-coded sections in indigo (#4f46e5), emerald (#059669) and amber (#f59e0b), flat outline icons and thin connector lines, structured grid layout, technical reference aesthetic, generous white space. Abstract and conceptual — not literal.",
};

// Per-theme SVG STYLE INSTRUCTIONS. Mirrors COLOR_THEMES[].styleInstructions in
// linkb/src/constants/systemPrompts.js VERBATIM. These steer Claude's SVG
// infographic — the SAME path the app uses for its precise, on-topic covers.
// cartoon_doodle is the ONLY diffusion-rendered theme (uses THEME_IMAGE above).
const THEME_SVG_STYLE: Partial<Record<ColorTheme, string>> = {
  dark_tech: `\
- Background: deep navy gradient (#0b1220 -> #111a2e -> #0b1220) spanning the full canvas via a vertical linearGradient. Add 2-3 large decorative blurred circles (accent colors, fill-opacity 0.05-0.08) and an optional subtle dot-grid pattern for depth.
- Card fills: rgba(255,255,255,0.04) with 1px rgba(255,255,255,0.08) stroke, rx=22. Drop shadow via feGaussianBlur (stdDeviation=12, dy=6, flood-opacity=0.40).
- Accent palette (use 3-4 together): #38bdf8 (sky blue), #818cf8 (indigo), #2dd4bf (teal), #a78bfa (violet). Add a glow filter (feGaussianBlur stdDeviation=10, flood-opacity=0.55) BEHIND the hero number and key icon nodes.
- Text: #f1f5f9 headings, #cbd5e1 body, #94a3b8 muted.
- Look: premium dark SaaS / tech infographic. High contrast. Glowing accents on key numbers and node icons.`,
  dark_gold: `\
- Background: near-black gradient (#0a0a0a -> #1a1100 -> #0a0a0a) spanning the full canvas. Add 2-3 faint gold/amber decorative blurred circles (fill-opacity 0.06-0.10).
- Card fills: rgba(245,166,35,0.08) with 1px rgba(245,166,35,0.30) stroke, rx=16. Drop shadow via feGaussianBlur (stdDeviation=10, dy=5, flood-opacity=0.35).
- Accent palette: #f5a623 (gold), #ffd700 (bright gold), #ff8c00 (amber), #ffffff (white highlights). Gold glow (feGaussianBlur stdDeviation=10, flood-opacity=0.60) BEHIND the hero number.
- Text: #ffffff headings, #e0d5c0 body, #a09080 muted.
- Look: luxury dark-gold / premium corporate. Rich gold-on-black contrast. Executive, high-end design.`,
  light_blue: `\
- Background: clean sky gradient (#f0f8ff -> #ddeeff -> #f0f8ff) spanning the full canvas. Add very faint light-blue decorative circles (fill-opacity 0.04). Minimal, lots of white space.
- Card fills: rgba(21,101,192,0.06) with 1px rgba(21,101,192,0.18) stroke, rx=16. Light crisp shadow via feGaussianBlur (stdDeviation=8, dy=4, flood-opacity=0.12). NO glow — clean flat shadows only.
- Accent palette: #1565c0 (primary blue), #42a5f5 (light blue), #0d47a1 (deep blue), #0288d1 (sky). Deeper blue for borders/dividers, lighter blue for card fills.
- Text: #1a237e headings (font-weight=800), #37474f body, #607d8b muted.
- Look: clean corporate light — Notion/Linear aesthetic. Flat design, professional, minimal. No glows — crisp shadows only.`,
  pastel_purple: `\
- Background: soft lavender gradient (#f5f0ff -> #ebe0f5 -> #f5f0ff) spanning the full canvas. Add subtle purple/violet decorative circles (fill-opacity 0.05).
- Card fills: rgba(124,58,237,0.07) with 1px rgba(124,58,237,0.20) stroke, rx=20. Soft shadow via feGaussianBlur (stdDeviation=10, dy=5, flood-opacity=0.15). Subtle violet glow on hero element.
- Accent palette: #7c3aed (violet), #60a5fa (blue), #34d399 (emerald green), #f472b6 (pink). Use a different accent color per card/section — multi-color approach.
- Text: #1e1040 headings (font-weight=800), #4c1d95 body, #6b21a8 muted.
- Look: vibrant pastel / mind-map / educational. Colorful, playful yet structured. Each section gets its own accent color.`,
  editorial: `\
- Background: cream off-white gradient (#fafaf5 -> #f0ede6 -> #fafaf5) spanning the full canvas. Add a very subtle light crosshatch texture via repeating small rect/line primitives (opacity 0.03). Minimal decorations.
- Card fills: rgba(220,38,38,0.04) with 1.5px solid #1c1c1c border, rx=8 (sharper, editorial corners). Light box shadow via feGaussianBlur (stdDeviation=6, dy=3, flood-opacity=0.10). NO glows at all.
- Accent palette: #dc2626 (red) and #1c1c1c (near-black) ONLY. Red used on a single most important element (hero number or main title accent). Everything else is black or dark gray.
- Text: #1c1c1c headings (font-weight=800, large and bold), #2d2d2d body, #555555 muted.
- Look: newspaper / editorial / bold typography. Dramatic contrast between cream background and near-black text. Red used as a single powerful accent. Angular, structured, stark layout.`,
  warm_cream: `\
- Background: warm cream gradient (#fef9e7 -> #fef0c3 -> #fef9e7) spanning the full canvas. Add subtle amber decorative circles (fill-opacity 0.06). Cheerful, warm aesthetic.
- Card fills: rgba(217,119,6,0.08) with 1px rgba(0,0,0,0.10) stroke, rx=18. Light warm shadow via feGaussianBlur (stdDeviation=8, dy=4, flood-opacity=0.12). Soft amber glow on hero element (feGaussianBlur stdDeviation=8, flood-opacity=0.40).
- Accent palette: #d97706 (amber), #1a1a1a (charcoal black), #f59e0b (bright amber), #78716c (warm gray). High-contrast amber-on-cream and black-on-cream.
- Text: #1a1a1a headings (font-weight=800), #292524 body, #57534e muted.
- Look: warm event-poster / creative community style. Energetic amber+black on cream. Modern event flyer — bold, friendly, well-structured.`,
  neon_aurora: `\
- Background: clean white gradient (#ffffff -> #faf5ff -> #ffffff) spanning the full canvas. Add 2-3 large soft blurred blobs in light pink/violet/cyan (fill-opacity 0.06-0.10) for a subtle aurora tint. Keep it bright and airy.
- Card fills: #ffffff with 1px rgba(192,38,211,0.18) stroke, rx=22. Light shadow via feDropShadow (dy=5, stdDeviation=12, flood-opacity=0.10). NO dark glows.
- Accent palette (use 3-4 together): #c026d3 (fuchsia), #7c3aed (violet), #0891b2 (cyan), #db2777 (pink). Use a different vivid accent per card/section for an energetic multi-color feel.
- Text: #1a0b2e headings (font-weight 800), #4a3a5e body, #8b7a9e muted.
- Look: vibrant neon-on-white — bright, modern, high-energy SaaS infographic. Colorful accents on a clean white canvas, lots of white space.`,
  emerald_lux: `\
- Background: clean white gradient (#ffffff -> #ecfdf5 -> #ffffff) spanning the full canvas. Add 2-3 faint mint/gold blurred circles (fill-opacity 0.05-0.08). Bright and premium.
- Card fills: #ffffff with 1px rgba(5,150,105,0.20) stroke, rx=18. Light shadow via feDropShadow (dy=5, stdDeviation=12, flood-opacity=0.10). NO dark glows.
- Accent palette: #059669 (emerald), #d97706 (gold), #0d9488 (teal), #15803d (deep green). Emerald is primary; reserve gold for a single most-important highlight.
- Text: #052e1a headings (font-weight 800), #2f5d4a body, #5f7d70 muted.
- Look: premium emerald + gold on white — calm, expensive, editorial-tech. Crisp green accents, generous white space, high-end.`,
  sunset_coral: `\
- Background: warm sunset gradient (#fff5f0 -> #ffe3d3 -> #fff0f5) spanning the full canvas. Add 2-3 soft coral/pink decorative blurred circles (fill-opacity 0.06-0.10) for a warm glow.
- Card fills: rgba(249,115,22,0.06) with 1px rgba(249,115,22,0.18) stroke, rx=20. Soft warm shadow via feDropShadow (dy=4, stdDeviation=10, flood-opacity 0.12). NO dark glows — keep it light and airy.
- Accent palette: #f97316 (orange), #ec4899 (pink), #f59e0b (amber), #fb7185 (coral). Use a different warm accent per section for an energetic gradient feel.
- Text: #4a1f12 headings (font-weight 800), #7a4030 body, #9e7a6a muted.
- Look: vibrant sunset / creator-energy — coral-orange-pink warmth on a light canvas. Friendly, bold, modern. Each section gets its own warm accent.`,
  mono_slate: `\
- Background: near-white gradient (#fafafa -> #f4f4f5 -> #fafafa) spanning the full canvas. Keep it clean and almost flat — at most one very faint light-gray circle (fill-opacity 0.04). Maximum whitespace.
- Card fills: #ffffff with a 1px hairline #e4e4e7 border, rx=10 (sharp, minimal). Very light shadow via feDropShadow (dy=2, stdDeviation=6, flood-opacity 0.06). NO glows.
- Accent palette: #6366f1 (electric indigo) used SPARINGLY on one key element per zone, plus #18181b (near-black) and grayscale (#71717a, #a1a1aa). Everything else is monochrome.
- Text: #18181b headings (font-weight 800, large, typographic), #3f3f46 body, #71717a muted.
- Look: Swiss minimal / typography-led — grayscale with a single electric-indigo accent. Lots of whitespace, hairline rules, sharp clean structure. Editorial restraint.`,
  grid_light: `\
- Background: clean white (#ffffff), STRICTLY BLACK-AND-WHITE — no colored accents anywhere. FIRST paint a full-canvas white rect, THEN draw a faint technical GRID: <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#dadde3" stroke-width="1.2"/></pattern>. ALSO add "+" tick marks at major intersections: <pattern id="plus" width="96" height="96" patternUnits="userSpaceOnUse"><path d="M48 41V55M41 48H55" fill="none" stroke="#b7bcc6" stroke-width="1.8" stroke-linecap="round"/></pattern>. Overlay BOTH with a radial luminance MASK so they are crisp in the CENTER and fade smoothly to nothing toward the borders: <radialGradient id="gfade" cx="50%" cy="40%" r="62%"><stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0.5"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient> via <mask id="gmask"><rect width="1200" height="1500" fill="url(#gfade)"/></mask>. Paint <rect width="1200" height="1500" fill="url(#grid)" mask="url(#gmask)"/> then <rect width="1200" height="1500" fill="url(#plus)" mask="url(#gmask)"/>. Add a soft DARK CENTER vignette: a full-canvas radial gradient from #1a1a1a at 0.05 opacity (center) to transparent (edges).
- Card fills: #ffffff with 1px #e2e8f0 border, rx=14. Light shadow via feDropShadow (dy=4, stdDeviation=12, flood-opacity 0.08). NO glows.
- Accent palette: BLACK AND GRAYS ONLY — #1a1a1a (near-black, the single key accent), #404040 and #525252 (grays). Absolutely no blue/indigo/color.
- Text: #111827 headings (font-weight 800), #374151 body, #6b7280 muted.
- Look: monochrome developer / blueprint aesthetic — a black-on-white technical grid with "+" tick marks, sharp in the center and fading at the edges, crisp white space, a single black accent. Precise, premium, strictly black-and-white.`,
  gradient_mesh: `\
- Background: a DARK canvas (#0b0b14). Paint 4-5 LARGE soft-blurred circles ("gradient blobs") in #6366f1, #a855f7 and #ec4899, each with a heavy feGaussianBlur (stdDeviation ~80-100) so they read as soft glows, positioned around the TOP, BOTTOM and CORNERS so the center stays readable. Then lay a subtle dark overlay (#0b0b14 at ~0.28 opacity) over everything to keep the middle legible.
- Card fills: frosted dark glass — rgba(255,255,255,0.05) with 1px rgba(255,255,255,0.12) stroke, rx=22. Drop shadow via feDropShadow (dy=6, stdDeviation=14, flood-opacity 0.50).
- Accent: #c4b5fd (a light tint of the gradient) for hero numbers, key icons and the footer bar. Text: #f5f3ff headings, #d8d2e8 body, #9a92b5 muted.
- Look: vivid glassmorphic glow on dark — glowing color blobs, frosted cards, premium and modern.`,
  gradient_geo: `\
- Background: a WHITE canvas (#ffffff). Add a SOFT gradient wash in #6366f1 -> #a855f7 -> #ec4899 in the TOP-RIGHT corner (a large radial gradient at ~0.16 opacity fading to transparent). Scatter sharp GEOMETRIC SHAPES — thin outline rings (stroke only, no fill), one filled triangle, and small dots — in those gradient colors at low opacity (0.12-0.16), kept to the EDGES/CORNERS, NEVER over text.
- Card fills: #ffffff with 1px #ece8f5 border, rx=16. Light shadow via feDropShadow (dy=4, stdDeviation=12, flood-opacity 0.08). NO glows.
- Accent: #6d28d9 (a darker shade of the gradient) for the hero number, icons and footer. Text: #1a1330 headings, #463a5e body, #7c7391 muted.
- Look: light, airy gradient + geometric shapes — soft pastel corner wash, crisp white cards, sharp accent shapes at the edges.`,
  gradient_aurora: `\
- Background: a full-canvas SMOOTH MESH GRADIENT built from #6366f1, #a855f7 and #ec4899. Place 5-6 LARGE soft color blobs as mesh control points — one near EACH corner, one or two on the side edges, and one near the center — using ALL three colors so the WHOLE canvas is a seamless multi-color blend with NO white gaps and NO hard edges. Apply a heavy feGaussianBlur ONCE to the whole blob group (stdDeviation ~90-120) so the colors MELT into each other like a real mesh gradient. Then lay a WHITE veil over everything — a flat white rect at ~0.4 opacity PLUS a radial white gradient brightest in the CENTER — so the mesh becomes a soft PASTEL field and all body text + cards stay crisp. NO geometric shapes, NO rings/triangles/dots — pure mesh.
- Card fills: #ffffff with 1px #eee9f3 border, rx=20. Light airy shadow via feDropShadow (dy=5, stdDeviation=14, flood-opacity 0.07). NO glows, NO frosted glass.
- Accent: #6d28d9 (a darker shade of the gradient) for the hero number, icons and footer. Text: #1a1330 headings, #463a5e body, #7c7391 muted.
- Look: premium soft pastel MESH GRADIENT — a smooth full-canvas multi-color blend kept light enough for crisp dark text and white cards. Distinct from Glow (dark) and Geo (shapes): this is a SMOOTH FULL-CANVAS MESH.`,
  sketch_notes: `\
- Background: warm paper off-white gradient (#fdfcf7 -> #f7f4ea -> #fdfcf7) spanning the full canvas. Add a faint notebook feel: 3-4 very light horizontal ruled guide lines (stroke #e7e2d2, stroke-width 1, opacity 0.5) behind everything, plus a subtle left margin line (stroke #f0c9c0, opacity 0.4). Scatter 5-7 tiny hand-drawn doodle accents (four-point stars, sparkles, small asterisks, mini curved arrows) in the marker colors at opacity 0.5 around the EDGES and gaps only — NEVER over text.
- HAND-DRAWN ROUGHEN FILTER (mandatory): inside <defs> define exactly <filter id="rough" x="-25%" y="-25%" width="150%" height="150%"><feTurbulence type="turbulence" baseFrequency="0.012" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>. The wide -25%/150% filter region is REQUIRED so displaced border pixels are never clipped (a tight region breaks card corners and edges). Apply filter="url(#rough)" ONLY to decorative strokes — card borders, dividers, arrows, underlines, icon outlines, the mascot, doodle accents. Keep every roughened rect's stroke fully INSIDE the canvas with >= 8px margin from any edge so the displacement never pushes it off-canvas. ABSOLUTELY NEVER apply it (or any rotation) to <text> elements: lettering must stay perfectly crisp, upright and legible.
- Cards look like sticky notes / index cards: fill rgba(255,255,255,0.92) with a HAND-DRAWN double-stroke border (two slightly offset rounded rects, stroke-width 2.5, the section's marker color, filter="url(#rough)"), rx=14. Rotate each card a tiny amount between -2 and +2 degrees via transform="rotate(deg cx cy)". Soft paper shadow via <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#000000" flood-opacity="0.18"/> — NEVER a feFlood chain (it fills the whole card dark).
- Marker palette — treat each section like a different colored marker (use 4-5): #2563eb (blue), #16a34a (green), #dc2626 (red), #d97706 (amber), #7c3aed (violet); ink #1f2937 for outlines. Put a hand-drawn HIGHLIGHTER swash behind the most important headline words: a rounded rect in an accent color at fill-opacity 0.22, filter="url(#rough)", sitting BEHIND the text.
- ONE friendly DOODLE MASCOT only (small, ~110px, in a low-traffic corner — top-right of Zone 1 or beside the footer): build it from primitives — a rounded-rect or circle body, two dot eyes, a small smile arc, a tiny antenna or two short stick arms. Flat marker fill + ink outline, filter="url(#rough)". Keep it simple and cute. If unsure, draw a simple lightbulb or a smiling speech bubble doodle instead. NEVER attempt a detailed human face.
- Arrows/connectors are hand-drawn: gently curved quadratic Bézier <path> strokes (stroke-width 2.5, round caps, filter="url(#rough)") ending in a small drawn arrowhead made of 2 short lines.
- Text: ink #1f2937 headings (font-weight 800), #374151 body, #6b7280 muted. The sketchy charm comes ENTIRELY from the shapes, borders, highlighters and doodles — the Arial lettering stays clean, upright and crisp.
- Look: a developer's colorful hand-drawn sketchnote on paper — marker doodles, sticky-note cards, highlighter swashes, curvy arrows and little stars. Playful and friendly, yet structured, aligned and totally legible. Never messy, never overlapping.`,
  dev_poster: `\
- Background: clean white (#ffffff -> #f6f7fb -> #ffffff), maximum whitespace, NO blobs/glows/textures. Paint a full-width DEEP-NAVY HEADER BAND across the top (rounded rect, fill #0f1734, ~150px tall) holding the title in white + a short subtitle in #b8c0e0, with a small accent badge top-right. Separate sections with thin #e6e8f0 hairline rules and short UPPERCASE labels.
- Section labels: small UPPERCASE kicker in the section accent color, each preceded by a COLORED NUMBER BADGE (30px rounded square, accent at 0.14 opacity, digit in the accent).
- Card fills: #ffffff with 1px #e6e8f0 hairline border, rx=14, light feDropShadow (dy=4, stdDeviation=12, flood-opacity 0.07). NO glows. Code chips: rounded box, either light (#f4f6fb) or dark terminal (#1e1e2e with 3 traffic-light dots), snippet in monospace, never overflowing.
- Accent palette (one per section): #4f46e5 (indigo), #ec4899 (pink), #10b981 (green), #8b5cf6 (violet). Navy #0f1734 for headings, header band and footer.
- Text: #0f1734 headings (font-weight 800), #475569 body, #64748b muted. Footer: deep-navy bar with takeaway in white.
- Look: a polished modern DEVELOPER CHEAT-SHEET / educational poster — crisp white canvas, navy header + footer bands, multi-color numbered sections, rounded hairline cards and monospace code chips. Clean, precise, never overlapping.`,
};

// Where to RUN the Step 4 prompt. SVG themes → Claude (it writes the SVG) + a
// converter to rasterize the SVG to PNG. cartoon_doodle → diffusion generators.
const SVG_SITES: { label: string; url: string }[] = [
  { label: "claude.ai (writes the SVG)", url: "https://claude.ai/new" },
  { label: "SVG → PNG converter", url: "https://cloudconvert.com/svg-to-png" },
];
const DIFFUSION_SITES: { label: string; url: string }[] = [
  { label: "FLUX.1 (HF)", url: "https://huggingface.co/spaces/black-forest-labs/FLUX.1-schnell" },
  { label: "Bing / DALL·E 3", url: "https://www.bing.com/images/create" },
  { label: "Ideogram", url: "https://ideogram.ai" },
  { label: "Leonardo", url: "https://leonardo.ai" },
];

// Mirrors getSvgInfographicPrompt() in linkb/src/constants/systemPrompts.js.
// Produces the EXACT magazine-quality SVG infographic prompt the app uses on its
// Claude path — readable text, real mechanism diagram, on-topic. Paste into
// claude.ai, save the SVG it returns, then rasterize to PNG.
function buildSvgInfographicPrompt(topic: string, brandHandle: string, themeName: string, themeStyle: string): string {
  // Byte-identical to the cornerHandleLine the backend sends (agent.service.js).
  const cornerHandleLine = brandHandle.trim()
    ? `Corner handle: "${brandHandle.trim()}"`
    : "Corner handle: none — omit the brand chip entirely, do not invent one";

  return `You are a world-class infographic designer. You output a SINGLE polished LinkedIn cover infographic as raw SVG that EXPLAINS a software-engineering concept with the visual richness of a premium SaaS marketing graphic.

OUTPUT CONTRACT (strict):
- Output ONLY raw SVG. First characters must be "<svg", last must be "</svg>". No markdown, no fences, no prose.
- Canvas EXACTLY: <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
- BACKGROUND FIRST: the very first painted element (right after </defs>) MUST be a full-canvas <rect x="0" y="0" width="1200" height="1500"> filled with the theme background (gradient or solid). This guarantees the exported PNG is never transparent and every edge/border renders clean — never rely on the converter's default background.
- SHADOWS & GLOWS — use <feDropShadow> ONLY: implement EVERY drop shadow and glow with a single <feDropShadow dx="0" dy="<dy>" stdDeviation="<blur>" flood-color="<color>" flood-opacity="<opacity>"/> primitive. NEVER build a shadow/glow from a feGaussianBlur + feFlood + feComposite/feMerge chain — that chain floods the ENTIRE card rectangle with the flood color and turns cards into solid dark/colored blocks (the #1 failure). A glow is just a feDropShadow with dx=0 dy=0 and the accent color. Give shadow/glow filters a wide region: x="-30%" y="-30%" width="160%" height="160%".
- FILL INTEGRITY: a card's visible interior fill is EXACTLY the light fill named in the theme (e.g. rgba(255,255,255,0.92)). No filter may darken or recolor a card's interior. If a card looks dark, the shadow filter is wrong — fix it per the rule above.
- Fully self-contained: NO <image>, no external fonts/URLs/hrefs. Everything drawn with SVG primitives.
- NO CSS <style> blocks. NO JavaScript. Use SVG presentation attributes ONLY (font-family, font-size, fill, stroke, etc.) directly on elements.
- Fonts: font-family="Arial, Helvetica, sans-serif" ONLY. Use font-weight="700" or "800" for hierarchy.
- Every word REAL, correctly spelled, on-topic, and legible. Body text >= 20px, card titles >= 26px, hero title 60-82px.
- Valid well-formed XML: every tag closed, every attribute double-quoted, all gradients/filters/clipPaths defined in <defs> BEFORE use, IDs unique (use prefix: g1, c1, f1, cp1, etc.).

ZONE LAYOUT — six fixed bands, top to bottom:
Canvas: 1200x1500. Outer padding: 64px. Inner x: 64..1136, inner y: 64..1436.

  Zone 1 — HEADER BAND        y 64  to 268   (204px tall)
  Zone 2 — HERO STAT/CALLOUT  y 288 to 428   (140px tall)  [20px gap]
  Zone 3 — MECHANISM DIAGRAM  y 448 to 788   (340px tall)  [20px gap]
  Zone 4 — FEATURE CARDS      y 808 to 1158  (350px tall)  [20px gap]
  Zone 5 — KEYWORD PILLS      y 1178 to 1248 (70px tall)   [20px gap]
  Zone 6 — FOOTER BAR         y 1268 to 1360 (92px tall)   [20px gap]

ABSOLUTE ZONE RULE: every element's top y >= zone start, bottom y (y + height) <= zone end.
NEVER let any element cross a zone boundary. NOTHING below y=1360.

ZONE CONTENT:

Zone 1 — HEADER BAND (y 64-268):
  - Small uppercase eyebrow category label (font-size 18px), then bold multi-line HERO TITLE (60-78px, 2 lines max), then a one-line hook sentence (font-size 22px).
  - Corner brand chip: ONLY if "Corner handle" is provided in the input. If provided, render a small rounded pill (rx=12, height=28px, padding 10px horizontal) in the top-right area (x ~ 980, y ~ 76). If NOT provided, draw NOTHING in that corner — no placeholder, no "@" symbol, nothing.

Zone 2 — HERO STAT or KEY IDEA CALLOUT (y 288-428):
  - If the topic has a real metric (latency %, x-faster, MB size, etc.): one BIG number (90-115px) in accent color + short caption (font-size 22px). The number and caption together must fit within y 288-428.
  - If NO real metric exists: a full-width callout rect (height ~90px, rx=14) containing bold key-insight text (font-size 26-30px, max 2 lines using tspan). Never invent a number.

Zone 3 — MECHANISM DIAGRAM (y 448-788):
  - 3-5 component boxes (rounded rects, height <= 110px each) with a drawn icon (48px) + name label (font-size 20px). Connect with arrow lines; label each arrow (font-size 15px, max 16 chars).
  - Lay out boxes horizontally or in an L-shape so they all stay within y 448-788. Leave >= 14px gap between boxes.

Zone 4 — FEATURE CARDS (y 808-1158):
  - EXACTLY 4 cards in a 2x2 grid (or 3 cards in a 1x3 row). NEVER more than 4 — cramming 5-6 cards here is the #1 overlap failure. Pick the 4 most important points and cut the rest.
  - Each card: rounded rect + drawn icon (44px, top-left of card interior) + bold title (font-size 24px, 1-2 lines) + caption (font-size 19px, 1-2 lines).
  - 2x2 sizing: each card ~552px wide x ~165px tall, 14px gap. Title baseline >= 40px below card top; caption starts >= 30px below the title's last line. Icon sits top-left, text starts to its right or below it — icon and text MUST NOT overlap.
  - Target card height 155-165px. Horizontal gap >= 14px. All card edges must fall within y 808-1158.
  - CLIP: define a clipPath for each card matching its inner bounds (card_x+10, card_y+10, card_w-20, card_h-20). Apply clip-path="url(#cpN)" on the inner content group so any overflow is hidden rather than colliding with neighbors.

Zone 5 — KEYWORD PILLS (y 1178-1248):
  - Row of 4-6 pills. Each pill: rounded rect (rx=18, height=36px) + centered text (font-size 16px). Max label 13 chars (abbreviate). Pill width = char_count*9 + 24px. Space pills 12px apart starting at x=64.
  - PILL CONTRAST (mandatory): fill each pill with the theme's accent at LOW opacity (~0.12) or the theme card fill, with a 1px accent stroke, and set the pill TEXT to the theme's dark heading color. NEVER fill a pill with a solid dark/near-black color — that hides its text. The label must always be clearly legible against the pill fill (light fill → dark text; if a pill is intentionally a solid accent, use white text). No black-on-black.

Zone 6 — FOOTER BAR (y 1268-1360):
  - Full-width accent rect (height 52px, rx=0 or rx=8). Short takeaway sentence + 2-3 hashtags inline. Font-size 18-20px. Text vertically centered: y_text = 1268 + 30 = 1298.

ICONS — draw them, never use logos:
Simple flat icons from SVG primitives (include at least 5 distinct icons):
- database: 3 stacked ellipses (rx=30, ry=10); server: rect + 2 horizontal lines + dot; cloud: 3 overlapping circles + flat base rect; lightning: zig-zag polygon; gear: circle + 8 small radiating rects; lock: rounded rect body + arc shackle; check: polyline tick; user: circle head + rounded-rect body; graph: rising polyline + dots; network: circles connected by lines; clock: circle + 2 line hands.
- Represent a branded tech (Redis, Postgres, Kafka, etc.) as an icon shape + its NAME as text. Never fake a real logo.

VISUAL STYLE — ${themeName} theme:
${themeStyle}

TEXT — no overlap, no overflow:
- SVG does NOT auto-wrap text. Split any text block that may exceed container width into multiple <tspan> elements, each with the same x as the parent <text> and dy="1.35em" for 2nd+ lines.
- Estimate line width: font-size(px) * 0.55 * char_count = width in px. A 440px column at 20px fits ~40 chars.
- Card text budget before placing: title (26px * 1-2 lines = 30-60px) + caption (19px * 1-2 lines = 24-46px) + icon (50px) + padding (top 16px + between 10px + bottom 16px) = target 146-198px. Size card accordingly.
- Minimum gap between any two sibling elements: 8px vertical, 10px horizontal.
- Arrow labels: position them midway along the arrow line, offset 12px above or below the line so they never overlap the line or adjacent cards. Keep >= 10px clear of every box; if the arrow is too short to fit the label with that clearance, shorten the label (<= 12 chars) or drop it. A label must never sit on top of a box or another label.
- NO element may overlap another element. If in doubt, reduce font size or trim text rather than allowing overlap.

HARD RULES:
- For EVERY element verify: x >= 64, x+width <= 1136, y >= zone_start, y+height <= zone_end.
- CONTRAST: every <text> must strongly contrast the fill DIRECTLY behind it — never dark text on a dark fill or light text on a light fill. This includes pills, chips, the footer bar and callout boxes. If a fill is dark, the text on it is light; if a fill is light, the text is dark.
- No invented statistics. Use the key-idea callout when a real metric is not obvious.
- Rich but not cluttered. Grid-aligned. Breathing whitespace between all elements.
- All <defs> content declared once, at the very top inside <defs>, with unique IDs.

Input: post topic, first paragraph, and optionally a corner handle.
Output: raw SVG only.

----- PASTE YOUR INPUTS BELOW (this block is the exact message the app sends Claude) -----
Topic: ${topic}

First paragraph: <paste your Step 2 post here>

${cornerHandleLine}`;
}

interface Step {
  id: string;
  title: string;
  hint: string;
  prompt: string;
  links?: { label: string; url: string }[];
}

function buildSteps(topic: string, postType: string, brandHandle: string, colorTheme: ColorTheme): Step[] {
  const t = topic.trim() || "<your topic>";
  const structure = POST_TYPE_STRUCTURE[postType] || `Style: ${postType}.`;
  // Step 4 has two paths, mirroring the real app:
  //  - SVG themes (everything except cartoon_doodle): Claude writes a precise,
  //    on-topic SVG infographic — readable text + real diagram. Pin-point.
  //  - cartoon_doodle: the only diffusion-rendered theme → FLUX/DALLE prompt.
  const handleLine = brandHandle.trim()
    ? `\nCorner handle to weave in subtly if natural: ${brandHandle.trim()}`
    : "";
  const isDiffusion = colorTheme === "cartoon_doodle";
  const svgStyle = THEME_SVG_STYLE[colorTheme] || THEME_SVG_STYLE.dark_tech!;
  const svgThemeName = COLOR_THEME_OPTIONS.find((o) => o.key === colorTheme)?.name || "Dark Tech";

  // Diffusion prompt (cartoon_doodle only).
  const themeBody = (THEME_IMAGE[colorTheme] || THEME_IMAGE.dark_tech).replace(/\{topic\}/g, t);
  const noText = "hand-drawn cartoon doodle sketchnote, thick ink outlines, no text, clean white background";

  const imageStep: Step = isDiffusion
    ? {
        id: "image",
        title: "Step 4 — Cover image prompt (cartoon)",
        hint: "Cartoon theme is AI-drawn — paste into a diffusion generator below. Text may garble.",
        prompt: `${themeBody}\n\n${noText}`,
        links: DIFFUSION_SITES,
      }
    : {
        id: "image",
        title: "Step 4 — Cover infographic (SVG)",
        hint: "Byte-identical to the app's API prompt. On claude.ai pick the Claude Opus model, replace <paste your Step 2 post here> with your post, send → it returns raw SVG. Save as .svg, then convert to PNG.",
        prompt: buildSvgInfographicPrompt(t, brandHandle, svgThemeName, svgStyle),
        links: SVG_SITES,
      };

  return [
    {
      id: "research",
      title: "Step 1 — Research the topic",
      hint: "Paste into claude.ai. Gives you grounded facts to feed Step 2.",
      prompt: `You are a senior software engineer researching a LinkedIn post.

Topic: "${t}"

Give me 6-8 concrete, recent, technically precise facts about this topic that a senior engineer would find non-obvious. For each fact include:
- the specific mechanism / number / version / tool name
- one sentence on why it matters in production
- the tradeoff or failure mode if there is one

Rules:
- Only real, verifiable facts. No invented numbers, benchmarks, company names, or identifiers.
- If you are not confident a number is real, say so instead of guessing.
- Plain list, no preamble.`,
    },
    {
      id: "caption",
      title: "Step 2 — Write the LinkedIn post",
      hint: "Paste this AND the research from Step 1 into the same claude.ai chat.",
      prompt: `You are a world-class LinkedIn ghostwriter for senior software engineers, EMs, and CTOs. Write ONE finished, publish-ready post from the research below.

Topic: "${t}"
POST TYPE (obey this structure exactly): ${structure}${handleLine}

LENGTH & SHAPE:
- 150-200 words. 4-5 short paragraphs (1-3 sentences each), separated by blank lines.
- Paragraph 1 is a hook: one concrete, specific fact framed as a sharp observation. It must stand alone as a "see more" teaser. Not a definition.
- Final line: a precise, opinionated question or reframe. Never "What do you think?" / "Thoughts?".

PRECISION & GROUNDING (most important):
- Every sentence carries a specific, falsifiable detail. Delete anything true of almost any tech topic.
- Use ONLY facts from the research. NEVER invent numbers, latencies, versions, company/product names, or internal identifiers. A grounded number-free sentence beats a fabricated statistic.

HARD RULES:
- Do not start with the word "I". No hashtags. No emojis. No backticks. No buzzwords (game-changer, leverage, unlock, seamless, robust, revolutionary). No AI filler (Moreover, Furthermore, In conclusion, It's worth noting).
- Bold only the single most important term/metric per paragraph with *single asterisks*. Never **double asterisks**.

Output the post text ONLY — no preamble, no title, no quotes.

RESEARCH:
<paste the facts from Step 1 here>`,
    },
    {
      id: "hashtags",
      title: "Step 3 — Hashtags",
      hint: "Paste into the same chat after the post is written.",
      prompt: `Given the LinkedIn post you just wrote, return exactly 5 hashtags as a plain list.
- 1-2 broad high-volume tags (e.g. #softwaredevelopment, #programming).
- 2-3 niche tags grounded in the post topic "${t}" (e.g. #systemdesign, #databases).
- Lowercase, start with #, no spaces, no vanity tags (#motivation, #hustle). No duplicates.`,
    },
    imageStep,
  ];
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = React.useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copy failed — select and copy manually");
    }
  };
  return (
    <Button variant="outline" size="sm" onClick={onCopy}>
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : label}
    </Button>
  );
}

export default function PromptsPage() {
  const [topic, setTopic] = React.useState("");
  const [postType, setPostType] = React.useState(POST_TYPES[0]);
  const [brandHandle, setBrandHandle] = React.useState("");
  const [colorTheme, setColorTheme] = React.useState<ColorTheme>("dark_tech");

  const ready = topic.trim().length >= 3;
  const steps = React.useMemo(
    () => (ready ? buildSteps(topic, postType, brandHandle, colorTheme) : []),
    [ready, topic, postType, brandHandle, colorTheme]
  );

  const allText = steps
    .map((s) => `### ${s.title}\n\n${s.prompt}`)
    .join("\n\n----------------------------------------\n\n");

  // ── Preview pane: paste the hand-made caption + hashtags + cover image and
  // see the exact LinkedIn feed card before posting (same component the app uses).
  const [pvCaption, setPvCaption] = React.useState("");
  const [pvHashtags, setPvHashtags] = React.useState("");
  const [pvImageUrl, setPvImageUrl] = React.useState<string | null>(null);
  const [pvImageFile, setPvImageFile] = React.useState<File | null>(null);
  const captionRef = React.useRef<HTMLTextAreaElement>(null);
  const [pvBusy, setPvBusy] = React.useState<"publish" | "schedule" | null>(null);
  const [scheduleMode, setScheduleMode] = React.useState(false);
  const [scheduledAt, setScheduledAt] = React.useState<Date | null>(null);

  // Split the hashtag box on whitespace/commas; normalize each to start with "#".
  const pvTags = React.useMemo(
    () =>
      pvHashtags
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => (t.startsWith("#") ? t : `#${t}`)),
    [pvHashtags]
  );

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (pvImageUrl) URL.revokeObjectURL(pvImageUrl);
    setPvImageUrl(URL.createObjectURL(file));
    setPvImageFile(file);
  };
  const clearImage = () => {
    if (pvImageUrl) URL.revokeObjectURL(pvImageUrl);
    setPvImageUrl(null);
    setPvImageFile(null);
  };
  // Revoke the object URL on unmount to avoid a leak.
  React.useEffect(() => () => { if (pvImageUrl) URL.revokeObjectURL(pvImageUrl); }, [pvImageUrl]);

  // Final post text = caption + hashtags (mirrors the app's review editor).
  const finalContent = () => {
    const tags = pvTags.join(" ");
    const body = pvCaption.trim();
    return tags ? `${body}\n\n${tags}` : body;
  };

  // Create a manual DRAFT (no AI/credit), attach the uploaded cover, return its id.
  const createDraftWithImage = async (): Promise<string> => {
    const post = await createManualPost({
      content: pvCaption,
      topic: topic.trim() || undefined,
      hashtags: pvTags,
      colorTheme,
      brandHandle: brandHandle.trim() || undefined,
    });
    if (pvImageFile) await uploadPostImage(post.id, pvImageFile);
    return post.id;
  };

  const handlePublish = async () => {
    if (!pvCaption.trim()) { toast.error("Add a caption first"); return; }
    setPvBusy("publish");
    try {
      const id = await createDraftWithImage();
      await publishPost(id, finalContent(), !!pvImageFile);
      toast.success("Published to LinkedIn");
    } catch (e) {
      toast.error("Publish failed", { description: getApiErrorMessage(e) });
    } finally {
      setPvBusy(null);
    }
  };

  // Clear the whole preview (caption, hashtags, image, schedule) — lets you
  // format + attach an image, discard it, and start fresh before publishing.
  const discardPreview = () => {
    if (pvImageUrl) URL.revokeObjectURL(pvImageUrl);
    setPvCaption("");
    setPvHashtags("");
    setPvImageUrl(null);
    setPvImageFile(null);
    setScheduleMode(false);
    setScheduledAt(null);
    toast.success("Preview cleared");
  };

  const handleSchedule = async () => {
    if (!pvCaption.trim()) { toast.error("Add a caption first"); return; }
    if (!scheduledAt) { toast.error("Pick a date and time"); return; }
    setPvBusy("schedule");
    try {
      const id = await createDraftWithImage();
      await schedulePost(id, scheduledAt.toISOString(), finalContent());
      toast.success("Scheduled");
      setScheduleMode(false);
    } catch (e) {
      toast.error("Schedule failed", { description: getApiErrorMessage(e) });
    } finally {
      setPvBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prompt Studio"
        description="Topic in → copy-paste prompts out. Run them yourself on claude.ai to hand-make a post + image — no credit used."
        icon={<Wand2 className="h-5 w-5" />}
        actions={
          <Button asChild variant="outline">
            <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">
              Open claude.ai
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="space-y-1.5">
            <Label htmlFor="p-topic">Topic</Label>
            <Input
              id="p-topic"
              placeholder="e.g., Indexing in databases"
              value={topic}
              onChange={(e) => setTopic(e.target.value.slice(0, 160))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Post type</Label>
            <div className="flex flex-wrap gap-2">
              {POST_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPostType(type)}
                  aria-pressed={postType === type}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    postType === type
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="p-handle">
              Corner handle <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="p-handle"
              placeholder="@yourname"
              value={brandHandle}
              onChange={(e) => setBrandHandle(e.target.value.slice(0, 50))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Image theme</Label>
            <p className="text-xs text-muted-foreground">Drives the Step 4 cover-image prompt — palette + look per theme.</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {COLOR_THEME_OPTIONS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setColorTheme(t.key as ColorTheme)}
                  aria-pressed={colorTheme === t.key}
                  title={t.note}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    colorTheme === t.key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <span
                    className="inline-block h-3 w-3 rounded-full border border-black/10"
                    style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.accent} 50%)` }}
                  />
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {!ready ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <ClipboardList className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Enter a topic to generate your step-by-step prompts.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Run the steps in order on claude.ai. Each builds on the previous one&apos;s output.
            </p>
            <CopyButton text={allText} label="Copy all steps" />
          </div>

          {steps.map((s) => (
            <Card key={s.id}>
              <CardContent className="space-y-2 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{s.title}</p>
                    <p className="text-xs text-muted-foreground">{s.hint}</p>
                  </div>
                  <CopyButton text={s.prompt} />
                </div>
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
                  {s.prompt}
                </pre>
                {s.links && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ImageIcon className="h-3.5 w-3.5" />
                      Generate at:
                    </span>
                    {s.links.map((l) => (
                      <Button key={l.url} asChild variant="outline" size="sm">
                        <a href={l.url} target="_blank" rel="noopener noreferrer">
                          {l.label}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── Preview: paste your finished caption + hashtags + cover image ── */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" />
            <p className="text-sm font-semibold text-foreground">Preview your post</p>
          </div>
          <p className="text-xs text-muted-foreground">
            Paste the caption (Step 2) and hashtags (Step 3), upload your cover image, and see the exact LinkedIn feed card — including the “…more” fold.
          </p>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Inputs */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="pv-caption">Caption</Label>
                <Textarea
                  id="pv-caption"
                  ref={captionRef}
                  placeholder="Paste the post text from Step 2…"
                  value={pvCaption}
                  onChange={(e) => setPvCaption(e.target.value)}
                  className="min-h-44 text-sm"
                />
                <p className="text-[11px] text-muted-foreground">
                  Pasted text has no formatting — hit <span className="font-medium text-foreground">Format</span> to break it into punchy LinkedIn paragraphs, or use the other AI tools.
                </p>
                <AiTextTools
                  value={pvCaption}
                  onChange={setPvCaption}
                  topic={topic}
                  textareaRef={captionRef}
                  disabled={pvBusy !== null}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pv-tags">Hashtags</Label>
                <Input
                  id="pv-tags"
                  placeholder="#systemdesign #api #backend"
                  value={pvHashtags}
                  onChange={(e) => setPvHashtags(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">Space or comma separated — the “#” is added for you.</p>
              </div>

              <div className="space-y-1.5">
                <Label>Cover image</Label>
                {pvImageUrl ? (
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={clearImage}>
                      <X className="h-3.5 w-3.5" />
                      Remove image
                    </Button>
                    <span className="text-xs text-muted-foreground">Image loaded.</span>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">
                    <Upload className="h-4 w-4" />
                    Upload the PNG from Step 4
                    <input type="file" accept={IMAGE_UPLOAD_ACCEPT} className="hidden" onChange={onPickImage} />
                  </label>
                )}
                <p className="text-xs text-muted-foreground">{IMAGE_UPLOAD_HINT}</p>
              </div>
            </div>

            {/* Live LinkedIn card */}
            <div className="flex justify-center lg:justify-start">
              <LinkedInPreview content={pvCaption} hashtags={pvTags} imageUrl={pvImageUrl} className="w-full" />
            </div>
          </div>

          {/* Publish / schedule straight to LinkedIn (needs a connected account). */}
          {scheduleMode && (
            <div className="space-y-1.5 rounded-lg border bg-muted/40 p-3">
              <Label className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Publish at
              </Label>
              <DateTimePicker
                value={scheduledAt}
                onChange={setScheduledAt}
                minDate={new Date(Date.now() + 60 * 1000)}
                disabled={pvBusy !== null}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            {!scheduleMode ? (
              <>
                <Button onClick={handlePublish} disabled={pvBusy !== null || !pvCaption.trim()}>
                  {pvBusy === "publish" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Publish now
                </Button>
                <Button variant="outline" onClick={() => setScheduleMode(true)} disabled={pvBusy !== null}>
                  <CalendarClock className="h-4 w-4" />
                  Schedule
                </Button>
              </>
            ) : (
              <>
                <Button onClick={handleSchedule} disabled={pvBusy !== null || !scheduledAt || !pvCaption.trim()}>
                  {pvBusy === "schedule" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />}
                  Confirm schedule
                </Button>
                <Button variant="ghost" onClick={() => setScheduleMode(false)} disabled={pvBusy !== null}>
                  Cancel
                </Button>
              </>
            )}
            <span className="text-xs text-muted-foreground">Posts to your connected LinkedIn account.</span>
            {(pvCaption.trim() || pvImageFile || pvHashtags.trim()) && (
              <Button
                variant="ghost"
                onClick={discardPreview}
                disabled={pvBusy !== null}
                className="ml-auto text-muted-foreground"
              >
                <X className="h-4 w-4" />
                Discard
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
