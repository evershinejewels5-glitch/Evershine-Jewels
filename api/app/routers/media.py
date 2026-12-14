"""Public media streaming proxy for private S3 object storage buckets."""

from fastapi import APIRouter, Request, Response

from api.app.services import image_service

router = APIRouter(prefix="/api/media", tags=["Media"])


@router.get("/{object_key:path}")
def get_media_asset(object_key: str, request: Request):
    """Stream an image or video stored in S3 with byte-range and caching support."""
    data, content_type, status_code, headers = image_service.fetch_storage_asset(
        object_key,
        range_header=request.headers.get("range"),
    )
    return Response(
        content=data,
        status_code=status_code,
        media_type=content_type,
        headers=headers,
    )
