
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Brain,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  Moon,
  ShieldCheck,
  Sparkles,
  Apple,
  Dumbbell,
  FileText,
  MessageCircle,
  MapPin,
  ShoppingBag,
  Siren,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { GlassPanel } from "@/components/glass-panel";
import { Button } from "@/components/ui/button";
import { VitalsSummary } from "@/components/dashboard/vitals-summary";
import { RiskCards } from "@/components/dashboard/risk-cards";
import { Recommendations } from "@/components/dashboard/recommendations";
import { useAuth } from "@/lib/auth";
import { useHealthStore } from "@/lib/health-store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Overview | LifeGuard AI" },
      {
        name: "description",
        content:
          "Your unified health overview, risk analysis, contributing factors and preventive guidance.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const SERVICES = [
  {
    to: "/assessment",
    title: "Health Assessment",
    description: "Update your health details and run your assessment.",
    icon: ClipboardList,
  },
  {
    to: "/reports",
    title: "Medical Reports",
    description: "Upload and review your medical reports.",
    icon: FileText,
  },
  {
    to: "/assistant",
    title: "AI Health Assistant",
    description: "Ask questions about health and prevention.",
    icon: MessageCircle,
  },
  {
    to: "/nearby",
    title: "Healthcare Services",
    description: "Explore nearby healthcare facilities.",
    icon: MapPin,
  },
  {
    to: "/shop",
    title: "Healthcare Store",
    description: "Explore available healthcare products.",
    icon: ShoppingBag,
  },
  {
    to: "/emergency",
    title: "Emergency Assistance",
    description: "Access emergency information and contacts.",
    icon: Siren,
  },
];

