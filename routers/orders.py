from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models
import schemas
from auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/orders", tags=["orders"])

@router.post("", response_model=schemas.OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    order_in: schemas.OrderCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["consumer"]))
):
    # Verify shop exists
    shop = db.query(models.Shop).filter(models.Shop.id == order_in.shop_id).first()
    if not shop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到指定的店家")
    
    # Verify items exist and belong to the shop
    total_price = 0.0
    order_items_to_create = []
    
    for item in order_in.items:
        menu_item = db.query(models.MenuItem).filter(
            models.MenuItem.id == item.menu_item_id,
            models.MenuItem.shop_id == order_in.shop_id
        ).first()
        
        if not menu_item:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"商品 ID {item.menu_item_id} 不存在或不屬於該店家"
            )
        if not menu_item.is_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"商品 {menu_item.name} 目前已下架"
            )
        
        # Calculate item total
        item_total = float(menu_item.price) * item.quantity
        total_price += item_total
        
        # Prepare OrderItem record
        order_item = models.OrderItem(
            menu_item_id=menu_item.id,
            quantity=item.quantity,
            unit_price=menu_item.price
        )
        order_items_to_create.append(order_item)
        
    # Create Order
    db_order = models.Order(
        consumer_id=current_user.id,
        shop_id=order_in.shop_id,
        delivery_address=order_in.delivery_address,
        total_price=total_price,
        notes=order_in.notes,
        status="created",
        items=order_items_to_create
    )
    
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    return db_order

@router.put("/{order_id}/cancel", response_model=schemas.OrderResponse)
def cancel_order(
    order_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["consumer"]))
):
    # Fetch order
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到該訂單")
    
    # Authorization check
    if order.consumer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="您無權取消此訂單")
    
    # Status check (only created can be cancelled by consumer)
    if order.status != "created":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="訂單已被店家接受或處理中，無法取消"
        )
    
    # Update status
    order.status = "cancelled"
    db.commit()
    db.refresh(order)
    return order

@router.get("/consumer/my-orders", response_model=List[schemas.OrderResponse])
def get_consumer_orders(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["consumer"]))
):
    return db.query(models.Order).filter(models.Order.consumer_id == current_user.id).order_by(models.Order.created_at.desc()).all()

@router.get("/merchant/my-orders", response_model=List[schemas.OrderResponse])
def get_merchant_orders(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["merchant"]))
):
    # Find merchant's shop
    shop = db.query(models.Shop).filter(models.Shop.owner_id == current_user.id).first()
    if not shop:
        return []
    return db.query(models.Order).filter(models.Order.shop_id == shop.id).order_by(models.Order.created_at.desc()).all()

@router.get("/rider/lobby", response_model=List[schemas.OrderResponse])
def get_rider_lobby(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["rider"]))
):
    # List all orders that are ready for pickup and have no rider assigned
    return db.query(models.Order).filter(
        models.Order.status == "ready_for_pickup",
        models.Order.rider_id.is_(None)
    ).order_by(models.Order.created_at.desc()).all()

@router.get("/rider/my-orders", response_model=List[schemas.OrderResponse])
def get_rider_orders(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["rider"]))
):
    return db.query(models.Order).filter(models.Order.rider_id == current_user.id).order_by(models.Order.created_at.desc()).all()

@router.put("/{order_id}/status", response_model=schemas.OrderResponse)
def update_order_status(
    order_id: str,
    status_update: schemas.OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到該訂單")
    
    new_status = status_update.status
    
    # 1. Merchant actions: created -> preparing, preparing -> ready_for_pickup
    if new_status in ["preparing", "ready_for_pickup"]:
        if current_user.role != "merchant":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="只有店家可以執行此操作")
        
        shop = db.query(models.Shop).filter(models.Shop.id == order.shop_id).first()
        if not shop or shop.owner_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="您不是此訂單店家的擁有者")
        
        # State machine check
        if new_status == "preparing" and order.status != "created":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="訂單非新下單狀態，無法開始準備")
        if new_status == "ready_for_pickup" and order.status != "preparing":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="訂單尚未開始準備，無法出餐")
            
        order.status = new_status
        db.commit()
        db.refresh(order)
        return order
        
    # 2. Rider action 1: ready_for_pickup -> delivering (Claim order)
    elif new_status == "delivering":
        if current_user.role != "rider":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="只有外送員可以接單")
            
        if order.status != "ready_for_pickup":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="此訂單目前非待配送狀態")
            
        # Concurrency safety: Optimistic Locking update
        updated_rows = db.query(models.Order).filter(
            models.Order.id == order_id,
            models.Order.status == "ready_for_pickup",
            models.Order.rider_id.is_(None)
        ).update({
            "rider_id": current_user.id,
            "status": "delivering",
            "version_id": models.Order.version_id + 1
        })
        
        db.commit()
        
        if updated_rows == 0:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="該訂單已被其他外送員搶走")
            
        db.refresh(order)
        return order
        
    # 3. Rider action 2: delivering -> delivered
    elif new_status == "delivered":
        if current_user.role != "rider":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="只有外送員可以執行此操作")
            
        if order.rider_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="您非此訂單的配送外送員")
            
        if order.status != "delivering":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="訂單目前非配送中狀態")
            
        order.status = new_status
        db.commit()
        db.refresh(order)
        return order
        
    # 4. Merchant/Rider cancelling
    elif new_status == "cancelled":
        # Merchant can reject/cancel order if it is in 'created' state
        if current_user.role == "merchant":
            shop = db.query(models.Shop).filter(models.Shop.id == order.shop_id).first()
            if shop and shop.owner_id == current_user.id and order.status == "created":
                order.status = "cancelled"
                db.commit()
                db.refresh(order)
                return order
        
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="不支援在此 API 取消此訂單"
        )
