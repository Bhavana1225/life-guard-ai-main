
import os
from pathlib import Path
from pymongo import MongoClient
from dotenv import load_dotenv

# Load the .env file from the backend folder
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

MONGODB_URL = os.getenv("MONGODB_URL")

if not MONGODB_URL:
    raise ValueError("MONGODB_URL is missing from backend/.env")

client = MongoClient(
    MONGODB_URL,
    serverSelectionTimeoutMS=5000
)

db = client["lifeguard_ai"]

def test_connection():
    try:
        client.admin.command("ping")
        print("MongoDB Atlas connected successfully!")
        print("Database:", db.name)
    except Exception as e:
        print("MongoDB connection failed:", e)
