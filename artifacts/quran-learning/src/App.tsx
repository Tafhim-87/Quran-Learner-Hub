import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser, useAuth } from '@clerk/react';
import { useEffect, useRef } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// Pages
import LandingPage from "./pages/landing";
import DashboardPage from "./pages/dashboard";
import LessonsPage from "./pages/lessons";
import LessonShowPage from "./pages/lessons/show";
import QuizShowPage from "./pages/quiz/show";
import ProfilePage from "./pages/profile";
import AdminPage from "./pages/admin";
import AdminLessonFormPage from "./pages/admin/lesson-form";
import AdminQuizFormPage from "./pages/admin/quiz-form";
import { Shell } from "./components/layout/Shell";
import { useGetMe, getGetMeQueryKey, setAuthTokenGetter } from "@workspace/api-client-react";

const queryClient = new QueryClient();

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

function SignInPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background p-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background p-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function ClerkAuthTokenSetter() {
  const { getToken } = useAuth();

  useEffect(() => {
    setAuthTokenGetter(async () => {
      try {
        return await getToken();
      } catch {
        return null;
      }
    });
    return () => setAuthTokenGetter(null);
  }, [getToken]);

  return null;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function AdminRoute({ component: Component, ...rest }: any) {
  const { user } = useUser();
  const { data: me, isLoading } = useGetMe({ query: { enabled: !!user?.id, queryKey: getGetMeQueryKey() } });

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading admin details...</div>;
  if (!me || me.role !== "admin") return <Redirect to="/dashboard" />;

  return <Component {...rest} />;
}

function ProtectedRoute({ component: Component, ...rest }: any) {
  return (
    <>
      <Show when="signed-in">
        <Component {...rest} />
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={HomeRedirect} />
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />

      <Route path="/dashboard">
        <Shell><ProtectedRoute component={DashboardPage} /></Shell>
      </Route>
      <Route path="/lessons">
        <Shell><ProtectedRoute component={LessonsPage} /></Shell>
      </Route>
      <Route path="/lessons/:id">
        <Shell><ProtectedRoute component={LessonShowPage} /></Shell>
      </Route>
      <Route path="/quiz/:id">
        <Shell><ProtectedRoute component={QuizShowPage} /></Shell>
      </Route>
      <Route path="/profile">
        <Shell><ProtectedRoute component={ProfilePage} /></Shell>
      </Route>

      <Route path="/admin">
        <Shell><ProtectedRoute component={() => <AdminRoute component={AdminPage} />} /></Shell>
      </Route>
      <Route path="/admin/lessons/new">
        <Shell><ProtectedRoute component={() => <AdminRoute component={AdminLessonFormPage} />} /></Shell>
      </Route>
      <Route path="/admin/lessons/:id/edit">
        <Shell><ProtectedRoute component={() => <AdminRoute component={AdminLessonFormPage} />} /></Shell>
      </Route>
      <Route path="/admin/quizzes/new">
        <Shell><ProtectedRoute component={() => <AdminRoute component={AdminQuizFormPage} />} /></Shell>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkAuthTokenSetter />
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <AppRoutes />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
