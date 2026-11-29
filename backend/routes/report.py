# backend/routes/report.py

from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import List, Optional
import os
import re
import tempfile

try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None


router = APIRouter()


# =========================================================
# MEDICAL KEYWORDS
# =========================================================
#
# These are used to determine whether a document actually
# looks like a medical/laboratory report.
#
# This prevents academic PDFs containing numbers from being
# interpreted as medical test results.
# =========================================================

MEDICAL_KEYWORDS = [
    "haemoglobin",
    "hemoglobin",
    "hb",
    "wbc",
    "white blood cell",
    "total wbc",
    "rbc",
    "red blood cell",
    "platelet",
    "platelets",
    "pcv",
    "packed cell volume",
    "mcv",
    "mch",
    "mchc",
    "neutrophils",
    "lymphocytes",
    "monocytes",
    "eosinophils",
    "basophils",
    "blood glucose",
    "glucose",
    "fasting glucose",
    "random blood sugar",
    "blood sugar",
    "cholesterol",
    "triglycerides",
    "hdl",
    "ldl",
    "creatinine",
    "urea",
    "blood urea",
    "bilirubin",
    "serum",
    "uric acid",
    "sodium",
    "potassium",
    "calcium",
    "vitamin d",
    "vitamin b12",
    "tsh",
    "thyroid",
    "free t3",
    "free t4",
    "hba1c",
    "esr",
    "crp",
    "sgpt",
    "alt",
    "sgot",
    "ast",
    "alkaline phosphatase",
    "urine",
    "urinalysis",
    "specific gravity",
    "albumin",
    "protein",
    "medical report",
    "laboratory report",
    "lab report",
    "pathology",
    "diagnostic",
    "reference range",
    "reference interval",
    "patient",
    "patient name",
    "age",
    "gender",
    "sex",
    "doctor",
    "physician",
    "hospital",
    "clinic",
    "diagnosis",
    "prescription",
    "discharge summary",
    "blood test",
    "blood examination",
]


# =========================================================
# MEDICAL TEST NAMES
# =========================================================

KNOWN_TESTS = [
    "HAEMOGLOBIN",
    "HEMOGLOBIN",
    "TOTAL WBC COUNT",
    "WBC COUNT",
    "RBC",
    "RED BLOOD CELLS",
    "PLATELET COUNT",
    "PLATELETS",
    "PACKED CELL VOLUME",
    "PCV",
    "MCV",
    "MCH",
    "MCHC",
    "NEUTROPHILS",
    "LYMPHOCYTES",
    "MONOCYTES",
    "EOSINOPHILS",
    "BASOPHILS",
    "GLUCOSE",
    "FASTING GLUCOSE",
    "BLOOD GLUCOSE",
    "BLOOD SUGAR",
    "TOTAL CHOLESTEROL",
    "CHOLESTEROL",
    "TRIGLYCERIDES",
    "HDL",
    "LDL",
    "CREATININE",
    "SERUM CREATININE",
    "BLOOD UREA",
    "UREA",
    "URIC ACID",
    "SODIUM",
    "POTASSIUM",
    "CALCIUM",
    "VITAMIN D",
    "VITAMIN B12",
    "TSH",
    "T3",
    "T4",
    "HBA1C",
    "ESR",
    "CRP",
    "SGPT",
    "ALT",
    "SGOT",
    "AST",
    "BILIRUBIN",
]


# =========================================================
# FILE TEXT EXTRACTION
# =========================================================

