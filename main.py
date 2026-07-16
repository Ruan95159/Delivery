import os
import mimetypes
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from database import engine, Base
from routers import auth, shops, orders, admin
import models

# Force add standard MIME types to prevent text/plain issues on Linux hosts
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/javascript", ".js")

# Automatically create all tables if they don't exist yet
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="外送平台 MVP API",
    description="提供消費者、店家、外送員與管理員操作的後端 RESTful API 服務",
    version="1.0.0"
)

# CORS Configuration for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(auth.router)
app.include_router(shops.router)
app.include_router(orders.router)
app.include_router(admin.router)

# Health check endpoint
@app.get("/api/health", tags=["health"])
def health_check():
    return {"status": "ok", "message": "Delivery platform backend is running"}

# Configure Static Files and Single Page App (SPA) fallback routing
static_dir = os.path.join(os.path.dirname(__file__), "static")

# Mount /static for assets (JS, CSS, images) if directory exists
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

# Catch-all route to serve React's index.html for client-side routing
@app.get("/{catchall:path}")
def serve_spa(catchall: str):
    # Ignore API routes, Swagger UI docs, and openapi schema
    if catchall.startswith("api/") or catchall.startswith("docs") or catchall.startswith("openapi.json") or catchall.startswith("redoc"):
        raise HTTPException(status_code=404, detail="Not Found")
    
    index_file = os.path.join(static_dir, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    
    return {
        "status": "online",
        "message": "後端服務運作中。前端靜態資源尚未編譯建置於 /static。",
        "docs_url": "/docs"
    }
