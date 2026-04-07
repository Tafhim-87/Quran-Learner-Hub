import { useState } from "react";
import { Link } from "wouter";
import {
  useGetLessons,
  useGetAllStudents,
  useDeleteLesson,
  useGetQuizzes,
  useDeleteQuiz,
  getGetLessonsQueryKey,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Edit, Users, BookOpen, ClipboardList, Clock, CheckCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function AdminPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: lessons, isLoading: lessonsLoading } = useGetLessons({});
  const { data: students, isLoading: studentsLoading } = useGetAllStudents();
  const { data: quizzes, isLoading: quizzesLoading } = useGetQuizzes({});
  const deleteLesson = useDeleteLesson();
  const deleteQuiz = useDeleteQuiz();

  const handleDeleteLesson = (id: number) => {
    if (!confirm("Delete this lesson?")) return;
    deleteLesson.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetLessonsQueryKey() });
        toast({ title: "Lesson deleted" });
      },
    });
  };

  const handleDeleteQuiz = (id: number) => {
    if (!confirm("Delete this quiz?")) return;
    deleteQuiz.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: ["getQuizzes"] });
        toast({ title: "Quiz deleted" });
      },
    });
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-serif">Admin Panel</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage lessons, quizzes, and students</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-card rounded-2xl p-5 border border-border text-center">
          <div className="text-3xl font-bold text-foreground">{lessons?.length ?? 0}</div>
          <div className="text-sm text-muted-foreground mt-1">Total Lessons</div>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border text-center">
          <div className="text-3xl font-bold text-foreground">{students?.length ?? 0}</div>
          <div className="text-sm text-muted-foreground mt-1">Students</div>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border text-center">
          <div className="text-3xl font-bold text-foreground">{quizzes?.length ?? 0}</div>
          <div className="text-sm text-muted-foreground mt-1">Quizzes</div>
        </div>
      </div>

      <Tabs defaultValue="lessons">
        <TabsList className="mb-6">
          <TabsTrigger value="lessons" className="gap-2" data-testid="tab-lessons"><BookOpen size={14} /> Lessons</TabsTrigger>
          <TabsTrigger value="quizzes" className="gap-2" data-testid="tab-quizzes"><ClipboardList size={14} /> Quizzes</TabsTrigger>
          <TabsTrigger value="students" className="gap-2" data-testid="tab-students"><Users size={14} /> Students</TabsTrigger>
        </TabsList>

        <TabsContent value="lessons">
          <div className="flex justify-end mb-4">
            <Link href="/admin/lessons/new">
              <Button className="gap-2" data-testid="button-new-lesson">
                <Plus size={16} /> New Lesson
              </Button>
            </Link>
          </div>
          {lessonsLoading ? <Skeleton className="h-64 rounded-2xl" /> : (
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Est. Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lessons?.map((lesson) => (
                    <TableRow key={lesson.id} data-testid={`admin-lesson-row-${lesson.id}`}>
                      <TableCell className="font-medium">{lesson.title}</TableCell>
                      <TableCell>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${
                          lesson.level === "beginner" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300" :
                          lesson.level === "intermediate" ? "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300" :
                          "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300"
                        }`}>{lesson.level}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{lesson.category}</TableCell>
                      <TableCell className="text-muted-foreground">
                        <div className="flex items-center gap-1"><Clock size={12} />{lesson.estimatedMinutes}m</div>
                      </TableCell>
                      <TableCell>
                        {lesson.isPublished
                          ? <span className="flex items-center gap-1 text-xs text-primary"><CheckCircle size={12} /> Published</span>
                          : <span className="text-xs text-muted-foreground">Draft</span>}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/admin/lessons/${lesson.id}/edit`}>
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0" data-testid={`button-edit-lesson-${lesson.id}`}>
                              <Edit size={14} />
                            </Button>
                          </Link>
                          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 hover:text-destructive" onClick={() => handleDeleteLesson(lesson.id)} data-testid={`button-delete-lesson-${lesson.id}`}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="quizzes">
          <div className="flex justify-end mb-4">
            <Link href="/admin/quizzes/new">
              <Button className="gap-2" data-testid="button-new-quiz">
                <Plus size={16} /> New Quiz
              </Button>
            </Link>
          </div>
          {quizzesLoading ? <Skeleton className="h-64 rounded-2xl" /> : (
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Lesson ID</TableHead>
                    <TableHead>Questions</TableHead>
                    <TableHead>Time Limit</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quizzes?.map((quiz) => (
                    <TableRow key={quiz.id} data-testid={`admin-quiz-row-${quiz.id}`}>
                      <TableCell className="font-medium">{quiz.title}</TableCell>
                      <TableCell className="text-muted-foreground">{quiz.lessonId}</TableCell>
                      <TableCell className="text-muted-foreground">{quiz.questionCount}</TableCell>
                      <TableCell className="text-muted-foreground">{quiz.timeLimit ? `${quiz.timeLimit}s` : "None"}</TableCell>
                      <TableCell className="text-muted-foreground">{format(new Date(quiz.createdAt), "MMM d, yyyy")}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0 hover:text-destructive" onClick={() => handleDeleteQuiz(quiz.id)} data-testid={`button-delete-quiz-${quiz.id}`}>
                          <Trash2 size={14} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="students">
          {studentsLoading ? <Skeleton className="h-64 rounded-2xl" /> : (
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Lessons Completed</TableHead>
                    <TableHead>Avg Score</TableHead>
                    <TableHead>Streak</TableHead>
                    <TableHead>Last Active</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students?.map((student) => (
                    <TableRow key={student.userId} data-testid={`admin-student-row-${student.userId}`}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{student.displayName}</div>
                          <div className="text-xs text-muted-foreground">{student.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>{student.lessonsCompleted}</TableCell>
                      <TableCell>{student.averageScore}%</TableCell>
                      <TableCell>{student.currentStreak}d</TableCell>
                      <TableCell className="text-muted-foreground">
                        {student.lastActivityAt ? format(new Date(student.lastActivityAt), "MMM d, yyyy") : "Never"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