async def extract_text_from_upload(
    file: UploadFile,
) -> str:

    filename = file.filename or ""

    extension = os.path.splitext(
        filename
    )[1].lower()

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    # -----------------------------------------------------
    # PDF
    # -----------------------------------------------------

    if extension == ".pdf":

        if fitz is None:

            raise HTTPException(
                status_code=500,
                detail=(
                    "PyMuPDF is not installed. "
                    "Install it using: pip install pymupdf"
                ),
            )

        try:

            document = fitz.open(
                stream=content,
                filetype="pdf",
            )

            pages = []

            for page in document:

                text = page.get_text()

                if text:
                    pages.append(text)

            document.close()

            return "\n".join(pages)

        except Exception as exc:

            raise HTTPException(
                status_code=400,
                detail=(
                    f"Unable to read the PDF: {exc}"
                ),
            )

    # -----------------------------------------------------
    # TXT
    # -----------------------------------------------------

    if extension == ".txt":

        try:
            return content.decode(
                "utf-8",
                errors="ignore",
            )

        except Exception as exc:

            raise HTTPException(
                status_code=400,
                detail=(
                    f"Unable to read the text file: {exc}"
                ),
            )

    # -----------------------------------------------------
    # CSV
    # -----------------------------------------------------

    if extension == ".csv":

        try:
            return content.decode(
                "utf-8",
                errors="ignore",
            )

        except Exception as exc:

            raise HTTPException(
                status_code=400,
                detail=(
                    f"Unable to read the CSV file: {exc}"
                ),
            )

    raise HTTPException(
        status_code=400,
        detail=(
            "Unsupported document type. "
            "Please upload a PDF, TXT or CSV file."
        ),
    )


# =========================================================
# NORMALIZE TEXT
# =========================================================

def normalize_text(text: str) -> str:

    text = text.replace(
        "\u00a0",
        " ",
    )

    text = text.replace(
        "\r",
        "\n",
    )

    text = re.sub(
        r"[ \t]+",
        " ",
        text,
    )

    text = re.sub(
        r"\n{3,}",
        "\n\n",
        text,
    )

    return text.strip()


# =========================================================
# MEDICAL DOCUMENT DETECTION
# =========================================================

def detect_medical_document(
    text: str,
) -> dict:

    lower = text.lower()

    keyword_hits = []

    for keyword in MEDICAL_KEYWORDS:

        if keyword.lower() in lower:

            keyword_hits.append(
                keyword
            )

    test_hits = []

    for test in KNOWN_TESTS:

        if test.lower() in lower:

            test_hits.append(
                test
            )

    # -----------------------------------------------------
    # Strong medical indicators
    # -----------------------------------------------------

    strong_indicators = [
        "medical report",
        "laboratory report",
        "lab report",
        "reference range",
        "patient name",
        "diagnosis",
        "discharge summary",
        "prescription",
        "pathology",
    ]

    strong_hits = [
        item
        for item in strong_indicators
        if item in lower
    ]

    # -----------------------------------------------------
    # Score
    # -----------------------------------------------------

    score = 0

    score += min(
        len(keyword_hits),
        10,
    )

    score += min(
        len(test_hits) * 2,
        12,
    )

    score += min(
        len(strong_hits) * 3,
        12,
    )

    # -----------------------------------------------------
    # A real report generally has multiple medical terms.
    #
    # One random word such as "patient" should not be enough.
    # -----------------------------------------------------

    is_medical = (
        score >= 7
        and (
            len(test_hits) >= 2
            or len(strong_hits) >= 1
        )
    )

    return {
        "isMedical": is_medical,
        "score": score,
        "keywordHits": keyword_hits,
        "testHits": test_hits,
        "strongHits": strong_hits,
    }


# =========================================================
# NUMBER PARSING
# =========================================================

def parse_number(
    value: str,
) -> Optional[float]:

    if not value:
        return None

    value = value.replace(
        ",",
        "",
    )

    match = re.search(
        r"-?\d+(?:\.\d+)?",
        value,
    )

    if not match:
        return None

    try:

        return float(
            match.group(0)
        )

    except ValueError:

        return None


# =========================================================
# REFERENCE RANGE PARSING
# =========================================================

def parse_reference_range(
    reference: str,
):

    if not reference:
        return None

    reference = reference.replace(
        ",",
        "",
    )

    # -----------------------------------------------------
    # Examples:
    #
    # 12 - 16
    # 4000 - 11000
    # 4.2 to 5.4
    # -----------------------------------------------------

    match = re.search(
        r"(-?\d+(?:\.\d+)?)\s*"
        r"(?:-|–|—|to)\s*"
        r"(-?\d+(?:\.\d+)?)",
        reference,
        re.IGNORECASE,
    )

    if not match:
        return None

    try:

        low = float(
            match.group(1)
        )

        high = float(
            match.group(2)
        )

        if low > high:
            low, high = high, low

        return low, high

    except ValueError:

        return None


