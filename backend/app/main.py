import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.complaints import (
    router as complaints_router,
)
from app.api.routes.health import (
    router as health_router,
)
from app.core.config import settings
from app.db.session import Base, engine


Base.metadata.create_all(
    bind=engine
)


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=(
        settings.cors_origin_list
    ),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(
    health_router,
    prefix="/api",
)


app.include_router(
    complaints_router,
    prefix="/api",
)


@app.on_event(
    "startup"
)
def startup():

    os.makedirs(
        settings.upload_dir,
        exist_ok=True,
    )


@app.get("/")
def root():

    return {
        "message": (
            "AIVOA Complaint Management "
            "System API"
        )
    }