import { useState } from "react";
import type { FormEvent } from "react";

import {
  Loader2,
  Stethoscope,
  HeartPulse,
  Activity,
  Droplets,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { GlassPanel } from "@/components/glass-panel";

import type { HealthProfile } from "@/lib/api";


/* =========================================================
   HEALTH FORM
   ---------------------------------------------------------
   User-friendly version.

   Only the most useful/common inputs are shown to the user.

   The assessment route supplies defaults for model-specific
   features that are not required from the user directly.
========================================================= */


export function HealthForm({
  onSubmit,
  pending,
  defaultName,
}: {
  onSubmit: (profile: HealthProfile) => void;
  pending: boolean;
  defaultName: string;
}) {


  /* =======================================================
     BASIC INFORMATION
  ======================================================= */

  const [name, setName] =
    useState(defaultName);

  const [age, setAge] =
    useState("34");

  const [gender, setGender] =
    useState<HealthProfile["gender"]>("female");

  const [heightCm, setHeightCm] =
    useState("170");

  const [weightKg, setWeightKg] =
    useState("72");


  /* =======================================================
     COMMON HEALTH INFORMATION
  ======================================================= */

  const [bloodPressure, setBloodPressure] =
    useState("120");

  const [bloodGlucose, setBloodGlucose] =
    useState("100");

  const [bmi, setBmi] =
    useState("24.9");


  /* =======================================================
     HEART / METABOLIC INFORMATION
  ======================================================= */

  const [cholesterol, setCholesterol] =
    useState("200");

  const [hba1c, setHba1c] =
    useState("5.5");


  /* =======================================================
     MEDICAL HISTORY
  ======================================================= */

  const [hypertension, setHypertension] =
    useState("0");

  const [heartDisease, setHeartDisease] =
    useState("0");

  const [smokingHistory, setSmokingHistory] =
    useState("0");


  /* =======================================================
     KIDNEY INFORMATION
     -------------------------------------------------------
     Only the three most important visible parameters are
     requested. The remaining CatBoost model features are
     supplied by assessment.tsx using defaults.
  ======================================================= */

  const [bloodUrea, setBloodUrea] =
    useState("30");

  const [serumCreatinine, setSerumCreatinine] =
    useState("1.0");

  const [hemoglobin, setHemoglobin] =
    useState("14");


  /* =======================================================
     ERROR
  ======================================================= */

  const [error, setError] =
    useState<string | null>(null);


  /* =======================================================
     BMI CALCULATION
  ======================================================= */

  function calculateBMI(
    height: string,
    weight: string
  ) {

    const h = Number(height);
    const w = Number(weight);

    if (
      !Number.isFinite(h) ||
      !Number.isFinite(w) ||
      h <= 0 ||
      w <= 0
    ) {
      return "";
    }

    const heightMeters =
      h / 100;

    const calculated =
      w /
      (heightMeters * heightMeters);

    return calculated.toFixed(1);
  }


  /* =======================================================
     SUBMIT
  ======================================================= */

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();


    /* -----------------------------------------------------
       BASIC VALIDATION
    ----------------------------------------------------- */

    const numericAge =
      Number(age);

    const numericHeight =
      Number(heightCm);

    const numericWeight =
      Number(weightKg);

    const numericBP =
      Number(bloodPressure);

    const numericGlucose =
      Number(bloodGlucose);

    const numericCholesterol =
      Number(cholesterol);

    const numericHbA1c =
      Number(hba1c);

    const numericUrea =
      Number(bloodUrea);

    const numericCreatinine =
      Number(serumCreatinine);

    const numericHemoglobin =
      Number(hemoglobin);


    if (!name.trim()) {

      setError(
        "Please enter your name."
      );

      return;
    }


    if (
      !Number.isFinite(numericAge) ||
      numericAge < 1 ||
      numericAge > 120
    ) {

      setError(
        "Age must be between 1 and 120."
      );

      return;
    }


    if (
      !Number.isFinite(numericHeight) ||
      numericHeight < 60 ||
      numericHeight > 250
    ) {

      setError(
        "Height must be between 60 and 250 cm."
      );

      return;
    }


    if (
      !Number.isFinite(numericWeight) ||
      numericWeight < 20 ||
      numericWeight > 350
    ) {

      setError(
        "Weight must be between 20 and 350 kg."
      );

      return;
    }


    if (
      !Number.isFinite(numericBP) ||
      numericBP < 60 ||
      numericBP > 250
    ) {

      setError(
        "Please enter a valid blood pressure value."
      );

      return;
    }


    if (
      !Number.isFinite(numericGlucose) ||
      numericGlucose < 40 ||
      numericGlucose > 600
    ) {

      setError(
        "Please enter a valid blood glucose value."
      );

      return;
    }


    if (
      !Number.isFinite(numericCholesterol) ||
      numericCholesterol < 50 ||
      numericCholesterol > 500
    ) {

      setError(
        "Please enter a valid cholesterol value."
      );

      return;
    }


    if (
      !Number.isFinite(numericHbA1c) ||
      numericHbA1c < 3 ||
      numericHbA1c > 20
    ) {

      setError(
        "Please enter a valid HbA1c value."
      );

      return;
    }


    if (
      !Number.isFinite(numericUrea) ||
      numericUrea < 1 ||
      numericUrea > 300
    ) {

      setError(
        "Please enter a valid blood urea value."
      );

      return;
    }


    if (
      !Number.isFinite(numericCreatinine) ||
      numericCreatinine < 0.1 ||
      numericCreatinine > 20
    ) {

      setError(
        "Please enter a valid serum creatinine value."
      );

      return;
    }


    if (
      !Number.isFinite(numericHemoglobin) ||
      numericHemoglobin < 3 ||
      numericHemoglobin > 25
    ) {

      setError(
        "Please enter a valid hemoglobin value."
      );

      return;
    }


    /* -----------------------------------------------------
       CALCULATE BMI
    ----------------------------------------------------- */

    const calculatedBMI =
      calculateBMI(
        heightCm,
        weightKg
      );

    const finalBMI =
      Number(calculatedBMI || bmi || 24.9);


    setBmi(
      finalBMI.toFixed(1)
    );


    setError(null);


    /* =====================================================
       CREATE HEALTH PROFILE

       IMPORTANT:
       We keep the complete HealthProfile structure expected
       by assessment.tsx.

       Fields that are not shown to the user receive safe
       defaults there.
    ===================================================== */

    const profile =
      {

        /* -----------------------------------------------
           BASIC
        ----------------------------------------------- */

        name:
          name
            .trim()
            .slice(0, 80),

        age:
          numericAge,

        gender,

        heightCm:
          numericHeight,

        weightKg:
          numericWeight,


        /* -----------------------------------------------
           EXISTING HEALTH PROFILE REQUIREMENTS

           These are kept so the rest of the application
           continues working.
        ----------------------------------------------- */

        sleepHours:
          7,

        activityLevel:
          "light" as HealthProfile["activityLevel"],

        medicalHistory:
          [],

        symptoms:
          "",


        /* -----------------------------------------------
           SHARED
        ----------------------------------------------- */

        bloodPressure:
          numericBP,

        bloodGlucose:
          numericGlucose,

        bmi:
          finalBMI,


        /* -----------------------------------------------
           HEART
        ----------------------------------------------- */

        cholesterol:
          numericCholesterol,

        /*
         * Maximum heart rate is no longer asked directly.
         * assessment.tsx uses its existing default.
         */

        maxHeartRate:
          150,

        /*
         * Chest pain is no longer asked directly.
         * Default = no chest pain.
         */

        chestPain:
          0,

        exerciseChestPain:
          0,


        /* -----------------------------------------------
           DIABETES
        ----------------------------------------------- */

        hba1c:
          numericHbA1c,

        hypertension:
          Number(hypertension),

        heartDisease:
          Number(heartDisease),

        smokingHistory:
          Number(smokingHistory),


        /* -----------------------------------------------
           STROKE

           These are no longer shown because they are not
           essential for the user-friendly assessment.
        ----------------------------------------------- */

        everMarried:
          1,

        workType:
          0,

        residenceType:
          0,


        /* -----------------------------------------------
           KIDNEY
        ----------------------------------------------- */

        bloodUrea:
          numericUrea,

        serumCreatinine:
          numericCreatinine,

        hemoglobin:
          numericHemoglobin,

        /*
         * These remain available for compatibility.
         * assessment.tsx will use them where required.
         */

        appetite:
          1,

        pedalEdema:
          0,

      } as HealthProfile;


    /* -----------------------------------------------------
       SEND TO ASSESSMENT PAGE
    ----------------------------------------------------- */

    onSubmit(profile);
  }


  /* =======================================================
     UI
  ======================================================= */

  return (

    <GlassPanel className="p-6 sm:p-8">


      {/* =================================================
          HEADER
      ================================================= */}

      <div className="flex items-center gap-3">

        <span
          className="
            grid
            size-11
            shrink-0
            place-items-center
            rounded-2xl
            bg-primary/12
            text-primary
          "
        >

          <Stethoscope className="size-5" />

        </span>


        <div className="min-w-0">

          <h2 className="text-xl font-bold">
            Health Assessment
          </h2>

          <p className="text-sm text-muted-foreground">
            Enter a few health details to screen for
            multiple health conditions.
          </p>

        </div>

      </div>


      {/* =================================================
          FORM
      ================================================= */}

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-8"
      >


        {/* =================================================
            1. PERSONAL INFORMATION
        ================================================= */}

        <section className="space-y-4">

          <div className="flex items-center gap-2">

            <div
              className="
                grid
                size-9
                place-items-center
                rounded-xl
                bg-primary/10
                text-primary
              "
            >

              <Activity className="size-4" />

            </div>


            <div>

              <h3 className="text-lg font-semibold">
                Personal Information
              </h3>

              <p className="text-sm text-muted-foreground">
                Basic details used across the screening models.
              </p>

            </div>

          </div>


          <div className="grid gap-4 sm:grid-cols-2">


            {/* NAME */}

            <div className="space-y-2">

              <Label htmlFor="name">
                Full Name
              </Label>

              <Input
                id="name"
                value={name}
                maxLength={80}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Enter your name"
              />

            </div>


            {/* AGE */}

            <div className="space-y-2">

              <Label htmlFor="age">
                Age
              </Label>

              <Input
                id="age"
                type="number"
                min={1}
                max={120}
                value={age}
                onChange={(e) =>
                  setAge(e.target.value)
                }
                placeholder="e.g. 34"
              />

            </div>


            {/* GENDER */}

            <div className="space-y-2">

              <Label>
                Gender
              </Label>

              <Select
                value={gender}
                onValueChange={(value) =>
                  setGender(
                    value as HealthProfile["gender"]
                  )
                }
              >

                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>

                  <SelectItem value="female">
                    Female
                  </SelectItem>

                  <SelectItem value="male">
                    Male
                  </SelectItem>

                  <SelectItem value="other">
                    Other / Prefer not to say
                  </SelectItem>

                </SelectContent>

              </Select>

            </div>


            {/* HEIGHT */}

            <div className="space-y-2">

              <Label htmlFor="height">
                Height (cm)
              </Label>

              <Input
                id="height"
                type="number"
                min={60}
                max={250}
                value={heightCm}
                onChange={(e) => {

                  const value =
                    e.target.value;

                  setHeightCm(value);

                  const calculated =
                    calculateBMI(
                      value,
                      weightKg
                    );

                  if (calculated) {
                    setBmi(calculated);
                  }

                }}
                placeholder="e.g. 170"
              />

            </div>


            {/* WEIGHT */}

            <div className="space-y-2">

              <Label htmlFor="weight">
                Weight (kg)
              </Label>

              <Input
                id="weight"
                type="number"
                min={20}
                max={350}
                value={weightKg}
                onChange={(e) => {

                  const value =
                    e.target.value;

                  setWeightKg(value);

                  const calculated =
                    calculateBMI(
                      heightCm,
                      value
                    );

                  if (calculated) {
                    setBmi(calculated);
                  }

                }}
                placeholder="e.g. 72"
              />

            </div>


            {/* BMI - READ ONLY */}

            <div className="space-y-2">

              <Label htmlFor="bmi">
                BMI
              </Label>

              <Input
                id="bmi"
                type="number"
                step="0.1"
                value={bmi}
                readOnly
                className="bg-muted/40"
              />

              <p className="text-xs text-muted-foreground">
                Automatically calculated from height and weight.
              </p>

            </div>

          </div>

        </section>


        {/* =================================================
            2. COMMON HEALTH
        ================================================= */}

        <section className="space-y-4">

          <div className="flex items-center gap-2">

            <div
              className="
                grid
                size-9
                place-items-center
                rounded-xl
                bg-primary/10
                text-primary
              "
            >

              <HeartPulse className="size-4" />

            </div>


            <div>

              <h3 className="text-lg font-semibold">
                Basic Health Measurements
              </h3>

              <p className="text-sm text-muted-foreground">
                These measurements are shared across several
                AI screening models.
              </p>

            </div>

          </div>


          <div className="grid gap-4 sm:grid-cols-2">


            {/* BLOOD PRESSURE */}

            <div className="space-y-2">

              <Label htmlFor="bloodPressure">
                Systolic Blood Pressure
              </Label>

              <Input
                id="bloodPressure"
                type="number"
                min={60}
                max={250}
                value={bloodPressure}
                onChange={(e) =>
                  setBloodPressure(e.target.value)
                }
                placeholder="e.g. 120"
              />

              <p className="text-xs text-muted-foreground">
                mmHg
              </p>

            </div>


            {/* BLOOD GLUCOSE */}

            <div className="space-y-2">

              <Label htmlFor="bloodGlucose">
                Blood Glucose
              </Label>

              <Input
                id="bloodGlucose"
                type="number"
                min={40}
                max={600}
                value={bloodGlucose}
                onChange={(e) =>
                  setBloodGlucose(e.target.value)
                }
                placeholder="e.g. 100"
              />

              <p className="text-xs text-muted-foreground">
                mg/dL
              </p>

            </div>


            {/* CHOLESTEROL */}

            <div className="space-y-2">

              <Label htmlFor="cholesterol">
                Cholesterol
              </Label>

              <Input
                id="cholesterol"
                type="number"
                min={50}
                max={500}
                value={cholesterol}
                onChange={(e) =>
                  setCholesterol(e.target.value)
                }
                placeholder="e.g. 200"
              />

              <p className="text-xs text-muted-foreground">
                mg/dL
              </p>

            </div>


            {/* HbA1c */}

            <div className="space-y-2">

              <Label htmlFor="hba1c">
                HbA1c
              </Label>

              <Input
                id="hba1c"
                type="number"
                step="0.1"
                min={3}
                max={20}
                value={hba1c}
                onChange={(e) =>
                  setHba1c(e.target.value)
                }
                placeholder="e.g. 5.5"
              />

              <p className="text-xs text-muted-foreground">
                %
              </p>

            </div>

          </div>

        </section>


        {/* =================================================
            3. MEDICAL HISTORY
        ================================================= */}

        <section className="space-y-4">

          <div className="flex items-center gap-2">

            <div
              className="
                grid
                size-9
                place-items-center
                rounded-xl
                bg-primary/10
                text-primary
              "
            >

              <ShieldCheck className="size-4" />

            </div>


            <div>

              <h3 className="text-lg font-semibold">
                Medical History
              </h3>

              <p className="text-sm text-muted-foreground">
                A few simple questions about your health history.
              </p>

            </div>

          </div>


          <div className="grid gap-4 sm:grid-cols-3">


            {/* HYPERTENSION */}

            <div className="space-y-2">

              <Label>
                Hypertension
              </Label>

              <Select
                value={hypertension}
                onValueChange={
                  setHypertension
                }
              >

                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>

                  <SelectItem value="0">
                    No
                  </SelectItem>

                  <SelectItem value="1">
                    Yes
                  </SelectItem>

                </SelectContent>

              </Select>

            </div>


            {/* HEART DISEASE */}

            <div className="space-y-2">

              <Label>
                Previous Heart Disease
              </Label>

              <Select
                value={heartDisease}
                onValueChange={
                  setHeartDisease
                }
              >

                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>

                  <SelectItem value="0">
                    No
                  </SelectItem>

                  <SelectItem value="1">
                    Yes
                  </SelectItem>

                </SelectContent>

              </Select>

            </div>


            {/* SMOKING */}

            <div className="space-y-2">

              <Label>
                Smoking History
              </Label>

              <Select
                value={smokingHistory}
                onValueChange={
                  setSmokingHistory
                }
              >

                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>

                  <SelectItem value="0">
                    No
                  </SelectItem>

                  <SelectItem value="1">
                    Yes
                  </SelectItem>

                </SelectContent>

              </Select>

            </div>

          </div>

        </section>


        {/* =================================================
            4. KIDNEY HEALTH
        ================================================= */}

        <section className="space-y-4">

          <div className="flex items-center gap-2">

            <div
              className="
                grid
                size-9
                place-items-center
                rounded-xl
                bg-primary/10
                text-primary
              "
            >

              <Droplets className="size-4" />

            </div>


            <div>

              <h3 className="text-lg font-semibold">
                Kidney Health
              </h3>

              <p className="text-sm text-muted-foreground">
                Enter values from a recent blood test if available.
              </p>

            </div>

          </div>


          <div className="grid gap-4 sm:grid-cols-3">


            {/* BLOOD UREA */}

            <div className="space-y-2">

              <Label htmlFor="bloodUrea">
                Blood Urea
              </Label>

              <Input
                id="bloodUrea"
                type="number"
                step="0.1"
                min={1}
                max={300}
                value={bloodUrea}
                onChange={(e) =>
                  setBloodUrea(e.target.value)
                }
                placeholder="e.g. 30"
              />

              <p className="text-xs text-muted-foreground">
                mg/dL
              </p>

            </div>


            {/* SERUM CREATININE */}

            <div className="space-y-2">

              <Label htmlFor="serumCreatinine">
                Serum Creatinine
              </Label>

              <Input
                id="serumCreatinine"
                type="number"
                step="0.1"
                min={0.1}
                max={20}
                value={serumCreatinine}
                onChange={(e) =>
                  setSerumCreatinine(e.target.value)
                }
                placeholder="e.g. 1.0"
              />

              <p className="text-xs text-muted-foreground">
                mg/dL
              </p>

            </div>


            {/* HEMOGLOBIN */}

            <div className="space-y-2">

              <Label htmlFor="hemoglobin">
                Hemoglobin
              </Label>

              <Input
                id="hemoglobin"
                type="number"
                step="0.1"
                min={3}
                max={25}
                value={hemoglobin}
                onChange={(e) =>
                  setHemoglobin(e.target.value)
                }
                placeholder="e.g. 14"
              />

              <p className="text-xs text-muted-foreground">
                g/dL
              </p>

            </div>

          </div>

        </section>


        {/* =================================================
            INFORMATION NOTE
        ================================================= */}

        <div
          className="
            rounded-xl
            border
            bg-muted/30
            p-4
          "
        >

          <p className="text-xs leading-5 text-muted-foreground">

            <strong className="text-foreground">
              Note:
            </strong>{" "}

            LifeGuard AI provides preliminary health-risk
            screening for awareness and does not replace
            professional medical diagnosis.

          </p>

        </div>


        {/* =================================================
            ERROR
        ================================================= */}

        {error ? (

          <div
            className="
              rounded-xl
              border
              border-destructive/30
              bg-destructive/5
              p-3
            "
          >

            <p className="text-sm font-medium text-destructive">
              {error}
            </p>

          </div>

        ) : null}


        {/* =================================================
            SUBMIT
        ================================================= */}

        <Button
          type="submit"
          disabled={pending}
          className="
            w-full
            rounded-xl
            bg-brand
            py-6
            text-base
            font-semibold
            text-primary-foreground
            shadow-lg
            hover:opacity-90
          "
        >

          {pending ? (

            <>
              <Loader2
                className="
                  size-4
                  animate-spin
                "
              />

              Running AI screening...
            </>

          ) : (

            <>
              <Stethoscope className="size-4" />

              Run Health Assessment
            </>

          )}

        </Button>


      </form>

    </GlassPanel>
  );
}