# =========================================================
# STATUS
# =========================================================

def calculate_status(
    value: Optional[float],
    reference: Optional[tuple],
) -> str:

    if value is None:
        return "UNCLASSIFIED"

    if reference is None:
        return "UNCLASSIFIED"

    low, high = reference

    if value < low:
        return "LOW"

    if value > high:
        return "HIGH"

    return "NORMAL"


# =========================================================
# CLEAN TEST LABEL
# =========================================================

def clean_label(
    label: str,
) -> str:

    label = label.strip()

    label = re.sub(
        r"\s+",
        " ",
        label,
    )

    label = label.strip(
        " :-|"
    )

    return label


# =========================================================
# MEDICAL TEST EXTRACTION
# =========================================================

def extract_medical_results(
    text: str,
) -> List[dict]:

    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]

    results = []

    seen = set()

    # -----------------------------------------------------
    # Pattern 1:
    #
    # HAEMOGLOBIN
    # 8.7 gm/dl
    # 12 - 16 gm/dl
    #
    # Pattern 2:
    #
    # HAEMOGLOBIN 8.7 gm/dl 12 - 16 gm/dl
    # -----------------------------------------------------

    for index, line in enumerate(lines):

        line_clean = clean_label(
            line
        )

        line_lower = line_clean.lower()

        possible_test = False

        matched_test_name = None

        # -------------------------------------------------
        # Find known medical test name
        # -------------------------------------------------

        for test in KNOWN_TESTS:

            if test.lower() in line_lower:

                possible_test = True

                matched_test_name = test

                break

        if not possible_test:
            continue

        # -------------------------------------------------
        # Avoid lines that are clearly not measurements
        # -------------------------------------------------

        if len(line_clean) > 180:
            continue

        # -------------------------------------------------
        # Candidate lines around the test
        # -------------------------------------------------

        candidate_lines = []

        start = max(
            0,
            index - 1,
        )

        end = min(
            len(lines),
            index + 4,
        )

        for candidate_index in range(
            start,
            end,
        ):

            candidate_lines.append(
                lines[candidate_index]
            )

        block = " ".join(
            candidate_lines
        )

        # -------------------------------------------------
        # Find reference range
        # -------------------------------------------------

        reference_match = re.search(
            r"(-?\d+(?:\.\d+)?)\s*"
            r"(?:-|–|—|to)\s*"
            r"(-?\d+(?:\.\d+)?)"
            r"\s*(?:[a-zA-Z%/]+)?",
            block,
            re.IGNORECASE,
        )

        reference_range = None

        reference_text = ""

        if reference_match:

            reference_text = (
                reference_match.group(0)
            )

            reference_range = parse_reference_range(
                reference_text
            )

        # -------------------------------------------------
        # Find all numeric values in the block
        # -------------------------------------------------

        numeric_matches = re.findall(
            r"(?<![A-Za-z])"
            r"-?\d+(?:\.\d+)?",
            block,
        )

        if not numeric_matches:
            continue

        # -------------------------------------------------
        # Select measurement value
        #
        # Prefer the number closest to the test name,
        # while avoiding the reference-range numbers.
        # -------------------------------------------------

        value = None

        test_position = block.lower().find(
            matched_test_name.lower()
        )

        after_test = (
            block[
                test_position
                + len(matched_test_name):
            ]
            if test_position >= 0
            else block
        )

        after_numbers = re.findall(
            r"-?\d+(?:\.\d+)?",
            after_test,
        )

        if after_numbers:

            for candidate in after_numbers:

                candidate_number = parse_number(
                    candidate
                )

                if candidate_number is None:
                    continue

                # Skip reference range values
                if reference_range:

                    low, high = reference_range

                    if (
                        candidate_number == low
                        or candidate_number == high
                    ):
                        continue

                value = candidate_number

                break

        if value is None:
            continue

        # -------------------------------------------------
        # Preserve unit if available
        # -------------------------------------------------

        unit = ""

        unit_match = re.search(
            r"\d+(?:\.\d+)?\s*"
            r"(gm/dl|g/dl|mg/dl|mg/l|"
            r"cells/cumm|lakhs/cumm|"
            r"mill/cumm|fl|pg|%"
            r"|mmol/l|µmol/l|umol/l"
            r"|ng/ml|ng/dl|bpm)"
            r"\b",
            after_test,
            re.IGNORECASE,
        )

        if unit_match:

            unit = unit_match.group(1)

        # -------------------------------------------------
        # Construct displayed value
        # -------------------------------------------------

        if unit:

            if float(value).is_integer():

                display_number = str(
                    int(value)
                )

            else:

                display_number = str(
                    value
                )

            display_value = (
                f"{display_number} {unit}"
            )

        else:

            display_value = str(
                int(value)
                if float(value).is_integer()
                else value
            )

        # -------------------------------------------------
        # Status
        # -------------------------------------------------

        status = calculate_status(
            value,
            reference_range,
        )

        # -------------------------------------------------
        # Reference display
        # -------------------------------------------------

        if reference_text:

            reference_display = (
                reference_text.strip()
            )

        else:

            reference_display = ""

        # -------------------------------------------------
        # Prevent duplicates
        # -------------------------------------------------

        duplicate_key = (
            clean_label(
                matched_test_name
            ).lower(),
            str(value),
            reference_display,
        )

        if duplicate_key in seen:
            continue

        seen.add(
            duplicate_key
        )

        results.append(
            {
                "label": clean_label(
                    matched_test_name
                ),
                "value": display_value,
                "status": status,
                "referenceRange": (
                    reference_display
                    or None
                ),
            }
        )

    return results


