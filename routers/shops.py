from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models
import schemas
from auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/shops", tags=["shops"])

@router.get("", response_model=List[schemas.ShopResponse])
def list_shops(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    # Returns all shops
    return db.query(models.Shop).all()

@router.get("/{shop_id}/menu", response_model=List[schemas.MenuItemResponse])
def get_menu(shop_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    # Fetch shop
    shop = db.query(models.Shop).filter(models.Shop.id == shop_id).first()
    if not shop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="找不到該店家",
        )
    
    # If user is the owner of the shop, return all items (available and unavailable)
    # Otherwise, return only available items
    if current_user.role == "merchant" and shop.owner_id == current_user.id:
        return db.query(models.MenuItem).filter(models.MenuItem.shop_id == shop_id).all()
    else:
        return db.query(models.MenuItem).filter(
            models.MenuItem.shop_id == shop_id,
            models.MenuItem.is_available == True
        ).all()

@router.post("/{shop_id}/menu", response_model=schemas.MenuItemResponse, status_code=status.HTTP_201_CREATED)
def create_menu_item(
    shop_id: str,
    item_in: schemas.MenuItemCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["merchant"]))
):
    # Verify shop exists and is owned by the current merchant
    shop = db.query(models.Shop).filter(models.Shop.id == shop_id).first()
    if not shop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到該店家")
    
    if shop.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="您不是此店家的擁有者")
    
    # Create menu item
    db_item = models.MenuItem(
        shop_id=shop_id,
        name=item_in.name,
        price=item_in.price,
        description=item_in.description,
        is_available=item_in.is_available
    )
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/{shop_id}/menu/{item_id}", response_model=schemas.MenuItemResponse)
def update_menu_item(
    shop_id: str,
    item_id: str,
    item_in: schemas.MenuItemCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["merchant"]))
):
    # Verify shop ownership
    shop = db.query(models.Shop).filter(models.Shop.id == shop_id).first()
    if not shop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到該店家")
    if shop.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="您不是此店家的擁有者")
    
    # Fetch item
    db_item = db.query(models.MenuItem).filter(
        models.MenuItem.id == item_id,
        models.MenuItem.shop_id == shop_id
    ).first()
    if not db_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到該餐點")
    
    # Update fields
    db_item.name = item_in.name
    db_item.price = item_in.price
    db_item.description = item_in.description
    db_item.is_available = item_in.is_available
    
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/{shop_id}/menu/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_menu_item(
    shop_id: str,
    item_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role(["merchant"]))
):
    # Verify shop ownership
    shop = db.query(models.Shop).filter(models.Shop.id == shop_id).first()
    if not shop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到該店家")
    if shop.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="您不是此店家的擁有者")
    
    # Fetch item
    db_item = db.query(models.MenuItem).filter(
        models.MenuItem.id == item_id,
        models.MenuItem.shop_id == shop_id
    ).first()
    if not db_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="找不到該餐點")
    
    # Soft delete (make unavailable)
    db_item.is_available = False
    db.commit()
    return None
