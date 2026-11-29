
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  HeartPulse,
  Droplets,
  Brain,
  Activity,
  ShieldCheck,
  Moon,
  Dumbbell,
  Utensils,
  ArrowLeft,
  AlertTriangle,
  ClipboardList,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { GlassPanel } from "@/components/glass-panel";
import { useHealthStore } from "@/lib/health-store";

export const Route = createFileRoute("/overview")({
  head: () => ({
    meta: [
      { title: "Health Overview — LifeGuard AI" },
      {
        name: "description",
        content: "Your personal health assessment overview.",
      },
    ],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  const { profile, result, ready } = useHealthStore();

  if (!ready) {
    return (
      <AppShell title="Health Overview">
        <GlassPanel className="p-8 text-center">
          Loading your health information...
        </GlassPanel>
      </AppShell>
    );
  }

  if (!profile || !result) {
    return (
      <AppShell
        title="Health Overview"
        description="Your personal health summary."
      >
        <GlassPanel className="p-8 text-center">
          <ClipboardList className="mx-auto size-12 text-muted-foreground" />
          <h2 className="mt-4 text-xl font-bold">
            No Assessment Available
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Complete your health assessment to view your predictions,
            risk analysis and personalized recommendations.
          </p>
          <Link
            to="/assessment"
            className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 font-medium text-primary-foreground"
          >
            Start Health Assessment
          </Link>
        </GlassPanel>
      </AppShell>
    );
  }

  const predictions = result.diseasePredictions;

  const bmiLabel =
    result.bmiLabel ||
    (result.bmi < 18.5
      ? "Underweight"
      : result.bmi < 25
        ? "Normal range"
        : result.bmi < 30
          ? "Overweight"
          : "Obesity range");

  const predictionCards = predictions
    ? [
        {
          title: "Heart Disease",
          icon: HeartPulse,
          data: predictions.heart,
          positive: Number(predictions.heart.prediction) === 1,
        },
        {
          title: "Diabetes",
          icon: Droplets,
          data: predictions.diabetes,
          positive: Number(predictions.diabetes.prediction) === 1,
        },
        {
          title: "Stroke",
          icon: Brain,
          data: predictions.stroke,
          positive: Number(predictions.stroke.prediction) === 1,
        },
        {
          title: "Kidney Disease",
          icon: Activity,
          data: predictions.kidney,
          positive: Number(predictions.kidney.prediction) === 0,
        },
      ]
    : [];

  return (
    <AppShell
      title="Health Overview"
      description="Your health screening results and preventive health guidance."
    >
      <div className="space-y-6">

        {/* REPORT HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">
              Your Health Report
            </h2>
            <p className="text-sm text-muted-foreground">
              Assessment completed on{" "}
              {new Date(result.createdAt).toLocaleDateString()}
            </p>
          </div>

          <Link
            to="/assessment"
            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
          >
            <ArrowLeft className="size-4" />
            New Assessment
          </Link>
        </div>

        {/* PROFILE SUMMARY */}
        <GlassPanel className="p-6">
          <h2 className="mb-4 text-lg font-bold">
            Personal Health Information
          </h2>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <InfoItem label="Name" value={profile.name || "User"} />
            <InfoItem label="Age" value={`${profile.age} years`} />
            <InfoItem label="Height" value={`${profile.heightCm} cm`} />
            <InfoItem label="Weight" value={`${profile.weightKg} kg`} />
          </div>
        </GlassPanel>

        {/* HEALTH SUMMARY */}
        <GlassPanel className="p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-7 text-primary" />
            <h2 className="text-xl font-bold">
              Overall Health Summary
            </h2>
          </div>

          <p className="mt-4 leading-7 text-muted-foreground">
            {result.summary}
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <MetricCard
              title="BMI"
              value={result.bmi.toFixed(1)}
              subtitle={bmiLabel}
            />
            <MetricCard
              title="Vitality Score"
              value={`${result.vitalityScore}/100`}
              subtitle="Overall wellness indicator"
            />
            <MetricCard
              title="Sleep"
              value={`${profile.sleepHours} hrs`}
              subtitle="Daily sleep duration"
            />
          </div>
        </GlassPanel>

        {/* FOUR DISEASE PREDICTIONS */}
        <GlassPanel className="p-6">
          <h2 className="text-xl font-bold">
            AI Disease Prediction Results
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Results returned by your four prediction models.
          </p>

          {!predictions ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Disease prediction results were not saved with this assessment.
              Please complete a new assessment.
            </p>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {predictionCards.map((item) => {
                const Icon = item.icon;
                const percentage =
                  "risk_percentage" in item.data
                    ? item.data.risk_percentage
                    : undefined;
                const level =
                  "risk_level" in item.data
                    ? item.data.risk_level
                    : undefined;

                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-border/70 bg-card p-5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-5" />
                      </div>
                      <h3 className="font-semibold">
                        {item.title}
                      </h3>
                    </div>

                    <p
                      className={`mt-4 text-lg font-bold ${
                        item.positive
                          ? "text-destructive"
                          : "text-emerald-600"
                      }`}
                    >
                      {item.positive
                        ? "Positive — Risk Detected"
                        : "Negative — No Risk Detected"}
                    </p>

                    {typeof percentage === "number" && (
                      <p className="mt-3 text-sm text-muted-foreground">
                        Estimated risk:{" "}
                        <strong className="text-foreground">
                          {percentage.toFixed(2)}%
                        </strong>
                      </p>
                    )}

                    {level && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        Risk level:{" "}
                        <strong className="text-foreground">
                          {level}
                        </strong>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </GlassPanel>

        {/* RISK ANALYSIS */}
        <GlassPanel className="p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="size-6 text-primary" />
            <h2 className="text-xl font-bold">
              Health Risk Analysis
            </h2>
          </div>

          {result.risks.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No additional risk indicators are available.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {result.risks.map((risk) => (
                <div
                  key={risk.id}
                  className="rounded-xl border border-border p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-semibold">
                      {risk.label}
                    </h3>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                      {risk.level} risk
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-muted-foreground">
                    Risk indicator score: {risk.score}
                  </p>

                  {risk.drivers?.length > 0 && (
                    <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-muted-foreground">
                      {risk.drivers.map((driver, index) => (
                        <li key={index}>{driver}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassPanel>

        {/* RECOMMENDATIONS */}
        <GlassPanel className="p-6">
          <h2 className="text-xl font-bold">
            Personalized Health Recommendations
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Preventive suggestions based on your health profile and
            overall health analysis.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {result.recommendations.map((item) => {
              const Icon =
                item.category === "nutrition"
                  ? Utensils
                  : item.category === "movement"
                    ? Dumbbell
                    : item.category === "sleep"
                      ? Moon
                      : ShieldCheck;

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-border p-4"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="size-5 text-primary" />
                    <h3 className="font-semibold">
                      {item.title}
                    </h3>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </GlassPanel>

        {/* DAILY INDIAN DIET PLAN */}
        <GlassPanel className="p-6">
          <div className="flex items-center gap-3">
            <Utensils className="size-7 text-primary" />
            <div>
              <h2 className="text-xl font-bold">
                Personalized Daily Diet Plan
              </h2>
              <p className="text-sm text-muted-foreground">
                Balanced South Indian and North Indian meal choices.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">

            {/* BREAKFAST */}
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">🌅 Breakfast</h3>
                <span className="text-xs text-muted-foreground">
                  7:00 – 9:00 AM
                </span>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-sm font-semibold">South Indian</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Idli with sambar, vegetable dosa, or vegetable upma
                    with a serving of fruit.
                  </p>
                </div>

                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-sm font-semibold">North Indian</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Vegetable poha, besan chilla, or vegetable paratha
                    with plain curd.
                  </p>
                </div>
              </div>
            </div>

            {/* MID-MORNING */}
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">🍎 Mid-Morning Snack</h3>
                <span className="text-xs text-muted-foreground">
                  10:30 – 11:30 AM
                </span>
              </div>

              <p className="mt-2 text-sm text-muted-foreground">
                Choose one seasonal whole fruit, such as apple, guava,
                orange or papaya. Add a small handful of unsalted nuts
                if suitable for your dietary needs.
              </p>
            </div>

            {/* LUNCH */}
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">🍛 Lunch</h3>
                <span className="text-xs text-muted-foreground">
                  12:30 – 2:00 PM
                </span>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-sm font-semibold">South Indian</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Rice or millet, sambar, vegetable palya, rasam
                    and curd.
                  </p>
                </div>

                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-sm font-semibold">North Indian</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Chapati, dal, seasonal vegetable sabzi, salad
                    and plain curd.
                  </p>
                </div>
              </div>
            </div>

            {/* EVENING SNACK */}
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">🥜 Evening Snack</h3>
                <span className="text-xs text-muted-foreground">
                  4:00 – 5:30 PM
                </span>
              </div>

              <p className="mt-2 text-sm text-muted-foreground">
                Roasted chana, sprouts, unsalted nuts or a small bowl
                of fruit. Choose unsweetened beverages.
              </p>
            </div>

            {/* DINNER */}
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">🌙 Dinner</h3>
                <span className="text-xs text-muted-foreground">
                  7:00 – 8:30 PM
                </span>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-sm font-semibold">South Indian</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Vegetable khichdi, vegetable dosa with sambar,
                    or chapati with vegetable curry.
                  </p>
                </div>

                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-sm font-semibold">North Indian</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Moong dal khichdi, chapati with mixed vegetables,
                    or vegetable soup with a protein-rich side.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-lg bg-muted/50 p-4">
            <h3 className="font-semibold">
              <ShieldCheck className="mr-2 inline size-4" />
              Daily Nutrition Tips
            </h3>

            <ul className="mt-2 list-inside list-disc space-y-2 text-sm text-muted-foreground">
              <li>Include vegetables, whole grains and suitable protein sources.</li>
              <li>Prefer whole fruits over fruit juices.</li>
              <li>Limit excess salt, added sugar and highly processed foods.</li>
              <li>Choose portion sizes according to your energy needs.</li>
              <li>Drink fluids according to your health needs and medical advice.</li>
            </ul>
          </div>
        </GlassPanel>

        {/* NATURAL WELLNESS AND HOME PRACTICES */}
        <GlassPanel className="p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-7 text-primary" />
            <div>
              <h2 className="text-xl font-bold">
                Natural Wellness & Home Practices
              </h2>
              <p className="text-sm text-muted-foreground">
                Simple daily habits to support general wellbeing.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">

            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <Utensils className="size-5 text-primary" />
                <h3 className="font-semibold">Healthy Eating</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Prefer freshly prepared home-cooked meals, seasonal
                vegetables, pulses and balanced portions.
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <Activity className="size-5 text-primary" />
                <h3 className="font-semibold">Daily Movement</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Take comfortable walks, stretch regularly and gradually
                build physical activity according to your fitness and
                medical needs.
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <Moon className="size-5 text-primary" />
                <h3 className="font-semibold">Better Sleep</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Maintain a regular sleep schedule, reduce screen exposure
                before bedtime and create a comfortable sleeping environment.
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <Dumbbell className="size-5 text-primary" />
                <h3 className="font-semibold">Yoga & Stretching</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Try gentle yoga, stretching and breathing exercises if
                they are comfortable and medically appropriate.
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />
                <h3 className="font-semibold">Stress Management</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Practise meditation, mindful breathing, relaxation and
                enjoyable activities.
              </p>
            </div>

            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <Droplets className="size-5 text-primary" />
                <h3 className="font-semibold">Hydration</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Maintain adequate hydration according to your individual
                needs. Follow fluid restrictions if prescribed by your
                healthcare professional.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4">
            <h3 className="font-semibold">Important Health Note</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Natural practices support general wellness but do not cure
              or replace treatment for diabetes, heart disease, stroke or
              kidney disease. Herbal products and supplements can interact
              with medicines. People with kidney disease or other medical
              conditions should consult a healthcare professional before
              changing their diet, fluid intake or using herbal remedies.
            </p>
          </div>
        </GlassPanel>

        {/* DISCLAIMER */}
        <div className="rounded-xl border border-border bg-muted/40 p-4">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              These results are AI-based screening estimates and are not
              medical diagnoses. The overall wellness recommendations are
              generated by the application's health analysis function.
              Consult a qualified healthcare professional for diagnosis
              and treatment.
            </p>
          </div>
        </div>

      </div>
    </AppShell>
  );
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string;
  subtitle: string;
}) {
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {subtitle}
      </p>
    </div>
  );
}