# =========================================================
# FALLBACK EXTRACTION
# =========================================================
#
# Some PDFs extract their table text in an unusual order.
# This fallback handles common "test value reference"
# patterns without scanning every random number in a PDF.
# =========================================================

def fallback_extract_results(
    text: str,
) -> List[dict]:

    results = []

    for test in KNOWN_TESTS:

        pattern = re.compile(
            rf"{re.escape(test)}"
            rf".{{0,150}}?"
            rf"(-?\d+(?:\.\d+)?)"
            rf"\s*"
            rf"([a-zA-Z%/]+)?"
            rf".{{0,100}}?"
            rf"(-?\d+(?:\.\d+)?)"
            rf"\s*(?:-|–|—|to)"
            rf"\s*(-?\d+(?:\.\d+)?)",
            re.IGNORECASE | re.DOTALL,
        )

        match = pattern.search(
            text
        )

        if not match:
            continue

        try:

            value = float(
                match.group(1)
            )

            unit = (
                match.group(2)
                or ""
            )

            low = float(
                match.group(3)
            )

            high = float(
                match.group(4)
            )

        except ValueError:

            continue

        if low > high:
            low, high = high, low

        status = calculate_status(
            value,
            (low, high),
        )

        display_value = (
            f"{int(value) if value.is_integer() else value}"
        )

        if unit:
            display_value += (
                f" {unit}"
            )

        results.append(
            {
                "label": test,
                "value": display_value,
                "status": status,
                "referenceRange": (
                    f"{low:g} - {high:g}"
                ),
            }
        )

    return results


# =========================================================
# PRECAUTIONS / WARNINGS
# =========================================================

