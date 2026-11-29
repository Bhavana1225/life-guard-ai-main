
import { useState, type ReactNode } from "react";
import {
  createFileRoute,
  useNavigate,
} from "@tanstack/react-router";
import { toast } from "sonner";

import {
  HeartPulse,
  Brain,
  Droplets,
  Activity,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { GlassPanel } from "@/components/glass-panel";
import { HealthForm } from "@/components/dashboard/health-form";

import { useHealthStore } from "@/lib/health-store";

import {
  apiAnalyzeHealth,
  predictHeartDisease,
  predictDiabetes,
  predictStroke,
  predictKidney,
  type HealthProfile,
  type HeartPrediction,
  type DiabetesPrediction,
  type StrokePrediction,
  type KidneyPrediction,
} from "@/lib/api";

export const Route = createFileRoute("/assessment")({
  head: () => ({
    meta: [
      { title: "Health Assessment — LifeGuard AI" },
      {
        name: "description",
        content:
          "AI-based screening for heart disease, diabetes, stroke and kidney disease.",
      },
    ],
  }),
  component: AssessmentPage,
});

function AssessmentPage() {
  const navigate = useNavigate();
  const { saveAssessment } = useHealthStore();

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [heartResult, setHeartResult] =
    useState<HeartPrediction | null>(null);

  const [diabetesResult, setDiabetesResult] =
    useState<DiabetesPrediction | null>(null);

  const [strokeResult, setStrokeResult] =
    useState<StrokePrediction | null>(null);

  const [kidneyResult, setKidneyResult] =
    useState<KidneyPrediction | null>(null);

  async function handleSubmit(profile: HealthProfile) {
    setPending(true);
    setError(null);

    setHeartResult(null);
    setDiabetesResult(null);
    setStrokeResult(null);
    setKidneyResult(null);

    try {
      const age = Number(profile.age);
      const weight = Number(profile.weightKg);
      const heightMeters = Number(profile.heightCm) / 100;

      if (
        !Number.isFinite(age) ||
        age <= 0 ||
        !Number.isFinite(weight) ||
        weight <= 0 ||
        !Number.isFinite(heightMeters) ||
        heightMeters <= 0
      ) {
        throw new Error(
          "Please enter a valid age, height and weight."
        );
      }

      const bmi = Number(
        (weight / (heightMeters * heightMeters)).toFixed(1)
      );

      const gender = profile.gender === "male" ? 1 : 0;

      const bloodPressure = Number(profile.bloodPressure ?? 120);
      const bloodGlucose = Number(profile.bloodGlucose ?? 100);
      const hypertension = Number(profile.hypertension ?? 0);
      const heartDisease = Number(profile.heartDisease ?? 0);
      const smokingHistory = Number(profile.smokingHistory ?? 0);

      // 1. HEART DISEASE
      const heartPromise = predictHeartDisease({
        age,
        sex: gender,
        dataset: 1,
        cp: Number(profile.chestPain ?? 0),
        trestbps: bloodPressure,
        chol: Number(profile.cholesterol ?? 200),
        fbs: bloodGlucose > 120 ? 1 : 0,
        restecg: 0,
        thalch: Number(profile.maxHeartRate ?? 150),
        exang: Number(profile.exerciseChestPain ?? 0),
        oldpeak: 0,
        slope: 1,
      });

      // 2. DIABETES
      const diabetesPromise = predictDiabetes({
        gender,
        age,
        hypertension,
        heart_disease: heartDisease,
        smoking_history: smokingHistory,
        bmi,
        HbA1c_level: Number(profile.hba1c ?? 5.5),
        blood_glucose_level: bloodGlucose,
      });

      // 3. STROKE
      const strokePromise = predictStroke({
        gender,
        age,
        hypertension,
        heart_disease: heartDisease,
        ever_married: Number(profile.everMarried ?? 1),
        work_type: Number(profile.workType ?? 0),
        Residence_type: Number(profile.residenceType ?? 0),
        avg_glucose_level: bloodGlucose,
        bmi,
        smoking_status: smokingHistory,
      });

      // 4. KIDNEY DISEASE
      // Kidney model class 0 = disease; class 1 = normal.
      const kidneyPromise = predictKidney({
        age,
        bp: bloodPressure,
        sg: Number(profile.kidneySpecificGravity ?? 1.020),
        al: Number(profile.kidneyAlbumin ?? 0),
        su: Number(profile.kidneySugar ?? 0),
        rbc: Number(profile.kidneyRbc ?? 0),
        pc: Number(profile.kidneyPc ?? 0),
        pcc: Number(profile.kidneyPcc ?? 0),
        ba: Number(profile.kidneyBa ?? 0),
        bgr: bloodGlucose,
        bu: Number(profile.bloodUrea ?? 30),
        sc: Number(profile.serumCreatinine ?? 1.0),
        sod: Number(profile.kidneySodium ?? 138),
        pot: Number(profile.kidneyPotassium ?? 4.2),
        hemo: Number(profile.hemoglobin ?? 14),
        pcv: Number(profile.kidneyPcv ?? 42),
        wc: Number(profile.kidneyWbc ?? 8000),
        rc: Number(profile.kidneyRc ?? 4.8),
        htn: hypertension,
        dm: 0,
        cad: Number(profile.kidneyCad ?? 0),
        appet: Number(
          profile.kidneyAppetite ?? profile.appetite ?? 1
        ),
        pe: Number(profile.pedalEdema ?? 0),
        ane: Number(profile.kidneyAnemia ?? 0),
      });

      // Wait for all four prediction APIs.
      const [heart, diabetes, stroke, kidney] =
        await Promise.all([
          heartPromise,
          diabetesPromise,
          strokePromise,
          kidneyPromise,
        ]);

      console.log("HEART RESULT:", heart);
      console.log("DIABETES RESULT:", diabetes);
      console.log("STROKE RESULT:", stroke);
      console.log("KIDNEY RESULT:", kidney);

      // Generate overall health analysis.
      const analysis = await apiAnalyzeHealth(profile);

      // Combine analysis with actual model predictions.
      const completeResult = {
        ...analysis,
        diseasePredictions: {
          heart,
          diabetes,
          stroke,
          kidney,
        },
      };

      // Save all assessment data.
      saveAssessment(
        { ...profile, bmi },
        completeResult
      );

      // Update result states.
      setHeartResult(heart);
      setDiabetesResult(diabetes);
      setStrokeResult(stroke);
      setKidneyResult(kidney);

      toast.success(
        "Health assessment completed successfully."
      );

      // Navigate to Overview.
      await navigate({ to: "/overview" });

    } catch (err) {
      console.error("HEALTH ASSESSMENT ERROR:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Unable to complete the health assessment.";

      setError(message);
      toast.error(message);

    } finally {
      setPending(false);
    }
  }

  const hasResults = Boolean(
    heartResult ||
    diabetesResult ||
    strokeResult ||
    kidneyResult
  );

  return (
    <AppShell
      title="Health Assessment"
      description="Screen your health risks using four AI prediction models."
    >
      <div className="space-y-6">

        <HealthForm
          onSubmit={handleSubmit}
          pending={pending}
          defaultName=""
        />

        {error && (
          <GlassPanel className="border border-destructive/40 p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-1 size-5 shrink-0 text-destructive" />

              <div>
                <h3 className="font-semibold text-destructive">
                  Assessment Error
                </h3>

                <p className="mt-1 whitespace-pre-wrap text-sm">
                  {error}
                </p>
              </div>
            </div>
          </GlassPanel>
        )}

        {pending && (
          <GlassPanel className="p-8">
            <div className="flex flex-col items-center text-center">
              <Loader2 className="size-10 animate-spin text-primary" />

              <h2 className="mt-4 text-xl font-bold">
                Running AI Health Screening
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Processing heart, diabetes, stroke and kidney predictions...
              </p>
            </div>
          </GlassPanel>
        )}

        {!pending && hasResults && (
          <GlassPanel className="p-6 sm:p-8">

            <div className="mb-6 flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <CheckCircle2 className="size-6" />
              </div>

              <div>
                <h2 className="text-xl font-bold">
                  Health Screening Results
                </h2>

                <p className="text-sm text-muted-foreground">
                  Results returned by your four prediction models.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">

              {heartResult && (
                <ResultCard
                  title="Heart Disease"
                  icon={<HeartPulse className="size-5" />}
                  prediction={heartResult.prediction}
                  percentage={heartResult.risk_percentage}
                  level={heartResult.risk_level}
                />
              )}

              {diabetesResult && (
                <ResultCard
                  title="Diabetes"
                  icon={<Droplets className="size-5" />}
                  prediction={diabetesResult.prediction}
                  percentage={diabetesResult.risk_percentage}
                  level={diabetesResult.risk_level}
                />
              )}

              {strokeResult && (
                <ResultCard
                  title="Stroke"
                  icon={<Brain className="size-5" />}
                  prediction={strokeResult.prediction}
                  percentage={strokeResult.risk_percentage}
                  level={strokeResult.risk_level}
                />
              )}

              {kidneyResult && (
                <ResultCard
                  title="Kidney Disease"
                  icon={<Activity className="size-5" />}
                  prediction={kidneyResult.prediction}
                  kidney
                  percentage={
                    "risk_percentage" in kidneyResult
                      ? kidneyResult.risk_percentage
                      : undefined
                  }
                  level={
                    "risk_level" in kidneyResult
                      ? kidneyResult.risk_level
                      : undefined
                  }
                />
              )}

            </div>

            <div className="mt-6 rounded-xl border border-border/60 bg-muted/40 p-4">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" />

                <p className="text-xs leading-relaxed text-muted-foreground">
                  These are AI-based screening estimates, not medical
                  diagnoses. Some model inputs use default values when
                  information is not collected by the form. Consult a
                  qualified healthcare professional for medical advice.
                </p>
              </div>
            </div>

          </GlassPanel>
        )}

      </div>
    </AppShell>
  );
}

function ResultCard({
  title,
  icon,
  prediction,
  percentage,
  level,
  kidney = false,
}: {
  title: string;
  icon: ReactNode;
  prediction: number | string;
  percentage?: number;
  level?: string;
  kidney?: boolean;
}) {
  const raw = String(prediction).trim().toLowerCase();

  const positive = kidney
    ? raw === "0" ||
      raw.includes("positive") ||
      raw.includes("disease") ||
      raw.includes("abnormal")
    : raw === "1" ||
      raw.includes("positive") ||
      raw.includes("disease") ||
      raw.includes("diabetes") ||
      raw.includes("stroke");

  const explicitlyNegative =
    raw.includes("negative") ||
    raw.includes("normal") ||
    raw.includes("no disease");

  const isPositive = explicitlyNegative
    ? false
    : positive;

  const label = isPositive
    ? "Positive — Risk Detected"
    : "Negative — No Risk Detected";

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5">

      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
          {icon}
        </div>

        <div>
          <h3 className="font-semibold">{title}</h3>

          <p className="text-xs text-muted-foreground">
            AI screening prediction
          </p>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-xs text-muted-foreground">
          Prediction
        </p>

        <p
          className={`mt-1 text-lg font-bold ${
            isPositive
              ? "text-destructive"
              : "text-emerald-600"
          }`}
        >
          {label}
        </p>
      </div>

      {typeof percentage === "number" && (
        <div className="mt-4">

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              Estimated risk
            </span>

            <span className="font-semibold">
              {percentage.toFixed(2)}%
            </span>
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full ${
                isPositive
                  ? "bg-destructive"
                  : "bg-emerald-600"
              }`}
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, percentage)
                )}%`,
              }}
            />
          </div>

        </div>
      )}

      {level && (
        <div className="mt-4 flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            Risk level
          </span>

          <span className="rounded-full bg-muted px-3 py-1 text-sm font-medium">
            {level}
          </span>
        </div>
      )}

    </div>
  );
}
