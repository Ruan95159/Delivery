from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models
import schemas
from auth import require_role

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])

@router.get("/orders", response_model=List[schemas.OrderResponse])
def get_all_orders(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["admin"]))
):
    # Retrieve all orders in chronological order
    return db.query(models.Order).order_by(models.Order.created_at.desc()).all()

@router.put("/orders/{order_id}/resolve", response_model=schemas.OrderResponse)
def resolve_order(
    order_id: str,
    resolve_in: schemas.OrderResolve,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["admin"]))
):
    # Fetch order
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到該訂單")
    
    # Update status and notes
    order.status = resolve_in.status
    if resolve_in.notes:
        timestamp = resolve_in.notes + f"\n[管理員 {current_user.name} 於系統排解為 {resolve_in.status}]"
        if order.notes:
            order.notes = order.notes + "\n\n" + timestamp
        else:
            order.notes = timestamp
            
    db.commit()
    db.refresh(order)
    return order
