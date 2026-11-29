from fastapi import APIRouter
from pydantic import BaseModel
import joblib
import os


router = APIRouter()


# =========================================================
# LOAD KIDNEY MODEL
# =========================================================

BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.abspath(__file__)
    )
)


MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "kidney_model.pkl"
)


kidney_model = joblib.load(
    MODEL_PATH
)
print("Kidney classes:", kidney_model.classes_)

# =========================================================
# KIDNEY INPUT
# =========================================================

class KidneyInput(BaseModel):

    age: float
    bp: float
    sg: float
    al: float
    su: float

    rbc: int
    pc: int
    pcc: int
    ba: int

    bgr: float
    bu: float
    sc: float

    sod: float
    pot: float

    hemo: float
    pcv: float
    wc: float
    rc: float

    htn: int
    dm: int
    cad: int

    appet: int
    pe: int
    ane: int


# =========================================================
# KIDNEY PREDICTION
# =========================================================

@router.post("/predict/kidney")
def predict_kidney(
    data: KidneyInput
):

    # =====================================================
    # MODEL FEATURE ORDER
    # =====================================================
    #
    # The kidney model expects exactly these 24 features:
    #
    # 1.  age
    # 2.  bp
    # 3.  sg
    # 4.  al
    # 5.  su
    # 6.  rbc
    # 7.  pc
    # 8.  pcc
    # 9.  ba
    # 10. bgr
    # 11. bu
    # 12. sc
    # 13. sod
    # 14. pot
    # 15. hemo
    # 16. pcv
    # 17. wc
    # 18. rc
    # 19. htn
    # 20. dm
    # 21. cad
    # 22. appet
    # 23. pe
    # 24. ane
    #
    # =====================================================

    features = [[

        data.age,
        data.bp,
        data.sg,
        data.al,
        data.su,

        data.rbc,
        data.pc,
        data.pcc,
        data.ba,

        data.bgr,
        data.bu,
        data.sc,

        data.sod,
        data.pot,

        data.hemo,
        data.pcv,
        data.wc,
        data.rc,

        data.htn,
        data.dm,
        data.cad,

        data.appet,
        data.pe,
        data.ane,

    ]]


    # =====================================================
    # DEBUG INFORMATION
    # =====================================================

    print()
    print("==============================================")
    print("           KIDNEY MODEL INPUT")
    print("==============================================")

    print("FEATURES:")
    print(features)

    print()
    print("MODEL CLASSES:")
    print(kidney_model.classes_)

    print()
    print("MODEL FEATURES:")
    print(kidney_model.feature_names_)

    print("==============================================")


    # =====================================================
    # RAW MODEL PREDICTION
    # =====================================================

    raw_prediction = int(
        kidney_model.predict(
            features
        )[0]
    )


    # =====================================================
    # RAW PROBABILITIES
    # =====================================================

    probabilities = (
        kidney_model.predict_proba(
            features
        )[0]
    )


    # =====================================================
    # IMPORTANT CLASS MAPPING
    # =====================================================
    #
    # Your trained model has:
    #
    # CLASS 0 = KIDNEY DISEASE / ABNORMAL
    # CLASS 1 = NORMAL / NO KIDNEY DISEASE
    #
    # Therefore:
    #
    # raw_prediction == 0
    #       -> Kidney Disease
    #
    # raw_prediction == 1
    #       -> Normal
    #
    # DO NOT INVERT raw_prediction.
    #
    # =====================================================

    abnormal_probability = float(
        probabilities[0]
    )


    normal_probability = float(
        probabilities[1]
    )


    # =====================================================
    # KIDNEY DISEASE RISK PERCENTAGE
    # =====================================================

    risk_percentage = (
        abnormal_probability * 100
    )


    # =====================================================
    # KIDNEY DISEASE LABEL
    # =====================================================

    if raw_prediction == 0:

        prediction_label = "Positive"

    else:

        prediction_label = "Negative"


    # =====================================================
    # RISK LEVEL
    # =====================================================

    if risk_percentage >= 70:

        risk_level = "High"

    elif risk_percentage >= 40:

        risk_level = "Moderate"

    else:

        risk_level = "Low"


    # =====================================================
    # DEBUG OUTPUT
    # =====================================================

    print()
    print("==============================================")
    print("           KIDNEY PREDICTION")
    print("==============================================")

    print(
        "Raw Model Prediction:",
        raw_prediction
    )

    print(
        "Normal Probability:",
        normal_probability
    )

    print(
        "Kidney Disease Probability:",
        abnormal_probability
    )

    print(
        "Kidney Disease Risk Percentage:",
        round(
            risk_percentage,
            2
        )
    )

    print(
        "Prediction:",
        prediction_label
    )

    print(
        "Risk Level:",
        risk_level
    )

    print("==============================================")
    print()


    # =====================================================
    # RESPONSE
    # =====================================================
    #
    # IMPORTANT:
    #
    # Send the ORIGINAL raw model prediction.
    #
    # 0 = Kidney disease
    # 1 = Normal
    #
    # Do NOT do:
    #
    # 1 if raw_prediction == 0 else 0
    #
    # because that reverses the model's class meaning.
    #
    # =====================================================

    return {

        "prediction":
            raw_prediction,

        "probability":
            round(
                abnormal_probability,
                4
            ),

        "risk_percentage":
            round(
                risk_percentage,
                2
            ),

        "risk_level":
            risk_level,

        "prediction_label":
            prediction_label,

        "normal_probability":
            round(
                normal_probability,
                4
            ),

        "kidney_disease_probability":
            round(
                abnormal_probability,
                4
            ),

    }