import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database import Base, get_db
from main import app
import models

# Setup independent SQLite test database
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_delivery.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Dependency override
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    # Create tables before each test
    Base.metadata.create_all(bind=engine)
    yield
    # Drop tables after each test to keep it clean
    Base.metadata.drop_all(bind=engine)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_auth_flow():
    # 1. Register Consumer
    reg_response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "consumer@test.com",
            "password": "password123",
            "role": "consumer",
            "name": "消費者小明",
            "phone": "0912345678"
        }
    )
    assert reg_response.status_code == 201
    assert reg_response.json()["email"] == "consumer@test.com"
    
    # 2. Login
    login_response = client.post(
        "/api/v1/auth/login",
        data={"username": "consumer@test.com", "password": "password123"}
    )
    assert login_response.status_code == 200
    assert "access_token" in login_response.json()
    token = login_response.json()["access_token"]
    
    return token

def test_menu_crud_and_ordering():
    # 1. Register Merchant
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "merchant@test.com",
            "password": "password123",
            "role": "merchant",
            "name": "老闆娘",
            "phone": "0987654321"
        }
    )
    
    # Login Merchant
    merchant_login = client.post(
        "/api/v1/auth/login",
        data={"username": "merchant@test.com", "password": "password123"}
    )
    merchant_token = merchant_login.json()["access_token"]
    merchant_headers = {"Authorization": f"Bearer {merchant_token}"}
    
    # Register Consumer
    consumer_token = test_auth_flow()
    consumer_headers = {"Authorization": f"Bearer {consumer_token}"}
    
    # Fetch shops (merchant's shop was automatically created on registration)
    shops_response = client.get("/api/v1/shops", headers=consumer_headers)
    assert shops_response.status_code == 200
    shops = shops_response.json()
    assert len(shops) == 1
    shop_id = shops[0]["id"]
    
    # 2. Merchant adds menu item
    menu_response = client.post(
        f"/api/v1/shops/{shop_id}/menu",
        headers=merchant_headers,
        json={
            "name": "經典牛肉麵",
            "price": 180.00,
            "description": "超好吃的牛肉麵",
            "is_available": True
        }
    )
    assert menu_response.status_code == 201
    item_id = menu_response.json()["id"]
    
    # Try adding menu item with consumer token (should be 403 Forbidden)
    failed_menu_response = client.post(
        f"/api/v1/shops/{shop_id}/menu",
        headers=consumer_headers,
        json={"name": "偷渡麵", "price": 100.00, "is_available": True}
    )
    assert failed_menu_response.status_code == 403
    
    # 3. Consumer places order
    order_response = client.post(
        "/api/v1/orders",
        headers=consumer_headers,
        json={
            "shop_id": shop_id,
            "delivery_address": "台北市信義路五段7號",
            "items": [{"menu_item_id": item_id, "quantity": 2}],
            "notes": "去蔥"
        }
    )
    assert order_response.status_code == 201
    order_id = order_response.json()["id"]
    assert float(order_response.json()["total_price"]) == 360.00
    
    # 4. Consumer cancels order (allowed since status is 'created')
    cancel_response = client.put(
        f"/api/v1/orders/{order_id}/cancel",
        headers=consumer_headers
    )
    assert cancel_response.status_code == 200
    assert cancel_response.json()["status"] == "cancelled"

def test_rider_claiming_flow():
    # Register all characters
    # Merchant
    client.post(
        "/api/v1/auth/register",
        json={"email": "merchant@test.com", "password": "pwd123", "role": "merchant", "name": "M"}
    )
    m_token = client.post("/api/v1/auth/login", data={"username": "merchant@test.com", "password": "pwd123"}).json()["access_token"]
    
    # Consumer
    client.post(
        "/api/v1/auth/register",
        json={"email": "consumer@test.com", "password": "pwd123", "role": "consumer", "name": "C"}
    )
    c_token = client.post("/api/v1/auth/login", data={"username": "consumer@test.com", "password": "pwd123"}).json()["access_token"]
    
    # Rider
    client.post(
        "/api/v1/auth/register",
        json={"email": "rider@test.com", "password": "pwd123", "role": "rider", "name": "R"}
    )
    r_token = client.post("/api/v1/auth/login", data={"username": "rider@test.com", "password": "pwd123"}).json()["access_token"]
    
    # Shop ID
    shop = client.get("/api/v1/shops", headers={"Authorization": f"Bearer {c_token}"}).json()[0]
    shop_id = shop["id"]
    
    # Add Item
    item = client.post(
        f"/api/v1/shops/{shop_id}/menu",
        headers={"Authorization": f"Bearer {m_token}"},
        json={"name": "麵", "price": 100}
    ).json()
    
    # Place Order
    order = client.post(
        "/api/v1/orders",
        headers={"Authorization": f"Bearer {c_token}"},
        json={"shop_id": shop_id, "delivery_address": "Addr", "items": [{"menu_item_id": item["id"], "quantity": 1}]}
    ).json()
    
    order_id = order["id"]
    
    # Merchant accepts order (created -> preparing)
    resp = client.put(
        f"/api/v1/orders/{order_id}/status",
        headers={"Authorization": f"Bearer {m_token}"},
        json={"status": "preparing"}
    )
    assert resp.status_code == 200
    
    # Consumer tries to cancel now (should be blocked)
    cancel_resp = client.put(f"/api/v1/orders/{order_id}/cancel", headers={"Authorization": f"Bearer {c_token}"})
    assert cancel_resp.status_code == 400
    
    # Merchant completes order (preparing -> ready_for_pickup)
    resp = client.put(
        f"/api/v1/orders/{order_id}/status",
        headers={"Authorization": f"Bearer {m_token}"},
        json={"status": "ready_for_pickup"}
    )
    
    # Rider views lobby
    lobby = client.get("/api/v1/orders/rider/lobby", headers={"Authorization": f"Bearer {r_token}"}).json()
    assert len(lobby) == 1
    assert lobby[0]["id"] == order_id
    
    # Rider claims order
    claim_resp = client.put(
        f"/api/v1/orders/{order_id}/status",
        headers={"Authorization": f"Bearer {r_token}"},
        json={"status": "delivering"}
    )
    assert claim_resp.status_code == 200
    assert claim_resp.json()["rider_id"] is not None
    assert claim_resp.json()["status"] == "delivering"
    
    # Second claim attempt (should fail with HTTP 409 Conflict)
    claim_resp2 = client.put(
        f"/api/v1/orders/{order_id}/status",
        headers={"Authorization": f"Bearer {r_token}"},
        json={"status": "delivering"}
    )
    assert claim_resp2.status_code == 400 or claim_resp2.status_code == 409
    
    # Rider reports delivered
    delivered_resp = client.put(
        f"/api/v1/orders/{order_id}/status",
        headers={"Authorization": f"Bearer {r_token}"},
        json={"status": "delivered"}
    )
    assert delivered_resp.status_code == 200
    assert delivered_resp.json()["status"] == "delivered"
