import { Link } from "wouter";
import { BookOpen, Award, Zap, Users, CheckCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  { icon: BookOpen, title: "Structured Lessons", desc: "Step-by-step curriculum from Arabic letters to advanced Tajweed rules" },
  { icon: Award, title: "Tajweed Rules", desc: "Color-coded Tajweed highlighting makes recitation rules visual and memorable" },
  { icon: Zap, title: "Interactive Learning", desc: "Click letters and vowels to hear and see their combined pronunciations" },
  { icon: Users, title: "Track Your Progress", desc: "Daily streaks, quiz scores, and completion tracking keep you motivated" },
];

const levels = [
  { name: "Beginner", items: ["Arabic Alphabet (Huruf)", "Vowel Marks (Harakat)", "Letter Connections"], color: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300" },
  { name: "Intermediate", items: ["Word Formation", "Basic Tajweed Rules", "Short Surahs"], color: "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300" },
  { name: "Advanced", items: ["Madd Rules", "Waqf and Ibtida", "Full Recitation Practice"], color: "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300" },
];

export default function LandingPage() {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="border-b border-border/50 sticky top-0 z-50 bg-background/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-bold font-arabic text-lg">ق</div>
            <span className="font-semibold text-foreground">Quran Learning</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm" data-testid="button-sign-in-nav">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm" data-testid="button-get-started-nav">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden py-20 sm:py-28 px-4">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 right-0 h-96 bg-gradient-to-b from-primary/5 to-transparent" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
          <div className="absolute top-20 left-10 text-6xl font-arabic text-primary/5 select-none">بسم الله</div>
        </div>

        <div className="max-w-4xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
            <span className="font-arabic">بِسْمِ اللّٰهِ</span>
            <span>In the name of Allah</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6 font-serif">
            Learn to Read the Quran
            <span className="block text-primary">Step by Step</span>
          </h1>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            A structured, beautiful learning journey from your first Arabic letter to confident Quran recitation with proper Tajweed.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/sign-up">
              <Button size="lg" className="gap-2 px-8" data-testid="button-start-journey">
                Begin Your Journey
                <ArrowRight size={18} />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button size="lg" variant="outline" data-testid="button-sign-in-hero">
                Sign In
              </Button>
            </Link>
          </div>

          {/* Arabic letters display */}
          <div className="mt-16 flex justify-center gap-3 flex-wrap">
            {["ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر"].map((letter, i) => (
              <div key={i} className="w-12 h-12 rounded-xl border border-border bg-card flex items-center justify-center font-arabic text-2xl text-foreground shadow-sm hover:border-primary/50 hover:bg-primary/5 transition-colors">
                {letter}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-card/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground font-serif mb-4">Everything You Need to Learn</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">A complete, guided Quran learning experience built with care for every student</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-card rounded-2xl p-6 border border-border hover:border-primary/30 hover:shadow-md transition-all">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <Icon size={20} className="text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Learning Path */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground font-serif mb-4">Your Learning Path</h2>
            <p className="text-muted-foreground">Structured curriculum designed for progressive learning</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {levels.map((level, i) => (
              <div key={level.name} className="relative">
                {i < levels.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-full w-8 h-0.5 bg-border z-10" />
                )}
                <div className="bg-card rounded-2xl p-6 border border-border">
                  <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 ${level.color}`}>
                    <span>{i + 1}</span>
                    <span>{level.name}</span>
                  </div>
                  <ul className="space-y-2">
                    {level.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle size={14} className="text-primary mt-0.5 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-primary text-primary-foreground">
        <div className="max-w-2xl mx-auto text-center">
          <div className="text-4xl font-arabic mb-6">اقرأ بِاسْمِ رَبِّكَ</div>
          <p className="text-sm mb-2 opacity-80">Read in the name of your Lord</p>
          <h2 className="text-2xl font-bold font-serif mb-4">Start Your Quran Journey Today</h2>
          <p className="opacity-80 mb-8">Join students who are learning to read the Quran with proper pronunciation and Tajweed rules.</p>
          <Link href="/sign-up">
            <Button size="lg" variant="secondary" className="gap-2" data-testid="button-cta-signup">
              Create Free Account
              <ArrowRight size={18} />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="py-8 px-4 border-t border-border text-center text-sm text-muted-foreground">
        <p>Quran Learning App — Built with love for every student of the Quran</p>
      </footer>
    </div>
  );
}