def build_precautions(
    results: List[dict],
) -> dict:

    low_results = [
        item
        for item in results
        if item.get("status") == "LOW"
    ]

    high_results = [
        item
        for item in results
        if item.get("status") == "HIGH"
    ]

    unclassified_results = [
        item
        for item in results
        if item.get("status")
        == "UNCLASSIFIED"
    ]

    precautions = []

    # -----------------------------------------------------
    # LOW VALUES
    # -----------------------------------------------------

    if low_results:

        names = [
            item["label"]
            for item in low_results[:5]
        ]

        precautions.append(
            {
                "type": "attention",
                "title": "Some results are below the reference range",
                "message": (
                    f"{len(low_results)} result(s) "
                    "are below the provided reference range. "
                    "Examples: "
                    + ", ".join(names)
                    + ". These findings should be reviewed "
                      "with a healthcare professional "
                      "rather than interpreted in isolation."
                ),
            }
        )

    # -----------------------------------------------------
    # HIGH VALUES
    # -----------------------------------------------------

    if high_results:

        names = [
            item["label"]
            for item in high_results[:5]
        ]

        precautions.append(
            {
                "type": "attention",
                "title": "Some results are above the reference range",
                "message": (
                    f"{len(high_results)} result(s) "
                    "are above the provided reference range. "
                    "Examples: "
                    + ", ".join(names)
                    + ". Discuss abnormal findings "
                      "with a qualified healthcare professional."
                ),
            }
        )

    # -----------------------------------------------------
    # UNCLASSIFIED
    # -----------------------------------------------------

    if unclassified_results:

        precautions.append(
            {
                "type": "info",
                "title": "Some results could not be classified",
                "message": (
                    f"{len(unclassified_results)} result(s) "
                    "did not have a reliable numeric reference "
                    "range, so their status could not be "
                    "determined automatically."
                ),
            }
        )

    # -----------------------------------------------------
    # OVERALL PRECAUTION
    # -----------------------------------------------------

    if low_results or high_results:

        precautions.append(
            {
                "type": "clinical",
                "title": "Medical review recommended",
                "message": (
                    "Do not change medicines, supplements, "
                    "diet or treatment solely based on this "
                    "automated analysis. Use the reference "
                    "ranges printed by the laboratory and "
                    "discuss concerning results with a "
                    "qualified healthcare professional."
                ),
            }
        )

    return {
        "precautions": precautions,
        "requiresMedicalReview": bool(
            low_results
            or high_results
        ),
        "promptMedicalReview": False,
    }


# =========================================================
# INSIGHT
# =========================================================

def build_insight(
    results: List[dict],
) -> str:

    total = len(results)

    low = sum(
        1
        for item in results
        if item.get("status") == "LOW"
    )

    high = sum(
        1
        for item in results
        if item.get("status") == "HIGH"
    )

    normal = sum(
        1
        for item in results
        if item.get("status") == "NORMAL"
    )

    unclassified = sum(
        1
        for item in results
        if item.get("status")
        == "UNCLASSIFIED"
    )

    message = (
        "Medical report analyzed successfully. "
        f"{total} test result(s) were extracted."
    )

    if low:
        message += (
            f" {low} value(s) are below the "
            "provided reference range."
        )

    if high:
        message += (
            f" {high} value(s) are above the "
            "provided reference range."
        )

    if normal:
        message += (
            f" {normal} value(s) fall within the "
            "provided reference range."
        )

    if unclassified:
        message += (
            f" {unclassified} value(s) could not "
            "be classified because a reliable "
            "numeric reference range was not available."
        )

    return message


# =========================================================
# ANALYZE REPORT
# =========================================================

