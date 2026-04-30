from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User
from ..models.financial import Card
from ..models.audit import AccessLog
from ..schemas.secure import DecryptResponse, CardViewResponse, AuditLogEntry
from ..core.encryption import decrypt_field, mask_card_number
from ..core.access_control import evaluate_access
from .auth import get_current_user

router = APIRouter(prefix="/api/secure", tags=["Secure Access"])


def _log_access(db: Session, user: User, resource_type: str, resource_id: str,
                action: str, result: bool):
    log = AccessLog(
        user_id=user.id,
        username=user.username,
        user_role=user.role,
        resource_type=resource_type,
        resource_id=resource_id,
        action=action,
        policy_result=result,
    )
    db.add(log)
    db.commit()


@router.post("/decrypt/{card_token}", response_model=DecryptResponse)
def decrypt_card(
    card_token: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user_attrs = {"role": current_user.role}
    granted = evaluate_access(user_attrs, "card_number")

    _log_access(db, current_user, "card_number", card_token, "decrypt", granted)

    if not granted:
        return DecryptResponse(
            card_token=card_token,
            card_number="ACCESS DENIED",
            access_granted=False,
            message=f"Role '{current_user.role}' is not authorized to decrypt card numbers. "
                    f"Required: fraud_analyst or auditor.",
        )

    card = db.query(Card).filter(Card.card_number_token == card_token).first()
    if not card:
        raise HTTPException(404, "Card not found")

    plaintext = decrypt_field(card.card_number_encrypted)
    return DecryptResponse(
        card_token=card_token,
        card_number=plaintext,
        access_granted=True,
        message="Decryption authorized. Access logged for audit.",
    )


@router.get("/card/{card_token}/view", response_model=CardViewResponse)
def view_card(
    card_token: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    card = db.query(Card).filter(Card.card_number_token == card_token).first()
    if not card:
        raise HTTPException(404, "Card not found")

    user_attrs = {"role": current_user.role}
    can_see_card = evaluate_access(user_attrs, "card_number")
    can_see_exposure = evaluate_access(user_attrs, "dark_web_exposure")
    can_see_limit = evaluate_access(user_attrs, "credit_limit")

    _log_access(db, current_user, "card_view", card_token, "view", can_see_card)

    if can_see_card:
        card_display = decrypt_field(card.card_number_encrypted)
        access_level = "full"
    else:
        plaintext = decrypt_field(card.card_number_encrypted)
        card_display = mask_card_number(plaintext)
        access_level = "masked"

    return CardViewResponse(
        card_token=card_token,
        card_number_display=card_display,
        card_type=card.card_type,
        card_brand=card.card_brand,
        credit_limit=card.credit_limit if can_see_limit else None,
        dark_web_exposure=card.dark_web_exposure if can_see_exposure else None,
        access_level=access_level,
    )


@router.get("/audit-log", response_model=list[AuditLogEntry])
def get_audit_log(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user_attrs = {"role": current_user.role}
    if not evaluate_access(user_attrs, "audit_log"):
        raise HTTPException(403, "Not authorized to view audit logs")

    offset = (page - 1) * page_size
    logs = (
        db.query(AccessLog)
        .order_by(AccessLog.timestamp.desc())
        .offset(offset)
        .limit(page_size)
        .all()
    )
    return [AuditLogEntry.model_validate(log) for log in logs]
