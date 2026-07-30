"""
Custom resource Lambda to create the OpenSearch Serverless vector index
required by Bedrock Knowledge Base.
"""

import json
import os
import time
import boto3
from opensearchpy import OpenSearch, RequestsHttpConnection
from requests_aws4auth import AWS4Auth


def get_oss_client(collection_endpoint, region):
    """Create an authenticated OpenSearch client."""
    credentials = boto3.Session().get_credentials()
    awsauth = AWS4Auth(
        credentials.access_key,
        credentials.secret_key,
        region,
        "aoss",
        session_token=credentials.token,
    )
    host = collection_endpoint.replace("https://", "")
    return OpenSearch(
        hosts=[{"host": host, "port": 443}],
        http_auth=awsauth,
        use_ssl=True,
        verify_certs=True,
        connection_class=RequestsHttpConnection,
        timeout=60,
    )


def wait_for_collection(collection_id, region, max_wait=300):
    """Wait for the OpenSearch Serverless collection to become ACTIVE."""
    client = boto3.client("opensearchserverless", region_name=region)
    elapsed = 0
    interval = 15
    while elapsed < max_wait:
        resp = client.batch_get_collection(ids=[collection_id])
        details = resp.get("collectionDetails", [])
        if details and details[0].get("status") == "ACTIVE":
            print(f"Collection {collection_id} is ACTIVE after {elapsed}s")
            return True
        status = details[0].get("status", "UNKNOWN") if details else "NOT_FOUND"
        print(f"Collection status: {status}, waiting... ({elapsed}s)")
        time.sleep(interval)  # nosemgrep: arbitrary-sleep — wait for collection to become active
        elapsed += interval
    raise Exception(f"Collection {collection_id} not ACTIVE after {max_wait}s")


def create_index(client, index_name):
    """Create the vector index with the expected field mapping."""
    body = {
        "settings": {
            "index": {
                "knn": True,
            }
        },
        "mappings": {
            "properties": {
                "vector": {
                    "type": "knn_vector",
                    "dimension": 1024,
                    "method": {
                        "engine": "faiss",
                        "name": "hnsw",
                        "space_type": "l2",
                    },
                },
                "text": {"type": "text"},
                "metadata": {"type": "text"},
            }
        },
    }
    client.indices.create(index=index_name, body=body)
    print(f"Created index: {index_name}")


def handler(event, context):
    """CloudFormation custom resource handler."""
    request_type = event["RequestType"]
    collection_endpoint = os.environ["COLLECTION_ENDPOINT"]
    collection_id = os.environ["COLLECTION_ID"]
    index_name = os.environ["INDEX_NAME"]
    region = os.environ["AWS_REGION"]

    physical_id = f"oss-index-{index_name}"

    if request_type == "Create":
        # First wait for collection to be ACTIVE
        wait_for_collection(collection_id, region)

        # Then create the index with retries
        max_retries = 3
        for attempt in range(max_retries):
            try:
                client = get_oss_client(collection_endpoint, region)
                create_index(client, index_name)
                # Verify the index exists
                time.sleep(15)  # nosemgrep: arbitrary-sleep — wait for index propagation
                if client.indices.exists(index=index_name):
                    print(f"Verified: index {index_name} exists.")
                else:
                    raise Exception(f"Index {index_name} was created but not found on verification.")
                break
            except Exception as e:
                if "resource_already_exists_exception" in str(e).lower():
                    print(f"Index {index_name} already exists, skipping.")
                    break
                if attempt == max_retries - 1:
                    print(f"All {max_retries} attempts failed. Last error: {e}")
                    raise
                print(f"Attempt {attempt + 1} failed: {e}. Retrying in 30s...")
                time.sleep(30)  # nosemgrep: arbitrary-sleep — retry backoff for index creation
        return {"PhysicalResourceId": physical_id}

    elif request_type == "Delete":
        try:
            client = get_oss_client(collection_endpoint, region)
            client.indices.delete(index=index_name)
            print(f"Deleted index: {index_name}")
        except Exception as e:
            print(f"Error deleting index (may not exist): {e}")
        return {"PhysicalResourceId": physical_id}

    elif request_type == "Update":
        return {"PhysicalResourceId": physical_id}
