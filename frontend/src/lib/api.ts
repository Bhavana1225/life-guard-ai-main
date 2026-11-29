/* =========================================================
   API BASE
========================================================= */

export const API_BASE = "http://127.0.0.1:8000";


/* =========================================================
   HEALTH PROFILE
========================================================= */

export interface HealthProfile {
  name: string;
  age: number;
  gender: "female" | "male" | "other";
  heightCm: number;
  weightKg: number;
  sleepHours: number;

  activityLevel:
    | "sedentary"
    | "light"
    | "moderate"
    | "active"
    | "athlete";

  medicalHistory: string[];
  symptoms: string;

  bloodPressure?: number;
  bloodGlucose?: number;
  bmi?: number;

  cholesterol?: number;
  maxHeartRate?: number;
  chestPain?: number;
  exerciseChestPain?: number;

  hba1c?: number;
  hypertension?: number;
  heartDisease?: number;
  smokingHistory?: number;

  everMarried?: number;
  workType?: number;
  residenceType?: number;

  kidneySpecificGravity?: number;
  kidneyAlbumin?: number;
  kidneySugar?: number;
  kidneyRbc?: number;
  kidneyPc?: number;
  kidneyPcc?: number;
  kidneyBa?: number;

  bloodUrea?: number;
  serumCreatinine?: number;

  kidneySodium?: number;
  kidneyPotassium?: number;

  hemoglobin?: number;

  kidneyPcv?: number;
  kidneyWbc?: number;
  kidneyRc?: number;

  kidneyCad?: number;
  kidneyAppetite?: number;

  pedalEdema?: number;

  kidneyAnemia?: number;

  appetite?: number;
}


/* =========================================================
   RISK / ANALYSIS TYPES
========================================================= */

export interface RiskItem {
  id: string;
  label: string;
  score: number;
  level: "low" | "moderate" | "high";
  drivers: string[];
}


export interface Recommendation {
  id: string;
  title: string;
  detail: string;
  category:
    | "nutrition"
    | "movement"
    | "sleep"
    | "clinical";
}


export interface AnalysisResult {
  id: string;
  createdAt: string;

  bmi: number;
  bmiLabel: string;

  vitalityScore: number;

  risks: RiskItem[];

  recommendations: Recommendation[];

  trend: {
    label: string;
    vitality: number;
    risk: number;
  }[];

  systems: {
    system: string;
    score: number;
  }[];

  summary: string;
}


/* =========================================================
   AUTH
========================================================= */


/* =========================================================
   AUTH
========================================================= */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

