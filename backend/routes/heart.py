from fastapi import APIRouter
from pydantic import BaseModel
import joblib

router = APIRouter()

# Load Heart Disease Model
heart_model = joblib.load("models/heart_model.pkl")
print("Heart classes:", heart_model.classes_)


class HeartInput(BaseModel):
    age: float
    sex: int
    dataset: int
    cp: int
    trestbps: float
    chol: float
    fbs: int
    restecg: int
    thalch: float
    exang: int
    oldpeak: float
    slope: int


@router.post("/predict/heart")
def predict_heart(data: HeartInput):

    # IMPORTANT:
    # The saved heart_model.pkl was trained with exactly
    # these 12 features and in this exact order.

    features = [[
        data.age,
        data.sex,
        data.dataset,
        data.cp,
        data.trestbps,
        data.chol,
        data.fbs,
        data.restecg,
        data.thalch,
        data.exang,
        data.oldpeak,
        data.slope
    ]]

    # Prediction
    prediction = heart_model.predict(features)[0]

    # Probability
    probabilities = heart_model.predict_proba(features)[0]

    # Probability of positive class
    risk_probability = float(probabilities[1])

    # Risk level
    if risk_probability >= 0.70:
        risk_level = "High"
    elif risk_probability >= 0.40:
        risk_level = "Moderate"
    else:
        risk_level = "Low"

    return {
        "prediction": int(prediction),
        "probability": round(risk_probability, 4),
        "risk_percentage": round(risk_probability * 100, 2),
        "risk_level": risk_level
    }