function Dashboard() {
  const { user } = useAuth();
  const { profile, result } = useHealthStore();

  const displayName =
    profile?.name?.trim() || user?.name?.trim() || "there";

  return (
    <AppShell
      title={`Welcome back, ${displayName}`}
      description="Your health, insights and preventive guidance — all in one place."
      actions={
        <Link to="/assessment">
          <Button className="rounded-full bg-brand text-primary-foreground shadow-md hover:opacity-90">
            <ClipboardList className="size-4" />
            {result ? "Update assessment" : "Start assessment"}
          </Button>
        </Link>
      }
    >
      <div className="space-y-10">
        {!result ? (
          <GlassPanel className="relative overflow-hidden p-6 sm:p-10">
            <div className="absolute -right-8 -top-8 size-40 rounded-full bg-primary/10 blur-3xl" />

            <div className="relative max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm text-primary">
                <HeartPulse className="size-4" />
                Your health journey
              </span>

              <h2 className="text-3xl font-bold sm:text-4xl">
                Understand your health. Take your next step.
              </h2>

              <p className="leading-relaxed text-muted-foreground">
                Complete your health assessment to view your health summary,
                risk analysis, contributing profile factors and preventive
                recommendations.
              </p>

              <Link to="/assessment" className="inline-flex">
                <Button className="rounded-xl bg-brand px-6 text-primary-foreground hover:opacity-90">
                  Begin assessment
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
            </div>
          </GlassPanel>
        ) : (
          <>
            {/* HEALTH SUMMARY */}
            <section className="space-y-4">
              <SectionHeading
                icon={<HeartPulse className="size-5" />}
                eyebrow="YOUR HEALTH"
                title="Health Summary"
                description="A snapshot of your current saved assessment."
              />

              <VitalsSummary result={result} />
            </section>

            {/* RISK ANALYSIS */}
            <section className="space-y-4">
              <SectionHeading
                icon={<ShieldCheck className="size-5" />}
                eyebrow="UNDERSTAND YOUR RESULTS"
                title="Risk Analysis"
                description="Review the risk indicators calculated by the current health analysis engine."
              />

              <RiskCards result={result} />

              <GlassPanel className="p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Brain className="size-5" />
                  </span>

                  <div className="space-y-2">
                    <h3 className="font-bold">Understanding your risk scores</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      These domain scores summarize the current analysis.
                      They are not interchangeable with the individual
                      heart disease, diabetes, stroke or kidney disease
                      model predictions.
                    </p>
                  </div>
                </div>
              </GlassPanel>
            </section>

            {/* EXPLAINABILITY */}
            <section className="space-y-4">
              <SectionHeading
                icon={<Brain className="size-5" />}
                eyebrow="YOUR HEALTH INFORMATION"
                title="Explainability"
                description="Review the profile information available to the assessment."
              />

              <GlassPanel className="p-5 sm:p-6">
                {profile ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <FactorCard
                        label="Age"
                        value={`${profile.age} years`}
                      />

                      <FactorCard
                        label="Body mass index"
                        value={`${result.bmi} · ${result.bmiLabel}`}
                      />

                      <FactorCard
                        label="Sleep duration"
                        value={`${profile.sleepHours} hours per night`}
                      />

                      <FactorCard
                        label="Activity level"
                        value={profile.activityLevel}
                      />

                      <FactorCard
                        label="Medical history"
                        value={
                          profile.medicalHistory?.length
                            ? profile.medicalHistory.join(", ")
                            : "None reported"
                        }
                      />

                      <FactorCard
                        label="Symptoms"
                        value={profile.symptoms?.trim() || "None reported"}
                      />
                    </div>

                    <div className="mt-5 flex items-start gap-2 rounded-xl bg-muted/50 p-4">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        These are profile details, not verified explanations
                        of why a model produced a prediction. Model-specific
                        contributing factors should be shown only when the
                        backend supplies that information.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Profile details are unavailable. Update your assessment
                    to review your saved health information.
                  </p>
                )}
              </GlassPanel>
            </section>

            {/* PREVENTION PLAN */}
            <section className="space-y-4">
              <SectionHeading
                icon={<Sparkles className="size-5" />}
                eyebrow="SMALL STEPS MATTER"
                title="Your Prevention Plan"
                description="Review your assessment recommendations and practical everyday health habits."
              />

              <Recommendations result={result} />

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <GuidanceCard
                  icon={<Apple className="size-5" />}
                  title="Nutrition"
                  description="Aim for balanced meals with vegetables, fruits, whole grains and appropriate protein sources."
                />

                <GuidanceCard
                  icon={<Dumbbell className="size-5" />}
                  title="Movement"
                  description="Build a regular activity routine suited to your fitness level and medical needs."
                />

                <GuidanceCard
                  icon={<Moon className="size-5" />}
                  title="Sleep"
                  description="Keep a consistent sleep schedule and aim for sufficient rest."
                />

                <GuidanceCard
                  icon={<CalendarCheck className="size-5" />}
                  title="Preventive care"
                  description="Discuss suitable screening tests and follow-up with a healthcare professional."
                />
              </div>

              <GlassPanel className="p-5 sm:p-6">
                <h3 className="font-bold">Your next step</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Start with a manageable change and review your health
                  information regularly. Seek professional advice for
                  concerning symptoms, abnormal results or individual
                  screening decisions.
                </p>
              </GlassPanel>
            </section>
          </>
        )}

        {/* OTHER SERVICES */}
        <section className="space-y-4">
          <SectionHeading
            icon={<Sparkles className="size-5" />}
            eyebrow="EXPLORE LIFEGUARD AI"
            title="Other Health Services"
            description="Access the other tools available in your application."
          />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {SERVICES.map((service) => {
              const Icon = service.icon;

              return (
                <Link key={service.to} to={service.to}>
                  <GlassPanel
                    className="group h-full p-5 transition-colors hover:border-primary/40"
                    interactive
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-5" />
                      </span>

                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                    </div>

                    <h3 className="mt-4 font-bold">{service.title}</h3>

                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {service.description}
                    </p>
                  </GlassPanel>
                </Link>
              );
            })}
          </div>
        </section>

        <p className="text-xs leading-relaxed text-muted-foreground">
          LifeGuard AI provides educational screening support. Its scores and
          recommendations are not a confirmed medical diagnosis.
        </p>
      </div>
    </AppShell>
  );
}

function SectionHeading({
  icon,
  eyebrow,
  title,
  description,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </span>

      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
          {eyebrow}
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

function FactorCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border/60 bg-background/50 p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 break-words text-sm font-semibold capitalize">
        {value}
      </p>
    </div>
  );
}

function GuidanceCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <GlassPanel className="h-full p-5">
      <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </span>

      <h3 className="mt-4 font-bold">{title}</h3>

      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
    </GlassPanel>
  );
}
