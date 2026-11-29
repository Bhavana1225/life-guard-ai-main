import { useState } from "react";
import { HeartPulse, Loader2, AlertCircle } from "lucide-react";

import { GlassPanel } from "@/components/glass-panel";
import { Button } from "@/components/ui/button";

import {
  predictHeartDisease,
  type HeartInput,
  type HeartPrediction,
} from "@/lib/api";

const initialData: HeartInput = {
  age: 45,
  sex: 1,
  dataset: 0,
  cp: 0,
  trestbps: 120,
  chol: 200,
  fbs: 0,
  restecg: 0,
  thalch: 150,
  exang: 0,
  oldpeak: 0,
  slope: 1,
};

export function HeartPrediction() {
  const [formData, setFormData] =
    useState<HeartInput>(initialData);

  const [result, setResult] =
    useState<HeartPrediction | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const updateField = (
    field: keyof HeartInput,
    value: number
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handlePrediction = async () => {
    try {
      setLoading(true);
      setError("");
      setResult(null);

      const prediction =
        await predictHeartDisease(formData);

      setResult(prediction);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to predict heart disease risk."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <GlassPanel className="p-6">
        <div className="flex items-center gap-3">

          <div className="grid size-12 place-items-center rounded-2xl bg-red-500/10 text-red-500">
            <HeartPulse className="size-6" />
          </div>

          <div>
            <h2 className="text-xl font-bold">
              Heart Disease Prediction
            </h2>

            <p className="text-sm text-muted-foreground">
              Enter the clinical values used by the trained
              heart disease model.
            </p>
          </div>

        </div>
      </GlassPanel>

      {/* FORM */}
      <GlassPanel className="p-6">

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {/* AGE */}
          <InputField
            label="Age"
            value={formData.age}
            onChange={(value) =>
              updateField("age", value)
            }
          />

          {/* SEX */}
          <SelectField
            label="Sex"
            value={formData.sex}
            options={[
              { value: 1, label: "Male" },
              { value: 0, label: "Female" },
            ]}
            onChange={(value) =>
              updateField("sex", value)
            }
          />

          {/* DATASET */}
          <SelectField
            label="Dataset"
            value={formData.dataset}
            options={[
              { value: 0, label: "Dataset 0" },
              { value: 1, label: "Dataset 1" },
            ]}
            onChange={(value) =>
              updateField("dataset", value)
            }
          />

          {/* CHEST PAIN */}
          <SelectField
            label="Chest Pain Type"
            value={formData.cp}
            options={[
              { value: 0, label: "Typical Angina" },
              { value: 1, label: "Atypical Angina" },
              { value: 2, label: "Non-anginal Pain" },
              { value: 3, label: "Asymptomatic" },
            ]}
            onChange={(value) =>
              updateField("cp", value)
            }
          />

          {/* BLOOD PRESSURE */}
          <InputField
            label="Resting Blood Pressure"
            value={formData.trestbps}
            onChange={(value) =>
              updateField("trestbps", value)
            }
          />

          {/* CHOLESTEROL */}
          <InputField
            label="Cholesterol"
            value={formData.chol}
            onChange={(value) =>
              updateField("chol", value)
            }
          />

          {/* FASTING BLOOD SUGAR */}
          <SelectField
            label="Fasting Blood Sugar"
            value={formData.fbs}
            options={[
              { value: 0, label: "≤ 120 mg/dL" },
              { value: 1, label: "> 120 mg/dL" },
            ]}
            onChange={(value) =>
              updateField("fbs", value)
            }
          />

          {/* REST ECG */}
          <SelectField
            label="Resting ECG"
            value={formData.restecg}
            options={[
              { value: 0, label: "Normal" },
              { value: 1, label: "ST-T Abnormality" },
              { value: 2, label: "LV Hypertrophy" },
            ]}
            onChange={(value) =>
              updateField("restecg", value)
            }
          />

          {/* MAX HEART RATE */}
          <InputField
            label="Maximum Heart Rate"
            value={formData.thalch}
            onChange={(value) =>
              updateField("thalch", value)
            }
          />

          {/* EXERCISE ANGINA */}
          <SelectField
            label="Exercise Induced Angina"
            value={formData.exang}
            options={[
              { value: 0, label: "No" },
              { value: 1, label: "Yes" },
            ]}
            onChange={(value) =>
              updateField("exang", value)
            }
          />

          {/* OLDPEAK */}
          <InputField
            label="ST Depression (Oldpeak)"
            value={formData.oldpeak}
            step="0.1"
            onChange={(value) =>
              updateField("oldpeak", value)
            }
          />

          {/* SLOPE */}
          <SelectField
            label="ST Slope"
            value={formData.slope}
            options={[
              { value: 0, label: "Upsloping" },
              { value: 1, label: "Flat" },
              { value: 2, label: "Downsloping" },
            ]}
            onChange={(value) =>
              updateField("slope", value)
            }
          />

        </div>

        {/* BUTTON */}
        <Button
          onClick={handlePrediction}
          disabled={loading}
          className="mt-6 w-full rounded-xl"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <HeartPulse className="size-4" />
              Predict Heart Disease Risk
            </>
          )}
        </Button>

        {/* ERROR */}
        {error && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
            <AlertCircle className="mt-0.5 size-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

      </GlassPanel>

      {/* RESULT */}
      {result && (
        <GlassPanel className="p-6">

          <h2 className="text-xl font-bold">
            Prediction Result
          </h2>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">

            <ResultCard
              title="Prediction"
              value={
                result.prediction === 1
                  ? "Positive"
                  : "Negative"
              }
            />

            <ResultCard
              title="Risk Probability"
              value={`${result.risk_percentage}%`}
            />

            <ResultCard
              title="Risk Level"
              value={result.risk_level}
            />

          </div>

          <div className="mt-5 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">

            <p>
              Model confidence/probability:{" "}
              <strong>
                {(result.probability * 100).toFixed(2)}%
              </strong>
            </p>

            <p className="mt-2">
              This result is an AI-based screening prediction
              and should not be considered a medical diagnosis.
            </p>

          </div>

        </GlassPanel>
      )}

    </div>
  );
}


/* =====================================================
   INPUT COMPONENT
===================================================== */

function InputField({
  label,
  value,
  onChange,
  step = "1",
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: string;
}) {
  return (
    <div className="space-y-2">

      <label className="text-sm font-medium">
        {label}
      </label>

      <input
        type="number"
        step={step}
        value={value}
        onChange={(event) =>
          onChange(Number(event.target.value))
        }
        className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
      />

    </div>
  );
}


/* =====================================================
   SELECT COMPONENT
===================================================== */

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: {
    value: number;
    label: string;
  }[];
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-2">

      <label className="text-sm font-medium">
        {label}
      </label>

      <select
        value={value}
        onChange={(event) =>
          onChange(Number(event.target.value))
        }
        className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
      >

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}

      </select>

    </div>
  );
}


/* =====================================================
   RESULT CARD
===================================================== */

function ResultCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-background/50 p-5">

      <p className="text-sm text-muted-foreground">
        {title}
      </p>

      <p className="mt-2 text-2xl font-bold">
        {value}
      </p>

    </div>
  );
}