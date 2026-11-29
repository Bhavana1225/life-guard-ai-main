
from fastapi import APIRouter
from pydantic import BaseModel
import joblib

router = APIRouter()

diabetes_model = joblib.load("models/diabetes_model.pkl")
print("Diabetes classes:", diabetes_model.classes_)


class DiabetesInput(BaseModel):
    gender: int
    age: float
    hypertension: int
    heart_disease: int
    smoking_history: int
    bmi: float
    HbA1c_level: float
    blood_glucose_level: float


@router.post("/predict/diabetes")
def predict_diabetes(data: DiabetesInput):
    features = [[
        data.gender,
        data.age,
        data.hypertension,
        data.heart_disease,
        data.smoking_history,
        data.bmi,
        data.HbA1c_level,
        data.blood_glucose_level,
    ]]

    prediction = int(diabetes_model.predict(features)[0])

    # Probability calculated by the trained model
    probabilities = diabetes_model.predict_proba(features)[0]
    classes = list(diabetes_model.classes_)

    if 1 not in classes:
        raise ValueError("Positive diabetes class 1 not found.")

    risk_probability = float(probabilities[classes.index(1)])
    risk_percentage = round(risk_probability * 100, 2)

    if risk_percentage < 30:
        risk_level = "Low"
    elif risk_percentage < 60:
        risk_level = "Moderate"
    else:
        risk_level = "High"

    return {
        "prediction": prediction,
        "risk_probability": round(risk_probability, 4),
        "risk_percentage": risk_percentage,
        "risk_level": risk_level,
    }
