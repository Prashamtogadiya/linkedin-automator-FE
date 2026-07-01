"use client";

import React from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  fetchIdeas,
  createIdea,
  updateIdea,
  deleteIdea,
  fetchSeries,
  createSeries,
  updateSeries,
  deleteSeries,
  getApiErrorMessage,
  type Idea,
  type IdeaStatus,
  type Series,
} from "@/lib/api";
import {
  Lightbulb,
  Plus,
  Trash2,
  Pencil,
  Archive,
  RotateCcw,
  Loader2,
  Layers,
  CalendarClock,
} from "lucide-react";

// UI order Mon→Sun mapped to JS day numbers (matches the Autopilot page).
const DAYS: { label: string; value: number }[] = [
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
  { label: "Sun", value: 0 },
];

// Radix Select forbids an empty-string item value, so "no series" gets a sentinel.
const NO_SERIES = "none";

const STATUS_FILTERS: { key: IdeaStatus | "all"; label: string }[] = [
  { key: "active", label: "Active" },
  { key: "used", label: "Used" },
  { key: "archived", label: "Archived" },
  { key: "all", label: "All" },
];

/** Small pill toggle row for picking weekdays. */
function DayToggles({
  value,
  onChange,
}: {
  value: number[];
  onChange: (days: number[]) => void;
}) {
  const toggle = (d: number) =>
    onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d]);
  return (
    <div className="flex flex-wrap gap-1.5">
      {DAYS.map((d) => (
        <button
          key={d.value}
          type="button"
          onClick={() => toggle(d.value)}
          aria-pressed={value.includes(d.value)}
          className={cn(
            "h-8 w-10 rounded-md border text-xs font-medium transition-colors",
            value.includes(d.value)
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:bg-accent"
          )}
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}

export default function IdeasPage() {
  const [ideas, setIdeas] = React.useState<Idea[]>([]);
  const [series, setSeries] = React.useState<Series[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<IdeaStatus | "all">("active");

  // Add-idea form state.
  const [newTitle, setNewTitle] = React.useState("");
  const [newNotes, setNewNotes] = React.useState("");
  const [newSeries, setNewSeries] = React.useState<string>("");
  const [adding, setAdding] = React.useState(false);

  // Add-series form state.
  const [seriesName, setSeriesName] = React.useState("");
  const [seriesDays, setSeriesDays] = React.useState<number[]>([]);
  const [addingSeries, setAddingSeries] = React.useState(false);

  const [editing, setEditing] = React.useState<Idea | null>(null);

  const seriesName_ = React.useCallback(
    (id: string | null) => series.find((s) => s.id === id)?.name ?? null,
    [series]
  );

  React.useEffect(() => {
    (async () => {
      try {
        const [i, s] = await Promise.all([fetchIdeas(), fetchSeries()]);
        setIdeas(i);
        setSeries(s);
      } catch (e) {
        toast.error("Could not load idea bank", { description: getApiErrorMessage(e) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const visibleIdeas = React.useMemo(
    () => (filter === "all" ? ideas : ideas.filter((i) => i.status === filter)),
    [ideas, filter]
  );

  // --- Idea actions ---
  const addIdea = async () => {
    const title = newTitle.trim();
    if (title.length < 3) {
      toast.error("Idea needs a title of at least 3 characters.");
      return;
    }
    setAdding(true);
    try {
      const created = await createIdea({
        title,
        notes: newNotes.trim() || undefined,
        series: newSeries || undefined,
      });
      setIdeas((prev) => [created, ...prev]);
      setNewTitle("");
      setNewNotes("");
      setNewSeries("");
      toast.success("Idea added");
    } catch (e) {
      toast.error("Could not add idea", { description: getApiErrorMessage(e) });
    } finally {
      setAdding(false);
    }
  };

  const patchIdea = async (id: string, updates: Partial<Idea>, ok: string) => {
    try {
      const updated = await updateIdea(id, updates);
      setIdeas((prev) => prev.map((i) => (i.id === id ? updated : i)));
      toast.success(ok);
    } catch (e) {
      toast.error("Update failed", { description: getApiErrorMessage(e) });
    }
  };

  const removeIdea = async (id: string) => {
    try {
      await deleteIdea(id);
      setIdeas((prev) => prev.filter((i) => i.id !== id));
      toast.success("Idea removed");
    } catch (e) {
      toast.error("Delete failed", { description: getApiErrorMessage(e) });
    }
  };

  // --- Series actions ---
  const addSeries = async () => {
    const name = seriesName.trim();
    if (!name) {
      toast.error("Series needs a name.");
      return;
    }
    setAddingSeries(true);
    try {
      const created = await createSeries({ name, daysOfWeek: seriesDays });
      setSeries((prev) => [created, ...prev]);
      setSeriesName("");
      setSeriesDays([]);
      toast.success("Series created");
    } catch (e) {
      toast.error("Could not create series", { description: getApiErrorMessage(e) });
    } finally {
      setAddingSeries(false);
    }
  };

  const patchSeries = async (id: string, updates: Partial<Series>) => {
    try {
      const updated = await updateSeries(id, updates);
      setSeries((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch (e) {
      toast.error("Update failed", { description: getApiErrorMessage(e) });
    }
  };

  const removeSeries = async (id: string) => {
    try {
      await deleteSeries(id);
      setSeries((prev) => prev.filter((s) => s.id !== id));
      // Ideas that were tagged to it become unassigned server-side.
      setIdeas((prev) => prev.map((i) => (i.series === id ? { ...i, series: null } : i)));
      toast.success("Series deleted");
    } catch (e) {
      toast.error("Delete failed", { description: getApiErrorMessage(e) });
    }
  };

  const activeCount = ideas.filter((i) => i.status === "active").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Idea Bank"
        description="A backlog of topics autopilot draws from before trending. Group them into series with their own weekly rhythm."
        icon={<Lightbulb className="h-5 w-5" />}
      />

      {/* Ideas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lightbulb className="h-4 w-4 text-primary" />
            Topic ideas
            {activeCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                {activeCount} active
              </span>
            )}
          </CardTitle>
          <CardDescription>
            Autopilot picks the highest-priority active idea (oldest first) each run, then marks it used.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Add idea */}
          <div className="space-y-3 rounded-lg border border-dashed p-4">
            <div className="space-y-1.5">
              <Label htmlFor="idea-title">New idea</Label>
              <Input
                id="idea-title"
                placeholder="e.g. Why Postgres connection pooling matters"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    addIdea();
                  }
                }}
                maxLength={500}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="idea-notes" className="text-xs text-muted-foreground">
                Notes / angle (optional — fed to the writer as a brief)
              </Label>
              <Textarea
                id="idea-notes"
                placeholder="Any specifics you want the post to cover."
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                rows={2}
                maxLength={2000}
              />
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="idea-series" className="text-xs text-muted-foreground">
                  Series (optional)
                </Label>
                <Select
                  value={newSeries || NO_SERIES}
                  onValueChange={(v) => setNewSeries(v === NO_SERIES ? "" : v)}
                >
                  <SelectTrigger id="idea-series" className="h-9 w-56">
                    <SelectValue placeholder="No series" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_SERIES}>No series</SelectItem>
                    {series.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={addIdea} disabled={adding} className="ml-auto">
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add idea
              </Button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                  filter === f.key
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-accent"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* List */}
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : visibleIdeas.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No ideas here yet. Add one above to build your backlog.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {visibleIdeas.map((idea) => (
                <li key={idea.id} className="flex items-start gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{idea.title}</span>
                      {idea.status === "used" && <Badge variant="PUBLISHED">used</Badge>}
                      {idea.status === "archived" && <Badge>archived</Badge>}
                      {seriesName_(idea.series) && (
                        <Badge variant="primary">
                          <Layers className="h-3 w-3" />
                          {seriesName_(idea.series)}
                        </Badge>
                      )}
                      {idea.usedCount > 0 && (
                        <span className="text-xs text-muted-foreground">
                          used {idea.usedCount}×
                        </span>
                      )}
                    </div>
                    {idea.notes && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{idea.notes}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Edit"
                      onClick={() => setEditing(idea)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {idea.status === "active" ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Archive"
                        onClick={() => patchIdea(idea.id, { status: "archived" }, "Idea archived")}
                      >
                        <Archive className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Move back to active"
                        onClick={() => patchIdea(idea.id, { status: "active" }, "Idea reactivated")}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Delete"
                      onClick={() => removeIdea(idea.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Series */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Layers className="h-4 w-4 text-primary" />
            Recurring series
          </CardTitle>
          <CardDescription>
            Group ideas under a theme. On a series&apos; scheduled weekdays, autopilot prefers that
            series&apos; ideas. Leave days empty for no preference.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Add series */}
          <div className="space-y-3 rounded-lg border border-dashed p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1 space-y-1.5">
                <Label htmlFor="series-name">New series</Label>
                <Input
                  id="series-name"
                  placeholder="e.g. Postgres tips"
                  value={seriesName}
                  onChange={(e) => setSeriesName(e.target.value)}
                  maxLength={80}
                />
              </div>
              <Button onClick={addSeries} disabled={addingSeries}>
                {addingSeries ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Create series
              </Button>
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarClock className="h-3.5 w-3.5" />
                Preferred days (optional)
              </Label>
              <DayToggles value={seriesDays} onChange={setSeriesDays} />
            </div>
          </div>

          {/* List */}
          {loading ? (
            <Skeleton className="h-16 w-full" />
          ) : series.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No series yet. Create one to give a topic theme its own weekly rhythm.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {series.map((s) => {
                const count = ideas.filter((i) => i.series === s.id).length;
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{s.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {count} idea{count === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <DayToggles
                          value={s.daysOfWeek}
                          onChange={(days) => patchSeries(s.id, { daysOfWeek: days })}
                        />
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <Switch
                          checked={s.active}
                          onCheckedChange={(v) => patchSeries(s.id, { active: v })}
                        />
                        <span className="text-xs text-muted-foreground">
                          {s.active ? "Active" : "Paused"}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Delete series"
                        onClick={() => removeSeries(s.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <EditIdeaDialog
        idea={editing}
        series={series}
        onClose={() => setEditing(null)}
        onSave={async (updates) => {
          if (!editing) return;
          await patchIdea(editing.id, updates, "Idea updated");
          setEditing(null);
        }}
      />
    </div>
  );
}

/** Edit dialog for a single idea (title / notes / series / priority). */
function EditIdeaDialog({
  idea,
  series,
  onClose,
  onSave,
}: {
  idea: Idea | null;
  series: Series[];
  onClose: () => void;
  onSave: (updates: Partial<Idea>) => Promise<void>;
}) {
  const [title, setTitle] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [seriesId, setSeriesId] = React.useState("");
  const [priority, setPriority] = React.useState(0);
  const [saving, setSaving] = React.useState(false);

  // Sync local form when a new idea is opened.
  React.useEffect(() => {
    if (idea) {
      setTitle(idea.title);
      setNotes(idea.notes);
      setSeriesId(idea.series ?? "");
      setPriority(idea.priority);
    }
  }, [idea]);

  const save = async () => {
    if (title.trim().length < 3) {
      toast.error("Title must be at least 3 characters.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        notes: notes.trim(),
        series: seriesId || null,
        priority,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!idea} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit idea</DialogTitle>
          <DialogDescription>Refine the topic, its brief, series, and priority.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-notes">Notes / angle</Label>
            <Textarea
              id="edit-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              maxLength={2000}
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-series">Series</Label>
              <Select
                value={seriesId || NO_SERIES}
                onValueChange={(v) => setSeriesId(v === NO_SERIES ? "" : v)}
              >
                <SelectTrigger id="edit-series" className="h-9 w-56">
                  <SelectValue placeholder="No series" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_SERIES}>No series</SelectItem>
                  {series.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-priority">Priority</Label>
              <Input
                id="edit-priority"
                type="number"
                min={-100}
                max={100}
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="w-24"
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
