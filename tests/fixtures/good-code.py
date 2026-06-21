"""User profile management module.

This module demonstrates good code readability practices:
- Clear, semantic naming
- Functions with docstrings
- Short, focused functions
- Proper error handling
- PEP 8 compliant formatting
"""

import logging
from typing import Optional
from dataclasses import dataclass

logger = logging.getLogger(__name__)

MAX_RETRY_COUNT = 3
DEFAULT_TIMEOUT_SECONDS = 30


@dataclass
class UserProfile:
    """Represents a user profile with essential fields."""
    user_id: str
    display_name: str
    email: str
    is_active: bool = True
    login_count: int = 0


def fetch_user_profile(user_id: str) -> Optional[UserProfile]:
    """Retrieve a user profile from the database by ID.

    Args:
        user_id: The unique identifier for the user.

    Returns:
        UserProfile if found, None otherwise.

    Raises:
        ValueError: If user_id is empty.
        ConnectionError: If the database is unreachable.
    """
    if not user_id:
        raise ValueError("user_id must not be empty")

    try:
        with open(f"/data/users/{user_id}.json", "r") as file:
            raw_data = file.read()
    except FileNotFoundError:
        logger.warning("User profile not found: %s", user_id)
        return None
    except IOError as error:
        logger.error("Failed to read user profile: %s", error)
        raise ConnectionError(f"Database unreachable: {error}") from error

    return parse_profile_data(raw_data)


def parse_profile_data(raw_data: str) -> UserProfile:
    """Parse raw JSON data into a UserProfile object."""
    import json

    try:
        data = json.loads(raw_data)
    except json.JSONDecodeError as error:
        logger.error("Invalid profile data: %s", error)
        raise ValueError(f"Corrupted user profile data: {error}") from error

    return UserProfile(
        user_id=data["user_id"],
        display_name=data.get("display_name", "Unknown"),
        email=data["email"],
        is_active=data.get("is_active", True),
        login_count=data.get("login_count", 0),
    )


def is_premium_user(profile: UserProfile) -> bool:
    """Check if a user has premium status based on login count."""
    PREMIUM_THRESHOLD = 100
    return profile.login_count >= PREMIUM_THRESHOLD
