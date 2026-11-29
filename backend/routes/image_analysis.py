import os

import numpy as np
import tensorflow as tf

from fastapi import APIRouter, File, UploadFile, HTTPException
from PIL import Image
from io import BytesIO


router = APIRouter(
    prefix="/analyze-image",
    tags=["Medical Image Analysis"]
)


# ============================================================
# MODEL CONFIGURATION
# ============================================================

BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

MODEL_PATH = os.path.join(
    BASE_DIR,
    "dl",
    "models",
    "skin_disease_model.keras"
)

IMG_SIZE = (224, 224)


# Same order used during training
CLASS_NAMES = [
    "akiec",
    "bcc",
    "bkl",
    "df",
    "mel",
    "nv",
    "vasc"
]


CLASS_DESCRIPTIONS = {
    "akiec": "Actinic keratosis / intraepithelial carcinoma",
    "bcc": "Basal cell carcinoma",
    "bkl": "Benign keratosis",
    "df": "Dermatofibroma",
    "mel": "Melanoma",
    "nv": "Melanocytic nevus",
    "vasc": "Vascular lesion"
}


# ============================================================
# LOAD MODEL
# ============================================================

print("=" * 60)
print("LOADING LIFEGAURD AI DEEP LEARNING MODEL")
print("=" * 60)

if not os.path.exists(MODEL_PATH):
    print("ERROR: Model not found:")
    print(MODEL_PATH)
    model = None
else:
    model = tf.keras.models.load_model(MODEL_PATH)

    print("Model loaded successfully.")
    print("Model path:")
    print(MODEL_PATH)


# ============================================================
# IMAGE PREPROCESSING
# ============================================================

def preprocess_image(image_bytes: bytes):

    try:
        image = Image.open(
            BytesIO(image_bytes)
        )

        # Convert to RGB
        image = image.convert("RGB")

        # Resize exactly as during training
        image = image.resize(
            IMG_SIZE
        )

        # Convert to NumPy
        image_array = np.array(
            image,
            dtype=np.float32
        )

        # Same normalization used during training
        image_array = image_array / 255.0

        # Add batch dimension
        image_array = np.expand_dims(
            image_array,
            axis=0
        )

        return image_array

    except Exception as e:

        raise HTTPException(
            status_code=400,
            detail=f"Invalid image: {str(e)}"
        )


# ============================================================
# IMAGE ANALYSIS ENDPOINT
# ============================================================

@router.post("/")
async def analyze_image(
    file: UploadFile = File(...)
):

    if model is None:

        raise HTTPException(
            status_code=500,
            detail="Deep learning model is not loaded."
        )


    # Check file type
    allowed_types = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ]

    if file.content_type not in allowed_types:

        raise HTTPException(
            status_code=400,
            detail="Please upload a JPG, PNG or WEBP image."
        )


    # Read uploaded image
    image_bytes = await file.read()


    # Basic file size protection
    if len(image_bytes) > 15 * 1024 * 1024:

        raise HTTPException(
            status_code=400,
            detail="Image must be smaller than 15 MB."
        )


    # Preprocess
    image_array = preprocess_image(
        image_bytes
    )


    # ========================================================
    # PREDICTION
    # ========================================================

    predictions = model.predict(
        image_array,
        verbose=0
    )[0]


    predicted_index = int(
        np.argmax(predictions)
    )

    predicted_class = CLASS_NAMES[
        predicted_index
    ]

    confidence = float(
        predictions[predicted_index]
    )


    # ========================================================
    # TOP 3 PREDICTIONS
    # ========================================================

    top_indices = np.argsort(
        predictions
    )[::-1][:3]


    top_predictions = []

    for index in top_indices:

        class_name = CLASS_NAMES[
            int(index)
        ]

        probability = float(
            predictions[index]
        )

        top_predictions.append({
            "condition": class_name,
            "description": CLASS_DESCRIPTIONS[
                class_name
            ],
            "confidence": round(
                probability * 100,
                2
            )
        })


    # ========================================================
    # RESPONSE
    # ========================================================

    return {

        "success": True,

        "fileName": file.filename,

        "prediction": {
            "condition": predicted_class,
            "description": CLASS_DESCRIPTIONS[
                predicted_class
            ],
            "confidence": round(
                confidence * 100,
                2
            )
        },

        "topPredictions": top_predictions,

        "disclaimer":
            "This AI result is for screening assistance only and should not replace evaluation by a qualified healthcare professional."
    }