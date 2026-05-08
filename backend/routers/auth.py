"""
LectureIQ — Auth Router
Handles user registration, login, logout, and session management
via Supabase Auth.
"""

from fastapi import APIRouter, HTTPException, Request, Depends
from models.user import UserSignupRequest, UserLoginRequest, UserResponse, AuthResponse
from database import get_supabase_auth_client, get_supabase_client

router = APIRouter(prefix="/api/auth", tags=["auth"])


def get_current_user_id(request: Request) -> str:
    """
    Extract and validate the current user from the Authorization header.
    The frontend sends the Supabase access token as a Bearer token.
    """
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = auth_header.replace("Bearer ", "")

    try:
        supabase = get_supabase_auth_client()
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        return user_response.user.id
    except Exception as e:
        if "401" in str(e) or "invalid" in str(e).lower():
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        raise HTTPException(status_code=401, detail="Authentication failed")


@router.post("/signup", response_model=AuthResponse)
async def signup(body: UserSignupRequest):
    """
    Register a new user with email and password.
    Creates the user in Supabase Auth and stores profile data.
    """
    try:
        supabase = get_supabase_auth_client()

        auth_response = supabase.auth.sign_up({
            "email": body.email,
            "password": body.password,
            "options": {
                "data": {
                    "full_name": body.full_name,
                }
            }
        })

        if not auth_response.user:
            raise HTTPException(status_code=400, detail="Failed to create account")

        db = get_supabase_client()
        db.table("users").upsert({
            "id": auth_response.user.id,
            "email": body.email,
            "full_name": body.full_name,
        }).execute()

        return AuthResponse(
            user=UserResponse(
                id=auth_response.user.id,
                email=body.email,
                full_name=body.full_name,
                avatar_url=None,
                created_at=str(auth_response.user.created_at) if auth_response.user.created_at else None,
            ),
            access_token=auth_response.session.access_token if auth_response.session else "",
            refresh_token=auth_response.session.refresh_token if auth_response.session else "",
        )

    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "already registered" in error_msg.lower() or "already exists" in error_msg.lower():
            raise HTTPException(status_code=409, detail="An account with this email already exists")
        raise HTTPException(status_code=500, detail=f"Signup failed: {error_msg}")


@router.post("/login", response_model=AuthResponse)
async def login(body: UserLoginRequest):
    """
    Authenticate a user with email and password.
    Returns access and refresh tokens on success.
    """
    try:
        supabase = get_supabase_auth_client()

        auth_response = supabase.auth.sign_in_with_password({
            "email": body.email,
            "password": body.password,
        })

        if not auth_response.user or not auth_response.session:
            raise HTTPException(status_code=401, detail="Invalid email or password")

        db = get_supabase_client()
        profile = db.table("users").select("*").eq("id", auth_response.user.id).single().execute()

        full_name = None
        avatar_url = None
        if profile.data:
            full_name = profile.data.get("full_name")
            avatar_url = profile.data.get("avatar_url")

        return AuthResponse(
            user=UserResponse(
                id=auth_response.user.id,
                email=body.email,
                full_name=full_name,
                avatar_url=avatar_url,
                created_at=str(auth_response.user.created_at) if auth_response.user.created_at else None,
            ),
            access_token=auth_response.session.access_token,
            refresh_token=auth_response.session.refresh_token,
        )

    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "invalid" in error_msg.lower() or "credentials" in error_msg.lower():
            raise HTTPException(status_code=401, detail="Invalid email or password")
        raise HTTPException(status_code=500, detail=f"Login failed: {error_msg}")


@router.post("/logout")
async def logout(request: Request):
    """Sign the user out and invalidate their session."""
    try:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            supabase = get_supabase_auth_client()
            supabase.auth.sign_out()
        return {"message": "Logged out successfully"}
    except Exception:
        return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_me(request: Request):
    """Get the currently authenticated user's profile."""
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()
        result = db.table("users").select("*").eq("id", user_id).single().execute()

        if not result.data:
            raise HTTPException(status_code=404, detail="User profile not found")

        return UserResponse(
            id=result.data["id"],
            email=result.data["email"],
            full_name=result.data.get("full_name"),
            avatar_url=result.data.get("avatar_url"),
            created_at=result.data.get("created_at"),
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch profile: {str(e)}")
