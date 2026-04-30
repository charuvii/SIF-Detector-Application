"""Tests for Fernet encryption and field masking."""

from app.core.encryption import encrypt_field, decrypt_field, mask_card_number


def test_encrypt_decrypt_roundtrip():
    original = "4532015112830366"
    encrypted = encrypt_field(original)
    assert encrypted != original
    decrypted = decrypt_field(encrypted)
    assert decrypted == original


def test_encrypted_values_differ():
    """Fernet includes a timestamp, so encrypting the same value twice produces different ciphertexts."""
    v1 = encrypt_field("test")
    v2 = encrypt_field("test")
    assert v1 != v2
    assert decrypt_field(v1) == decrypt_field(v2)


def test_mask_card_number():
    assert mask_card_number("4532015112830366") == "************0366"
    assert mask_card_number("1234") == "1234"
    assert mask_card_number("12") == "****"
