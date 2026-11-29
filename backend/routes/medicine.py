
from fastapi import APIRouter, Query
from pathlib import Path
import pandas as pd

router = APIRouter()

# Load the new 400-medicine dataset
MEDICINE_PATH = (
    Path(__file__).resolve().parents[1]
    / "datasets"
    / "medicine information dataset"
    / "medicine.csv"
)

medicine_df = pd.read_csv(MEDICINE_PATH).fillna("")

print("Total medicines loaded:", len(medicine_df))


# Extract dosage form from the medicine name
def get_dosage_form(name):
    name = str(name).lower()

    dosage_forms = {
        "Tablet": ["tablet"],
        "Capsule": ["capsule"],
        "Syrup": ["syrup"],
        "Injection": ["injection"],
        "Cream": ["cream"],
        "Ointment": ["ointment"],
        "Gel": ["gel"],
        "Drops": ["drops", "drop"],
        "Inhaler": ["inhaler"],
        "Spray": ["spray"],
        "Suspension": ["suspension"],
        "Solution": ["solution"],
        "Respules": ["respules"],
        "Powder": ["powder"],
        "Lozenges": ["lozenges"]
    }

    for form, keywords in dosage_forms.items():
        if any(keyword in name for keyword in keywords):
            return form

    return ""


# Search medicines by name, composition or category
@router.get("/medicine/search")
def search_medicine(
    name: str = Query(None),
    category: str = Query(None),
    limit: int = Query(100, ge=1, le=500)
):

    result = medicine_df.copy()

    # Search by medicine name or composition
    if name:
        search_text = name.strip()

        result = result[
            result["name"].astype(str).str.contains(
                search_text, case=False, na=False, regex=False
            )
            |
            result["composition"].astype(str).str.contains(
                search_text, case=False, na=False, regex=False
            )
        ]

    # Filter by health category
    if category:
        result = result[
            result["category"].astype(str).str.lower()
            == category.strip().lower()
        ]

    medicines = []

    for _, row in result.head(limit).iterrows():

        medicine_name = str(row.get("name", ""))

        medicines.append({
            # Existing response fields retained for frontend compatibility
            "brand_name": medicine_name,
            "type": str(row.get("category", "")),
            "dosage_form": get_dosage_form(medicine_name),
            "generic": str(row.get("composition", "")),
            "strength": "",
            "manufacturer": "",
            "package_container": "",
            "package_size": "",

            # New dataset information
            "category": str(row.get("category", "")),
            "uses": str(row.get("uses", "")),
            "side_effects": str(row.get("side_effects", "")),
            "image_url": str(row.get("image_url", ""))
        })

    return {
        "count": len(medicines),
        "results": medicines
    }


# Get all available medicine categories
@router.get("/medicine/categories")
def get_medicine_categories():

    categories = sorted(
        medicine_df["category"].dropna().astype(str).unique().tolist()
    )

    return {
        "count": len(categories),
        "categories": categories
    }