@router.post(
    "/analyze-report/"
)
async def analyze_report(
    file: UploadFile = File(...),
):

    filename = file.filename or "uploaded-file"

    extension = os.path.splitext(
        filename
    )[1].lower()

    allowed_extensions = {
        ".pdf",
        ".txt",
        ".csv",
    }

    if extension not in allowed_extensions:

        raise HTTPException(
            status_code=400,
            detail=(
                "Please upload a PDF, TXT or CSV file."
            ),
        )

    # -----------------------------------------------------
    # Extract text
    # -----------------------------------------------------

    text = await extract_text_from_upload(
        file
    )

    text = normalize_text(
        text
    )

    if not text:

        raise HTTPException(
            status_code=400,
            detail=(
                "No readable text was found in the "
                "uploaded document."
            ),
        )

    # -----------------------------------------------------
    # IMPORTANT:
    #
    # Detect whether the document is actually medical
    # BEFORE extracting numeric values.
    # -----------------------------------------------------

    detection = detect_medical_document(
        text
    )

    if not detection["isMedical"]:

        return {
            "success": False,
            "fileName": filename,
            "kind": "document",
            "isMedicalReport": False,

            "insight": (
                "This document does not appear to be "
                "a medical or laboratory report. "
                "No medical test results were generated."
            ),

            "extracted": [],

            "summary": {
                "totalTests": 0,
                "low": 0,
                "high": 0,
                "normal": 0,
                "unclassified": 0,
            },

            "precautions": [
                {
                    "type": "document",
                    "title": "Unsupported document type",
                    "message": (
                        "The uploaded file appears to be "
                        "a general document rather than a "
                        "medical report. Please upload a "
                        "blood test, laboratory report, "
                        "discharge summary or other "
                        "medical document."
                    ),
                }
            ],

            "requiresMedicalReview": False,

            "promptMedicalReview": False,

            "disclaimer": (
                "Only medical-document screening is "
                "supported by this feature. This system "
                "does not diagnose diseases."
            ),
        }

    # -----------------------------------------------------
    # Extract medical results
    # -----------------------------------------------------

    results = extract_medical_results(
        text
    )

    # -----------------------------------------------------
    # Fallback if the PDF layout is unusual
    # -----------------------------------------------------

    if len(results) < 1:

        results = fallback_extract_results(
            text
        )

    # -----------------------------------------------------
    # Medical document but no reliable test results
    # -----------------------------------------------------

    if len(results) < 1:

        return {
            "success": True,
            "fileName": filename,
            "kind": "report",
            "isMedicalReport": True,

            "insight": (
                "The uploaded document appears to be "
                "medical, but no reliable numeric laboratory "
                "results with reference ranges could be "
                "extracted automatically."
            ),

            "extracted": [],

            "summary": {
                "totalTests": 0,
                "low": 0,
                "high": 0,
                "normal": 0,
                "unclassified": 0,
            },

            "precautions": [
                {
                    "type": "info",
                    "title": "Manual review recommended",
                    "message": (
                        "The document may contain medical "
                        "information that could not be "
                        "reliably extracted automatically. "
                        "Please review the original document "
                        "or discuss it with a healthcare "
                        "professional."
                    ),
                }
            ],

            "requiresMedicalReview": True,

            "promptMedicalReview": False,

            "disclaimer": (
                "This automated report analysis is for "
                "informational and screening assistance "
                "only. It does not replace evaluation by "
                "a qualified healthcare professional."
            ),
        }

    # -----------------------------------------------------
    # Summary
    # -----------------------------------------------------

    total_tests = len(
        results
    )

    low_count = sum(
        1
        for item in results
        if item.get("status") == "LOW"
    )

    high_count = sum(
        1
        for item in results
        if item.get("status") == "HIGH"
    )

    normal_count = sum(
        1
        for item in results
        if item.get("status") == "NORMAL"
    )

    unclassified_count = sum(
        1
        for item in results
        if item.get("status")
        == "UNCLASSIFIED"
    )

    # -----------------------------------------------------
    # Dynamic precautions
    # -----------------------------------------------------

    precaution_data = build_precautions(
        results
    )

    # -----------------------------------------------------
    # Dynamic insight
    # -----------------------------------------------------

    insight = build_insight(
        results
    )

    # -----------------------------------------------------
    # Final response
    # -----------------------------------------------------

    return {
        "success": True,

        "fileName": filename,

        "kind": "report",

        "isMedicalReport": True,

        "insight": insight,

        "extracted": results,

        "summary": {
            "totalTests": total_tests,
            "low": low_count,
            "high": high_count,
            "normal": normal_count,
            "unclassified": unclassified_count,
        },

        "precautions":
            precaution_data[
                "precautions"
            ],

        "requiresMedicalReview":
            precaution_data[
                "requiresMedicalReview"
            ],

        "promptMedicalReview":
            precaution_data[
                "promptMedicalReview"
            ],

        "disclaimer": (
            "This automated report analysis is for "
            "informational and screening assistance "
            "only. It does not replace evaluation by "
            "a qualified healthcare professional."
        ),
    }