async function authRequest(
  endpoint: string,
  body: Record<string, string>
): Promise<AuthUser> {
  const response = await fetch(
    `${API_BASE}/auth/${endpoint}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || "Authentication failed."
    );
  }

  return data as AuthUser;
}

/* SIGN IN */

export async function apiSignIn(
  email: string,
  password: string
): Promise<AuthUser> {
  return authRequest("login", {
    email: email.trim().toLowerCase(),
    password,
  });
}






/* =========================================================
   SIGN UP
========================================================= */


export async function apiSignUp(
  name: string,
  email: string,
  password: string
): Promise<AuthUser> {
  return authRequest("register", {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });
}



/* =========================================================
   SIGN OUT
========================================================= */

export async function apiSignOut(): Promise<void> {
  return;
}



/* =========================================================
   BMI
========================================================= */

export function calculateBmi(
  heightCm: number,
  weightKg: number
) {

  const meters = heightCm / 100;

  const bmi =
    meters > 0
      ? weightKg / (meters * meters)
      : 0;

  const rounded =
    Math.round(bmi * 10) / 10;

  const label =
    rounded === 0
      ? "Unknown"
      : rounded < 18.5
        ? "Underweight"
        : rounded < 25
          ? "Healthy"
          : rounded < 30
            ? "Overweight"
            : "Obese";

  return {
    bmi: rounded,
    label,
  };
}


/* =========================================================
   HELPERS
========================================================= */

function clamp(n: number) {
  return Math.max(
    2,
    Math.min(97, Math.round(n))
  );
}


function levelFor(
  score: number
): RiskItem["level"] {

  return score < 34
    ? "low"
    : score < 67
      ? "moderate"
      : "high";
}


/* =========================================================
   LOCAL HEALTH ANALYSIS
========================================================= */

export async function apiAnalyzeHealth(
  profile: HealthProfile
): Promise<AnalysisResult> {

  const {
    bmi,
    label,
  } = calculateBmi(
    profile.heightCm,
    profile.weightKg
  );

  const activityWeight = {
    sedentary: 24,
    light: 15,
    moderate: 7,
    active: 2,
    athlete: 0,
  }[profile.activityLevel];

  const bmiPenalty =
    Math.abs(bmi - 22) * 2.4;

  const sleepPenalty =
    Math.abs(
      7.5 - profile.sleepHours
    ) * 6;

  const agePenalty =
    Math.max(
      0,
      profile.age - 30
    ) * 0.55;

  const historyPenalty =
    profile.medicalHistory.length * 7;

  const symptomWords =
    profile.symptoms
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  const symptomPenalty =
    Math.min(
      18,
      symptomWords.length * 1.6
    );

  const base =
    bmiPenalty +
    sleepPenalty +
    agePenalty +
    activityWeight +
    historyPenalty +
    symptomPenalty;


  const risks: RiskItem[] = [

    {
      id: "cardio",

      label: "Cardiovascular",

      score: clamp(
        base * 0.92
      ),

      level: "low",

      drivers: [
        `BMI ${bmi}`,
        `Activity: ${profile.activityLevel}`,
      ],
    },

    {
      id: "metabolic",

      label: "Metabolic / Diabetes",

      score: clamp(
        base * 0.84 +
        bmiPenalty * 0.6
      ),

      level: "low",

      drivers: [
        `BMI ${bmi}`,
        `Age ${profile.age}`,
      ],
    },

    {
      id: "sleep",

      label: "Sleep & Recovery",

      score: clamp(
        sleepPenalty * 3.1 +
        activityWeight * 0.6
      ),

      level: "low",

      drivers: [
        `${profile.sleepHours}h nightly`,
      ],
    },

    {
      id: "mental",

      label: "Stress & Mental Load",

      score: clamp(
        sleepPenalty * 2.2 +
        symptomPenalty * 2.1 +
        12
      ),

      level: "low",

      drivers: [
        "Reported symptoms",
        "Sleep debt",
      ],
    },

  ].map((risk) => ({
    ...risk,
    level: levelFor(
      risk.score
    ),
  }));


  const vitalityScore =
    clamp(
      100 -
      base * 0.85
    );


  const recommendations:
    Recommendation[] = [];


  if (
    bmi >= 25 ||
    bmi < 18.5
  ) {

    recommendations.push({

      id: "r-nutrition",

      title:
        bmi >= 25
          ? "Improve nutrition quality and portion balance"
          : "Add nutrient-dense calories",

      detail:
        bmi >= 25
          ? "Prioritise balanced meals with vegetables, adequate protein, whole grains and minimally processed foods."
          : "Add nutrient-dense foods such as nuts, dairy or alternatives, legumes, whole grains and healthy fats.",

      category: "nutrition",
    });
  }


  if (
    profile.sleepHours < 7
  ) {

    recommendations.push({

      id: "r-sleep",

      title:
        `Work toward ${(7.5 - profile.sleepHours).toFixed(1)} more hours of nightly sleep`,

      detail:
        "Keep a consistent sleep schedule, reduce late caffeine and create a calm, low-light wind-down routine.",

      category: "sleep",
    });
  }


  if (
    profile.activityLevel === "sedentary" ||
    profile.activityLevel === "light"
  ) {

    recommendations.push({

      id: "r-move",

      title:
        "Gradually increase weekly physical activity",

      detail:
        "Start with comfortable brisk walking and add strength exercises gradually. Stop and seek medical advice if activity causes concerning symptoms.",

      category: "movement",
    });
  }


  if (
    profile.medicalHistory.length > 0
  ) {

    recommendations.push({

      id: "r-clinical",

      title:
        "Discuss existing conditions with your clinician",

      detail:
        `Bring this report and your history (${profile.medicalHistory.join(", ")}) to your clinician when appropriate.`,

      category: "clinical",
    });
  }


  if (
    recommendations.length < 4
  ) {

    recommendations.push({

      id: "r-maintain",

      title:
        "Keep tracking your health trends",

      detail:
        "Review changes in sleep, activity, weight and clinically relevant measurements over time rather than relying on a single score.",

      category: "clinical",
    });
  }


  const trend = [
    "Week 1",
    "Week 2",
    "Week 3",
    "Week 4",
    "Week 5",
    "Week 6",
  ].map(
    (
      labelName,
      index
    ) => ({

      label: labelName,

      vitality:
        clamp(
          vitalityScore -
          9 +
          index * 2.1
        ),

      risk:
        clamp(
          base * 0.85 +
          6 -
          index * 1.5
        ),
    })
  );


  const systems = [

    {
      system: "Heart",
      score:
        clamp(
          100 -
          risks[0].score
        ),
    },

    {
      system: "Metabolism",
      score:
        clamp(
          100 -
          risks[1].score
        ),
    },

    {
      system: "Sleep",
      score:
        clamp(
          100 -
          risks[2].score
        ),
    },

    {
      system: "Mind",
      score:
        clamp(
          100 -
          risks[3].score
        ),
    },

    {
      system: "Fitness",
      score:
        clamp(
          100 -
          activityWeight * 3.4
        ),
    },

    {
      system: "Nutrition",
      score:
        clamp(
          100 -
          bmiPenalty * 2.2
        ),
    },

  ];


  return simulate(

    {

      id:
        `an_${Date.now().toString(36)}`,

      createdAt:
        new Date().toISOString(),

      bmi,

      bmiLabel: label,

      vitalityScore,

      risks,

      recommendations,

      trend,

      systems,

      summary:
        `${profile.name || "Your"} profile scores ${vitalityScore}/100 on vitality with a ${label.toLowerCase()} BMI of ${bmi}. The dominant risk driver is ${
          [...risks].sort(
            (a, b) =>
              b.score - a.score
          )[0].label.toLowerCase()
        }.`,
    },

    1100
  );
}


/* =========================================================
   UPLOAD TYPES
========================================================= */

export interface UploadPrediction {
  condition: string;
  description: string;
  confidence: number;
}


/* =========================================================
   REPORT RESULT ITEM
========================================================= */

export interface ReportExtractedItem {

  label: string;

  value: string;

  status?:
    | "LOW"
    | "HIGH"
    | "NORMAL"
    | null;

  referenceRange?: string;
}


/* =========================================================
   REPORT WARNING
========================================================= */

export interface ReportWarning {

  type:
    | "LOW"
    | "HIGH"
    | "ATTENTION"
    | "UNCLASSIFIED";

  title: string;

  message: string;

  count?: number;
}


/* =========================================================
   UPLOAD RESULT
========================================================= */

export interface UploadResult {

  id: string;

  fileName: string;

  kind:
    | "report"
    | "image";

  insight: string;

  extracted: ReportExtractedItem[];

  prediction?: UploadPrediction;

  topPredictions?: UploadPrediction[];

  disclaimer?: string;

  /*
    Report-specific information.
    These are optional because image
    uploads do not use them.
  */

  summary?: {

    totalTests: number;

    low: number;

    high: number;

    normal: number;

    unclassified: number;
  };

  warnings?: ReportWarning[];

  urgentReview?: boolean;
}


/* =========================================================
   REPORT UPLOAD
========================================================= */

/*
  CONNECTED TO:

  POST /analyze-report/

  This function sends ANY supported medical
  report to the backend.

  It does NOT contain:
  - Bhavana-specific data
  - CBC-specific data
  - cholesterol placeholder data
  - glucose placeholder data
  - Vitamin D placeholder data

  The backend decides what values exist in
  the uploaded document.
*/

export async function apiUploadReport(
  file: File
): Promise<UploadResult> {

  /* -------------------------------------------------------
     Create multipart form
  ------------------------------------------------------- */

  const formData =
    new FormData();

  formData.append(
    "file",
    file
  );


  console.log(
    "REPORT UPLOAD:",
    file.name
  );


  /* -------------------------------------------------------
     Send to FastAPI backend
  ------------------------------------------------------- */

  const response =
    await fetch(
      `${API_BASE}/analyze-report/`,
      {
        method: "POST",

        body: formData,
      }
    );


  /* -------------------------------------------------------
     Read response
  ------------------------------------------------------- */

  const responseText =
    await response.text();


  console.log(
    "REPORT API STATUS:",
    response.status
  );


  console.log(
    "REPORT API RESPONSE:",
    responseText
  );


  /* -------------------------------------------------------
     Handle HTTP errors
  ------------------------------------------------------- */

  if (!response.ok) {

    let errorMessage =
      `Medical report analysis failed (${response.status})`;

    try {

      const errorData =
        JSON.parse(
          responseText
        );

      if (
        typeof errorData?.detail ===
        "string"
      ) {

        errorMessage =
          errorData.detail;
      }

    } catch {
      // Backend response was not JSON.
    }

    throw new Error(
      errorMessage
    );
  }


  /* -------------------------------------------------------
     Parse JSON
  ------------------------------------------------------- */

  let data: any;

  try {

    data =
      JSON.parse(
        responseText
      );

  } catch {

    throw new Error(
      "Medical report analysis returned an invalid response."
    );
  }


  /* -------------------------------------------------------
     Backend success check
  ------------------------------------------------------- */

  if (
    data?.success === false
  ) {

    throw new Error(
      data?.detail ||
      data?.message ||
      "Medical report analysis failed."
    );
  }


  /* -------------------------------------------------------
     Extract report results
  ------------------------------------------------------- */

  const extracted:
    ReportExtractedItem[] =
    Array.isArray(data?.extracted)
      ? data.extracted
      : [];


  /* -------------------------------------------------------
     Summary
  ------------------------------------------------------- */

  const backendSummary =
    data?.summary;


  const summary = {

    totalTests:
      Number(
        backendSummary?.totalTests ??
        extracted.length
      ),

    low:
      Number(
        backendSummary?.low ??
        extracted.filter(
          (item) =>
            item.status === "LOW"
        ).length
      ),

    high:
      Number(
        backendSummary?.high ??
        extracted.filter(
          (item) =>
            item.status === "HIGH"
        ).length
      ),

    normal:
      Number(
        backendSummary?.normal ??
        extracted.filter(
          (item) =>
            item.status === "NORMAL"
        ).length
      ),

    unclassified:
      Number(
        backendSummary?.unclassified ??
        extracted.filter(
          (item) =>
            !item.status
        ).length
      ),
  };


  /* =======================================================
     CREATE GENERIC WARNINGS
     
     IMPORTANT:
     These warnings are generated from the
     uploaded report results.

     They are NOT specific to Bhavana,
     CBC or any particular report.
  ======================================================= */

  const warnings:
    ReportWarning[] = [];


  /* -------------------------------------------------------
     LOW VALUES
  ------------------------------------------------------- */

  if (summary.low > 0) {

    const lowItems =
      extracted.filter(
        (item) =>
          item.status === "LOW"
      );


    const examples =
      lowItems
        .slice(0, 3)
        .map(
          (item) =>
            item.label
        )
        .join(", ");


    warnings.push({

      type: "LOW",

      title:
        "Some results are below the reference range",

      message:
        `${summary.low} result(s) are below the reference range provided in the uploaded report.${
          examples
            ? ` Examples: ${examples}.`
            : ""
        } These findings should be reviewed with a healthcare professional rather than interpreted in isolation.`,

      count:
        summary.low,
    });
  }


  /* -------------------------------------------------------
     HIGH VALUES
  ------------------------------------------------------- */

  if (summary.high > 0) {

    const highItems =
      extracted.filter(
        (item) =>
          item.status === "HIGH"
      );


    const examples =
      highItems
        .slice(0, 3)
        .map(
          (item) =>
            item.label
        )
        .join(", ");


    warnings.push({

      type: "HIGH",

      title:
        "Some results are above the reference range",

      message:
        `${summary.high} result(s) are above the reference range provided in the uploaded report.${
          examples
            ? ` Examples: ${examples}.`
            : ""
        } These findings should be reviewed with a healthcare professional rather than interpreted in isolation.`,

      count:
        summary.high,
    });
  }


  /* -------------------------------------------------------
     UNCLASSIFIED VALUES
  ------------------------------------------------------- */

  if (summary.unclassified > 0) {

    warnings.push({

      type: "UNCLASSIFIED",

      title:
        "Some results could not be classified",

      message:
        `${summary.unclassified} result(s) did not have a reliable numeric reference range, so their status could not be determined automatically.`,

      count:
        summary.unclassified,
    });
  }


  /* -------------------------------------------------------
     PROMPT REVIEW
     
     Use backend urgentReview if available.
     
     Otherwise, make a conservative generic
     attention flag when there are multiple
     abnormal results.
  ------------------------------------------------------- */

  const backendUrgentReview =
    data?.urgentReview === true ||
    data?.requiresMedicalReview === true;


  const urgentReview =
    backendUrgentReview ||
    summary.low >= 3 ||
    summary.high >= 3;


  if (urgentReview) {

    warnings.push({

      type: "ATTENTION",

      title:
        "Results need medical attention",

      message:
        "Multiple results fall outside the provided reference ranges. Please consider discussing the report with a qualified healthcare professional, especially if you have symptoms or feel unwell.",
    });
  }


  /* -------------------------------------------------------
     BUILD USER-FRIENDLY INSIGHT
     
     If backend already provides insight,
     keep it.
     
     Otherwise generate one from the
     uploaded report summary.
  ------------------------------------------------------- */

  let insight =
    typeof data?.insight === "string" &&
    data.insight.trim()
      ? data.insight
      : "";


  if (!insight) {

    const parts: string[] = [];


    if (summary.totalTests > 0) {

      parts.push(
        `Medical report analyzed successfully. ${summary.totalTests} test result(s) were extracted.`
      );
    }


    if (summary.low > 0) {

      parts.push(
        `${summary.low} value(s) are below the provided reference range.`
      );
    }


    if (summary.high > 0) {

      parts.push(
        `${summary.high} value(s) are above the provided reference range.`
      );
    }


    if (summary.normal > 0) {

      parts.push(
        `${summary.normal} value(s) fall within the provided reference range.`
      );
    }


    if (summary.unclassified > 0) {

      parts.push(
        `${summary.unclassified} value(s) could not be classified because a reliable numeric reference range was not available.`
      );
    }


    insight =
      parts.join(" ");
  }


  /* -------------------------------------------------------
     RETURN NORMALIZED RESULT
  ------------------------------------------------------- */

  return {

    id:
      `doc_${Date.now().toString(36)}`,

    fileName:
      data?.fileName ||
      file.name,

    kind:
      "report",

    insight,

    extracted,

    summary,

    warnings,

    urgentReview,

    disclaimer:
      data?.disclaimer ||
      "This automated report analysis is for informational and screening assistance only. It does not replace evaluation by a qualified healthcare professional.",
  };
}


/* =========================================================
   IMAGE UPLOAD — DEEP LEARNING
========================================================= */

export async function apiUploadImage(
  file: File
): Promise<UploadResult> {

  const formData =
    new FormData();

  formData.append(
    "file",
    file
  );


  console.log(
    "IMAGE UPLOAD:",
    file.name
  );


  const response =
    await fetch(
      `${API_BASE}/analyze-image/`,
      {
        method: "POST",

        body:
          formData,
      }
    );


  const responseText =
    await response.text();


  console.log(
    "IMAGE API STATUS:",
    response.status
  );


  console.log(
    "IMAGE API RESPONSE:",
    responseText
  );


  if (!response.ok) {

    throw new Error(
      `Image analysis failed (${response.status}): ${responseText}`
    );
  }


  let data: {
    success: boolean;

    fileName?: string;

    prediction?: UploadPrediction;

    topPredictions?: UploadPrediction[];

    disclaimer?: string;

    detail?: string;
  };


  try {

    data =
      JSON.parse(
        responseText
      );

  } catch {

    throw new Error(
      "Image analysis returned an invalid response."
    );
  }


  if (
    !data.success ||
    !data.prediction
  ) {

    throw new Error(
      data.detail ||
      "Image analysis failed."
    );
  }


  return {

    id:
      `img_${Date.now().toString(36)}`,

    fileName:
      data.fileName ||
      file.name,

    kind:
      "image",

    insight:
      `${data.prediction.description} detected with ${data.prediction.confidence}% confidence.`,

    extracted: [

      {
        label:
          "Condition",

        value:
          data.prediction.description,
      },

      {
        label:
          "Confidence",

        value:
          `${data.prediction.confidence}%`,
      },

      {
        label:
          "Top Prediction",

        value:
          data.prediction.condition,
      },

      {
        label:
          "Clinical Review",

        value:
          "Recommended",
      },

    ],

    prediction:
      data.prediction,

    topPredictions:
      data.topPredictions ||
      [],

    disclaimer:
      data.disclaimer ||
      "This AI result is for screening assistance only and should not replace evaluation by a qualified healthcare professional.",
  };
}


/* =========================================================
   AI ASSISTANT
========================================================= */

export interface AssistantTurn {

  role:
    | "user"
    | "assistant";

  text: string;
}


export interface AssistantContext {

  analysis?:
    | AnalysisResult
    | null;

  conversation?:
    AssistantTurn[];
}


export interface AssistantResponse {

  answer: string;
}


export async function apiAskAssistant(

  question: string,

  context?:
    | AssistantContext
    | AnalysisResult
    | null

): Promise<string> {

  const trimmedQuestion =
    question.trim();


  if (!trimmedQuestion) {

    throw new Error(
      "Please enter a question."
    );
  }


  const requestContext:
    AssistantContext =
    context &&
    typeof context === "object" &&
    "conversation" in context

      ? context as AssistantContext

      : {

          analysis:
            context as
              | AnalysisResult
              | null
              | undefined,

          conversation:
            [],
        };


  const response =
    await fetch(
      `${API_BASE}/assistant/chat`,
      {

        method:
          "POST",

        headers: {

          "Content-Type":
            "application/json",
        },

        body:
          JSON.stringify({

            question:
              trimmedQuestion,

            context:
              requestContext,

          }),
      }
    );


  if (!response.ok) {

    let message =
      "Assistant unavailable";


    try {

      const errorData =
        await response.json();


      if (
        typeof errorData?.detail ===
        "string"
      ) {

        message =
          errorData.detail;
      }

    } catch {
      // Response was not JSON.
    }


    throw new Error(
      message
    );
  }


  const data:
    AssistantResponse =
    await response.json();


  if (
    !data?.answer ||
    typeof data.answer !==
      "string"
  ) {

    throw new Error(
      "Assistant returned an invalid response."
    );
  }


  return data.answer.trim();
}


/* =========================================================
   HEART DISEASE
========================================================= */

export interface HeartInput {

  age: number;

  sex: number;

  dataset: number;

  cp: number;

  trestbps: number;

  chol: number;

  fbs: number;

  restecg: number;

  thalch: number;

  exang: number;

  oldpeak: number;

  slope: number;
}


export interface HeartPrediction {

  prediction: number;

  probability: number;

  risk_percentage: number;

  risk_level:
    | "Low"
    | "Moderate"
    | "High";
}


export async function predictHeartDisease(

  data: HeartInput

): Promise<HeartPrediction> {

  console.log(
    "HEART REQUEST SENT:",
    data
  );


  const response =
    await fetch(
      `${API_BASE}/predict/heart`,
      {

        method:
          "POST",

        headers: {

          "Content-Type":
            "application/json",
        },

        body:
          JSON.stringify(data),
      }
    );


  const responseText =
    await response.text();


  console.log(
    "HEART API STATUS:",
    response.status
  );


  console.log(
    "HEART API RESPONSE:",
    responseText
  );


  if (!response.ok) {

    throw new Error(
      `Heart prediction failed (${response.status}): ${responseText}`
    );
  }


  return JSON.parse(
    responseText
  );
}


/* =========================================================
   DIABETES
========================================================= */

export interface DiabetesInput {

  gender: number;

  age: number;

  hypertension: number;

  heart_disease: number;

  smoking_history: number;

  bmi: number;

  HbA1c_level: number;

  blood_glucose_level: number;
}


export interface DiabetesPrediction {
  prediction: number;
  risk_probability: number;
  risk_percentage: number;
  risk_level: "Low" | "Moderate" | "High";
}


export async function predictDiabetes(

  data: DiabetesInput

): Promise<DiabetesPrediction> {

  const response =
    await fetch(
      `${API_BASE}/predict/diabetes`,
      {

        method:
          "POST",

        headers: {

          "Content-Type":
            "application/json",
        },

        body:
          JSON.stringify(data),
      }
    );


  if (!response.ok) {

    const errorText =
      await response.text();

    throw new Error(
      errorText ||
      "Diabetes prediction failed"
    );
  }


  return await response.json();
}


/* =========================================================
   KIDNEY DISEASE
========================================================= */

export interface KidneyInput {

  age: number;

  bp: number;

  sg: number;

  al: number;

  su: number;

  rbc: number;

  pc: number;

  pcc: number;

  ba: number;

  bgr: number;

  bu: number;

  sc: number;

  sod: number;

  pot: number;

  hemo: number;

  pcv: number;

  wc: number;

  rc: number;

  htn: number;

  dm: number;

  cad: number;

  appet: number;

  pe: number;

  ane: number;
}


export interface KidneyPrediction {

  prediction: number;

  probability?: number;

  risk_percentage?: number;

  risk_level?:
    | "Low"
    | "Moderate"
    | "High";
}


export async function predictKidney(

  data: KidneyInput

): Promise<KidneyPrediction> {

  console.log(
    "KIDNEY REQUEST SENT:",
    data
  );


  const response =
    await fetch(
      `${API_BASE}/predict/kidney`,
      {

        method:
          "POST",

        headers: {

          "Content-Type":
            "application/json",
        },

        body:
          JSON.stringify(data),
      }
    );


  const responseText =
    await response.text();


  console.log(
    "KIDNEY API STATUS:",
    response.status
  );


  console.log(
    "KIDNEY API RESPONSE:",
    responseText
  );


  if (!response.ok) {

    throw new Error(
      `Kidney disease prediction failed (${response.status}): ${responseText}`
    );
  }


  return JSON.parse(
    responseText
  );
}


/* =========================================================
   STROKE
========================================================= */

export interface StrokeInput {

  gender: number;

  age: number;

  hypertension: number;

  heart_disease: number;

  ever_married: number;

  work_type: number;

  Residence_type: number;

  avg_glucose_level: number;

  bmi: number;

  smoking_status: number;
}


export interface StrokePrediction {
  prediction: number;
  risk_probability: number;
  risk_percentage: number;
  risk_level: "Low" | "Moderate" | "High";
}


export async function predictStroke(

  data: StrokeInput

): Promise<StrokePrediction> {

  const response =
    await fetch(
      `${API_BASE}/predict/stroke`,
      {

        method:
          "POST",

        headers: {

          "Content-Type":
            "application/json",
        },

        body:
          JSON.stringify(data),
      }
    );


  if (!response.ok) {

    const errorText =
      await response.text();

    throw new Error(
      errorText ||
      "Stroke prediction failed"
    );
  }


  return await response.json();
} 

