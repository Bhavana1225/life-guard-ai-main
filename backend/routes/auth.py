
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, Field
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError
from pymongo.errors import DuplicateKeyError

from database import db

router = APIRouter(prefix="/auth", tags=["Authentication"])

users_collection = db["users"]
password_hasher = PasswordHasher()

# Ensure email addresses are unique
users_collection.create_index("email", unique=True)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


@router.post("/register")
def register(data: RegisterRequest):
    name = data.name.strip()
    email = str(data.email).strip().lower()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Name cannot be empty."
        )

    existing_user = users_collection.find_one(
        {"email": email}
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    hashed_password = password_hasher.hash(data.password)

    user = {
        "name": name,
        "email": email,
        "password_hash": hashed_password
    }

    try:
        result = users_collection.insert_one(user)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    return {
        "id": str(result.inserted_id),
        "name": name,
        "email": email
    }


@router.post("/login")
def login(data: LoginRequest):
    email = str(data.email).strip().lower()

    user = users_collection.find_one(
        {"email": email}
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    try:
        password_hasher.verify(
            user["password_hash"],
            data.password
        )
    except (VerifyMismatchError, VerificationError):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    if password_hasher.check_needs_rehash(
        user["password_hash"]
    ):
        users_collection.update_one(
            {"_id": user["_id"]},
            {"$set": {
                "password_hash": password_hasher.hash(
                    data.password
                )
            }}
        )

    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"]
    }
