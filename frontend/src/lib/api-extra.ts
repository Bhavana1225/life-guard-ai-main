

/**
 * LifeGuard AI Extended APIs
 */

import { API_BASE, type AnalysisResult, type HealthProfile } from "./api";

export { API_BASE };

/* ================= SIMULATION ================= */

function simulate<T>(value: T, ms = 700): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

/* ================= EXPLAINABILITY ================= */

export interface Attribution {
  id: string;
  factor: string;
  contribution: number;
  direction: "raises" | "lowers";
  value: string;
  reference: string;
  status: "normal" | "borderline" | "abnormal";
  note: string;
}

export interface Explanation {
  modelVersion: string;
  confidence: number;
  dataCompleteness: number;
  attributions: Attribution[];
  caveats: string[];
}

export async function apiExplainRisk(
  profile: HealthProfile,
  result: AnalysisResult
): Promise<Explanation> {
  const bmiDelta = Math.abs(result.bmi - 22);

  const symptomWords = profile.symptoms
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const attributions: Attribution[] = [
    {
      id: "bmi",
      factor: "Body Mass Index",
      contribution: 30,
      direction: bmiDelta > 1 ? "raises" : "lowers",
      value: `${result.bmi}`,
      reference: "18.5 - 24.9",
      status: "normal",
      note: "BMI contribution",
    },
    {
      id: "symptoms",
      factor: "Symptoms",
      contribution: 25,
      direction: symptomWords > 0 ? "raises" : "lowers",
      value: `${symptomWords} symptoms`,
      reference: "None",
      status: "normal",
      note: "Symptoms influence risk",
    },
    {
      id: "age",
      factor: "Age",
      contribution: 20,
      direction: profile.age > 40 ? "raises" : "lowers",
      value: `${profile.age}`,
      reference: "Age factor",
      status: "normal",
      note: "Age based risk",
    },
  ];

  return simulate(
    {
      modelVersion: "lifeguard-risk-v2.3",
      confidence: 85,
      dataCompleteness: 90,
      attributions,
      caveats: [
        "AI screening only",
        "Not a medical diagnosis",
        "Consult doctor for decisions",
      ],
    },
    500
  );
}

/* ================= PHARMACY ================= */

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: "medicine" | "supplement" | "device" | "wellness";
  price: number;
  rxRequired: boolean;
  rationale: string;
}

// Illustrative demo prices in INR.
// These are not verified pharmacy selling prices.
const DEMO_PRICES = [
  25, 35, 45, 55, 65,
  75, 85, 95, 110, 125,
  140, 160, 180, 200, 225,
  250, 275, 300, 325, 350,
  375, 400, 450, 500, 550,
];

export async function apiProducts(
  search: string = ""
): Promise<Product[]> {
  const url = `${API_BASE}/medicine/search?name=${encodeURIComponent(search)}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Medicine API failed");
  }

  const data = await response.json();

  console.log("Medicine count:", data.count);
  console.log(data.results);

  if (!Array.isArray(data.results)) {
    return [];
  }

  return data.results.map((medicine: any, index: number) => {
    // Assign a varied illustrative price for project demonstration.
    const price = DEMO_PRICES[index % DEMO_PRICES.length];

    return {
      id: String(medicine.id || index),
      name: medicine.brand_name || "Unknown Medicine",
      brand: medicine.manufacturer || "Unknown",
      category: "medicine" as const,
      price,
      rxRequired: false,
      rationale: [
        medicine.generic || medicine.composition || "",
        medicine.strength || "",
        medicine.dosage_form || "",
      ]
        .filter(Boolean)
        .join(" | "),
    };
  });
}

/* ================= ORDER ================= */

export interface OrderResult {
  id: string;
  total: number;
  items: number;
  eta: string;
}

export async function apiPlaceOrder(
  items: {
    product: Product;
    qty: number;
  }[]
): Promise<OrderResult> {
  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.qty,
    0
  );

  return {
    id: `ord_${Date.now()}`,
    total: Math.round(total * 100) / 100,
    items: items.reduce((sum, item) => sum + item.qty, 0),
    eta: "2 - 3 business days",
  };
}

/* ================= NEARBY FACILITIES ================= */

export interface Facility {
  id: string;
  name: string;
  address: string;
  kind: "hospital" | "clinic" | "pharmacy" | "diagnostic";
  distanceKm: number;
  phone: string;
  open24h: boolean;
  latitude: number;
  longitude: number;
  rating?: number;
}

export async function apiNearbyFacilities(
  location: string | { lat: number; lon: number },
  options: { signal?: AbortSignal } = {}
): Promise<Facility[]> {
  const params = new URLSearchParams();

  if (typeof location === "string") {
    if (!location.trim()) return [];

    params.set("place", location.trim());
  } else {
    params.set("lat", String(location.lat));
    params.set("lon", String(location.lon));
  }

  const response = await fetch(
    `${API_BASE}/nearby?${params.toString()}`,
    {
      signal: options.signal,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Nearby facilities failed (${response.status}): ${errorText}`
    );
  }

  return (await response.json()) as Facility[];
}

/* ================= EMERGENCY SOS ================= */

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface SosResult {
  id: string;
  eta: string;
  notified: string[];
}

export async function apiTriggerSos(
  contacts: EmergencyContact[],
  note: string
): Promise<SosResult> {
  const response = await fetch(`${API_BASE}/sos`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contacts: contacts.map((contact) => ({
        name: contact.name,
        phone: contact.phone,
      })),
      message: note,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(`SOS request failed: ${errorText}`);
  }

  return (await response.json()) as SosResult;
}
