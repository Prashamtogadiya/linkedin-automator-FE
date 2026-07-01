import {
  LayoutDashboard,
  Sparkles,
  CalendarClock,
  CalendarDays,
  History,
  Settings,
  Bot,
  GalleryHorizontalEnd,
  Wand2,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/generate", label: "Generate", icon: Sparkles },
  { href: "/carousel", label: "Carousel", icon: GalleryHorizontalEnd },
  { href: "/prompts", label: "Prompt Studio", icon: Wand2 },
  { href: "/autopilot", label: "Autopilot", icon: Bot },
  { href: "/ideas", label: "Idea Bank", icon: Lightbulb },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/queue", label: "Queue", icon: CalendarClock },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
