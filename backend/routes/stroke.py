
from fastapi import APIRouter
from pydantic import BaseModel
import joblib

router = APIRouter()

stroke_model = joblib.load("models/stroke_model.pkl")
print("Stroke classes:", stroke_model.classes_)


class StrokeInput(BaseModel):
    gender: int
    age: float
    hypertension: int
    heart_disease: int
    ever_married: int
    work_type: int
    Residence_type: int
    avg_glucose_level: float
    bmi: float
    smoking_status: int


@router.post("/predict/stroke")
def predict_stroke(data: StrokeInput):
    features = [[
        data.gender,
        data.age,
        data.hypertension,
        data.heart_disease,
        data.ever_married,
        data.work_type,
        data.Residence_type,
        data.avg_glucose_level,
        data.bmi,
        data.smoking_status,
    ]]

    prediction = int(stroke_model.predict(features)[0])

    # Probability calculated by the trained model
    probabilities = stroke_model.predict_proba(features)[0]
    classes = list(stroke_model.classes_)

    if 1 not in classes:
        raise ValueError("Positive stroke class 1 not found.")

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
