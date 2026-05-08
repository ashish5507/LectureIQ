"""
LectureIQ — Database
Initializes Supabase clients for both service-role (backend operations)
and anon-key (auth-related operations) usage.
"""

from supabase import create_client, Client
from config import get_settings


def get_supabase_client() -> Client:
    """
    Returns a Supabase client using the service role key.
    Use this for all backend operations that need full database access.
    """
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_service_key)


def get_supabase_auth_client() -> Client:
    """
    Returns a Supabase client using the anon key.
    Use this for auth operations where RLS policies should apply.
    """
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_anon_key)
