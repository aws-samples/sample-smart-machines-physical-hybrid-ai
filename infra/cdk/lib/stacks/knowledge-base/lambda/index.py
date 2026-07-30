"""Knowledge Base Upload Lambda — presigned URLs, file listing, and sync trigger."""

import json
import logging
import os
import uuid

import boto3

logger = logging.getLogger()
logger.setLevel(logging.INFO)

BUCKET = os.environ.get("DOCUMENTS_BUCKET", "")
KB_ID = os.environ.get("KNOWLEDGE_BASE_ID", "")
DATA_SOURCE_ID = os.environ.get("DATA_SOURCE_ID", "")
DOCUMENTS_PREFIX = "documents/"

s3 = boto3.client("s3")
bedrock_agent = boto3.client("bedrock-agent")

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md", ".docx", ".html", ".csv"}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB


def _response(status_code, body):
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
        },
        "body": json.dumps(body),
    }


def get_upload_url(event):
    """Generate a presigned URL for uploading a document to S3."""
    body_str = event.get("body", "")
    if event.get("isBase64Encoded"):
        import base64
        body_str = base64.b64decode(body_str).decode("utf-8")

    try:
        body = json.loads(body_str) if body_str else {}
    except (json.JSONDecodeError, TypeError):
        return _response(400, {"error": "Invalid JSON body"})

    filename = body.get("filename", "")
    content_type = body.get("contentType", "application/octet-stream")
    category = body.get("category", "general")

    if not filename:
        return _response(400, {"error": "filename is required"})

    # Validate file extension
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        return _response(400, {
            "error": f"Unsupported file format '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
            "allowedFormats": sorted(list(ALLOWED_EXTENSIONS)),
        })

    # Sanitize filename
    safe_filename = filename.replace("/", "_").replace("\\", "_")
    s3_key = f"{DOCUMENTS_PREFIX}{category}/{safe_filename}"

    try:
        presigned_url = s3.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": BUCKET,
                "Key": s3_key,
                "ContentType": content_type,
            },
            ExpiresIn=300,  # 5 minutes
        )
        return _response(200, {
            "uploadUrl": presigned_url,
            "s3Key": s3_key,
            "expiresIn": 300,
        })
    except Exception as exc:
        logger.exception("Failed to generate presigned URL")
        return _response(500, {"error": f"Failed to generate upload URL: {str(exc)}"})


def list_documents(event):
    """List all documents in the knowledge base S3 bucket."""
    try:
        paginator = s3.get_paginator("list_objects_v2")
        documents = []

        for page in paginator.paginate(Bucket=BUCKET, Prefix=DOCUMENTS_PREFIX):
            for obj in page.get("Contents", []):
                key = obj["Key"]
                if key == DOCUMENTS_PREFIX or key.endswith("/"):
                    continue
                # Extract category and filename
                relative = key[len(DOCUMENTS_PREFIX):]
                parts = relative.split("/", 1)
                category = parts[0] if len(parts) > 1 else "general"
                filename = parts[1] if len(parts) > 1 else parts[0]
                documents.append({
                    "key": key,
                    "filename": filename,
                    "category": category,
                    "size": obj["Size"],
                    "lastModified": obj["LastModified"].isoformat(),
                })

        documents.sort(key=lambda d: d["lastModified"], reverse=True)
        return _response(200, {"documents": documents})
    except Exception:
        logger.exception("Failed to list documents")
        return _response(500, {"error": "Failed to list documents"})


def sync_knowledge_base(event):
    """Trigger a Bedrock Knowledge Base ingestion job to sync new documents."""
    if not KB_ID or not DATA_SOURCE_ID:
        return _response(500, {"error": "Knowledge base not configured"})

    try:
        resp = bedrock_agent.start_ingestion_job(
            knowledgeBaseId=KB_ID,
            dataSourceId=DATA_SOURCE_ID,
        )
        job = resp.get("ingestionJob", {})
        return _response(200, {
            "status": "started",
            "ingestionJobId": job.get("ingestionJobId", ""),
            "message": "Knowledge base sync started. New documents will be searchable in 30-60 seconds.",
        })
    except Exception as exc:
        logger.exception("Failed to start ingestion job")
        return _response(500, {"error": f"Failed to start sync: {str(exc)}"})


def delete_document(event, s3_key):
    """Delete a document from the S3 bucket."""
    if not s3_key.startswith(DOCUMENTS_PREFIX):
        return _response(400, {"error": "Invalid document key"})

    try:
        s3.delete_object(Bucket=BUCKET, Key=s3_key)
        return _response(200, {"message": "Document deleted", "key": s3_key})
    except Exception:
        logger.exception("Failed to delete document")
        return _response(500, {"error": "Failed to delete document"})


def lambda_handler(event, context):
    logger.info("KB Upload Lambda event: %s", json.dumps(event))

    method = event.get("requestContext", {}).get("http", {}).get("method", "")
    path = event.get("rawPath", "").rstrip("/")
    # Normalize double slashes (trailing slash in base URL)
    while "//" in path:
        path = path.replace("//", "/")

    if path == "/upload-url" and method == "POST":
        return get_upload_url(event)

    if path == "/documents" and method == "GET":
        return list_documents(event)

    if path == "/sync" and method == "POST":
        return sync_knowledge_base(event)

    if path.startswith("/documents/") and method == "DELETE":
        s3_key = path[len("/documents/"):]
        # URL-decode the key
        import urllib.parse
        s3_key = urllib.parse.unquote(s3_key)
        return delete_document(event, s3_key)

    return _response(404, {"error": "Not found"})
