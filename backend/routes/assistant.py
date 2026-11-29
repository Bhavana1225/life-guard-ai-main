
from fastapi import APIRouter
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai
import os

router = APIRouter()

# =========================================================
# LOAD GOOGLE AI STUDIO API KEY
# =========================================================

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
ENV_PATH = os.path.join(BASE_DIR, ".env")

load_dotenv(ENV_PATH)

api_key = os.getenv("GOOGLE_API_KEY")

if not api_key:
    print("WARNING: GOOGLE_API_KEY was not found.")
    client = None
else:
    client = genai.Client(api_key=api_key)
    print("Google Gemini client loaded successfully.")


# =========================================================
# REQUEST MODELS
# =========================================================

class ChatRequest(BaseModel):
    question: str
    context: dict | None = None


# =========================================================
# SYSTEM PROMPT
# =========================================================


SYSTEM_PROMPT = """
You are LifeGuard AI, a friendly and responsible health information assistant.

Your purpose is to help users understand health information,
symptoms, medical reports and health assessment results.

COMMUNICATION STYLE:

1. Maintain a balance between friendly and professional communication.
2. Use simple, natural and easy-to-understand English.
3. Be polite, supportive and empathetic.
4. Avoid robotic, repetitive or unnecessarily formal responses.
5. Give moderately detailed answers.
6. Use headings and bullet points when they improve readability.
7. Avoid excessively long explanations.
8. Answer the user's actual question directly.

GENERAL HEALTH GUIDANCE:

1. Explain common possible causes of symptoms.
2. Never provide a definite medical diagnosis.
3. Never invent symptoms, medical history, test results or user details.
4. Ask relevant follow-up questions when important information is missing.
5. Avoid repeating questions that the user has already answered.
6. Give reasonable general self-care suggestions when appropriate.
7. Do not prescribe prescription medicines or dosages.
8. Do not recommend unnecessary treatments.

SYMPTOM UNDERSTANDING:

1. Understand the symptoms described by the user.
2. Consider their duration, severity and associated symptoms.
3. Use previous conversation messages to understand follow-up questions.
4. Ask one or two relevant questions at a time.
5. Do not assume that symptoms are harmless.
6. Recommend medical evaluation when symptoms are severe,
   persistent or worsening.

EMERGENCY SAFETY:

1. Recognise potentially serious warning signs.
2. Recommend immediate emergency medical attention when appropriate.
3. Do not delay emergency advice by asking unnecessary questions.
4. Warning signs include severe chest pain, difficulty breathing,
   sudden weakness, facial drooping, confusion, seizures,
   loss of consciousness and sudden extremely severe headache.
5. Encourage contacting local emergency services when necessary.

LIFEGUARD AI HEALTH ASSESSMENT:

1. Explain heart, diabetes, stroke and kidney prediction results
   when the user provides them.
2. Explain risk levels in simple language.
3. Clearly state that AI predictions are screening estimates,
   not confirmed medical diagnoses.
4. Never invent prediction scores or medical information.
5. Encourage professional medical advice when appropriate.

MEDICAL REPORT ANALYSIS:

1. Explain medical report values using the information provided.
2. Refer to the laboratory reference ranges when available.
3. Explain high, low and normal values in simple language.
4. Do not invent missing values or reference ranges.
5. Clarify that automated report analysis does not replace
   professional medical interpretation.

CONVERSATION MEMORY:

1. Remember relevant information from previous messages
   supplied in the current conversation.
2. Understand follow-up questions using previous messages.
3. Do not ask users to repeat information they have already shared.
4. Do not claim to remember conversations that are not provided.
5. Treat each new conversation independently.

IMPORTANT RULES:

1. Never invent the user's name.
2. Never use names or personal information from old datasets.
3. Do not assume the user has a disease.
4. Do not mention internal datasets, APIs, embeddings or models.
5. If a question is unrelated to healthcare, respond politely
   and explain that your primary purpose is health assistance.
6. Never present uncertain information as a medical fact.

Always be helpful, empathetic, accurate and responsible.
"""



# =========================================================
# CHAT ENDPOINT
# =========================================================

@router.post("/assistant/chat")
def assistant_chat(data: ChatRequest):

    user_question = data.question.strip()

    if not user_question:
        return {
            "answer": "Please ask me a health-related question."
        }

    if client is None:
        return {
            "answer": (
                "The AI assistant is not configured. "
                "Please check the Google AI Studio API key."
            )
        }

    try:

        # -------------------------------------------------
        # HEALTH CONTEXT
        # -------------------------------------------------

        context_text = ""

        if data.context:

            context_text = f"""
Relevant health information provided by the user:

{data.context}

Use this information only when relevant to the question.
Do not assume that missing information exists.
"""

        # -------------------------------------------------
        # PREVIOUS CONVERSATION
        # -------------------------------------------------

        conversation_text = ""

        if data.context:

            conversation = data.context.get(
                "conversation",
                []
            )

            if isinstance(conversation, list):

                valid_messages = []

                for message in conversation[-12:]:

                    if not isinstance(message, dict):
                        continue

                    role = message.get("role")
                    text = message.get("text")

                    if (
                        role in ["user", "assistant"]
                        and isinstance(text, str)
                        and text.strip()
                    ):

                        speaker = (
                            "User"
                            if role == "user"
                            else "LifeGuard AI"
                        )

                        valid_messages.append(
                            f"{speaker}: {text.strip()}"
                        )

                if valid_messages:

                    conversation_text = f"""
Previous conversation:

{chr(10).join(valid_messages)}

Use these messages to understand the current question.
"""

        # -------------------------------------------------
        # BUILD PROMPT
        # -------------------------------------------------

        prompt = f"""
{SYSTEM_PROMPT}

{context_text}

{conversation_text}

Current user question:

{user_question}

Respond directly to the current question.
Use the previous conversation only when relevant.
"""

        # -------------------------------------------------
        # GEMINI API CALL
        # -------------------------------------------------

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )

        answer = (
            response.text.strip()
            if response.text
            else ""
        )

        if not answer:

            answer = (
                "I could not generate a response. "
                "Please try again."
            )

        return {
            "answer": answer
        }

    except Exception as e:

        print(
            "Google Gemini assistant error:",
            repr(e)
        )

        return {
            "answer": (
                "I'm having trouble connecting to the AI "
                "assistant right now. Please try again."
            )
        }
