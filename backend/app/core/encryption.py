"""
Fernet-based field-level encryption layer.

Card numbers and other sensitive fields are encrypted at rest using
authenticated symmetric encryption. Decryption is gated by the ABAC
policy engine -- never called directly from API handlers.
"""

import os

from cryptography.fernet import Fernet

from ..config import settings

_fernet_instance: Fernet | None = None


def _get_fernet() -> Fernet:
    global _fernet_instance
    if _fernet_instance is not None:
        return _fernet_instance

    key = settings.FERNET_KEY
    if not key:
        key = os.environ.get("FERNET_KEY", "")
    if not key:
        key = Fernet.generate_key().decode()
        settings.FERNET_KEY = key
    if isinstance(key, str):
        key = key.encode()
    _fernet_instance = Fernet(key)
    return _fernet_instance


def encrypt_field(plaintext: str) -> str:
    f = _get_fernet()
    return f.encrypt(plaintext.encode()).decode()


def decrypt_field(ciphertext: str) -> str:
    f = _get_fernet()
    return f.decrypt(ciphertext.encode()).decode()


def mask_card_number(card_number: str) -> str:
    """Return masked version showing only last 4 digits."""
    if len(card_number) < 4:
        return "****"
    return "*" * (len(card_number) - 4) + card_number[-4:]
