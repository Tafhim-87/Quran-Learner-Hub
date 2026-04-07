import { useState } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { useGetLesson, useCreateLesson, useUpdateLesson, getGetLessonsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const emptyContent = () => ({
  contentType: "text" as const,
  arabic: "",
  transliteration: "",
  translation: "",
  orderIndex: 0,
  tajweedColor: "",
  metadata: "",
  audioUrl: "",
});

export default function AdminLessonFormPage() {
  const [, editParams] = useRoute("/admin/lessons/:id/edit");
  const isEdit = !!editParams?.id;
  const lessonId = isEdit ? Number(editParams?.id) : null;
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: existing, isLoading } = useGetLesson(lessonId!, { query: { enabled: !!lessonId, queryKey: ["getLesson", lessonId] } });

  const [form, setForm] = useState({
    title: existing?.title ?? "",
    description: existing?.description ?? "",
    level: existing?.level ?? "beginner",
    category: existing?.category ?? "alphabet",
    orderIndex: existing?.orderIndex ?? 1,
    estimatedMinutes: existing?.estimatedMinutes ?? 20,
    isPublished: existing?.isPublished ?? false,
  });

  const [contents, setContents] = useState<ReturnType<typeof emptyContent>[]>(
    existing?.contents?.map((c) => ({
      contentType: c.contentType as any,
      arabic: c.arabic ?? "",
      transliteration: c.transliteration ?? "",
      translation: c.translation ?? "",
      orderIndex: c.orderIndex,
      tajweedColor: c.tajweedColor ?? "",
      metadata: c.metadata ?? "",
      audioUrl: c.audioUrl ?? "",
    })) ?? []
  );

  const createLesson = useCreateLesson();
  const updateLesson = useUpdateLesson();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit && lessonId) {
      updateLesson.mutate({ id: lessonId, data: form }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetLessonsQueryKey() });
          toast({ title: "Lesson updated!" });
          setLocation("/admin");
        },
      });
    } else {
      createLesson.mutate({
        data: {
          ...form,
          contents: contents.map((c, i) => ({ ...c, orderIndex: i + 1 })),
        },
      }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetLessonsQueryKey() });
          toast({ title: "Lesson created!" });
          setLocation("/admin");
        },
      });
    }
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-64 rounded-2xl" /></div>;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <Link href="/admin">
        <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors" data-testid="button-back-admin">
          <ArrowLeft size={16} /> Back to Admin
        </button>
      </Link>

      <h1 className="text-2xl font-bold text-foreground font-serif mb-6">{isEdit ? "Edit Lesson" : "New Lesson"}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
          <h2 className="font-semibold text-foreground">Lesson Details</h2>

          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required data-testid="input-lesson-title" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required data-testid="input-lesson-description" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Level</Label>
              <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v as any })}>
                <SelectTrigger data-testid="select-level"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Input id="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} data-testid="input-lesson-category" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="order">Order Index</Label>
              <Input id="order" type="number" value={form.orderIndex} onChange={(e) => setForm({ ...form, orderIndex: Number(e.target.value) })} data-testid="input-lesson-order" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration">Estimated Minutes</Label>
              <Input id="duration" type="number" value={form.estimatedMinutes} onChange={(e) => setForm({ ...form, estimatedMinutes: Number(e.target.value) })} data-testid="input-lesson-duration" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch checked={form.isPublished} onCheckedChange={(v) => setForm({ ...form, isPublished: v })} id="published" data-testid="switch-published" />
            <Label htmlFor="published">Published</Label>
          </div>
        </div>

        {/* Contents */}
        {!isEdit && (
          <div className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-foreground">Content Items</h2>
              <Button type="button" size="sm" variant="outline" onClick={() => setContents([...contents, emptyContent()])} className="gap-2" data-testid="button-add-content">
                <Plus size={14} /> Add Content
              </Button>
            </div>

            <div className="space-y-4">
              {contents.map((c, i) => (
                <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-3" data-testid={`content-item-${i}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">Item {i + 1}</span>
                    <button type="button" onClick={() => setContents(contents.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive" data-testid={`button-remove-content-${i}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Type</Label>
                      <Select value={c.contentType} onValueChange={(v) => { const nc = [...contents]; nc[i] = { ...nc[i], contentType: v as any }; setContents(nc); }}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="letter">Letter</SelectItem>
                          <SelectItem value="harakat">Harakat</SelectItem>
                          <SelectItem value="tajweed">Tajweed</SelectItem>
                          <SelectItem value="pronunciation">Pronunciation</SelectItem>
                          <SelectItem value="text">Text</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Arabic</Label>
                      <Input className="font-arabic" value={c.arabic} onChange={(e) => { const nc = [...contents]; nc[i] = { ...nc[i], arabic: e.target.value }; setContents(nc); }} placeholder="Arabic text" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Transliteration</Label>
                      <Input value={c.transliteration} onChange={(e) => { const nc = [...contents]; nc[i] = { ...nc[i], transliteration: e.target.value }; setContents(nc); }} placeholder="e.g., Alif" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Translation/Notes</Label>
                      <Input value={c.translation} onChange={(e) => { const nc = [...contents]; nc[i] = { ...nc[i], translation: e.target.value }; setContents(nc); }} placeholder="Meaning or notes" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Tajweed Color</Label>
                      <div className="flex gap-2 items-center">
                        <Input type="color" className="w-10 h-9 p-1 cursor-pointer" value={c.tajweedColor || "#22c55e"} onChange={(e) => { const nc = [...contents]; nc[i] = { ...nc[i], tajweedColor: e.target.value }; setContents(nc); }} />
                        <Input value={c.tajweedColor} onChange={(e) => { const nc = [...contents]; nc[i] = { ...nc[i], tajweedColor: e.target.value }; setContents(nc); }} placeholder="#hex" className="flex-1" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Audio URL</Label>
                      <Input value={c.audioUrl} onChange={(e) => { const nc = [...contents]; nc[i] = { ...nc[i], audioUrl: e.target.value }; setContents(nc); }} placeholder="https://..." />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={createLesson.isPending || updateLesson.isPending} data-testid="button-save-lesson">
            {createLesson.isPending || updateLesson.isPending ? "Saving..." : isEdit ? "Update Lesson" : "Create Lesson"}
          </Button>
          <Link href="/admin">
            <Button type="button" variant="outline" data-testid="button-cancel-lesson">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
