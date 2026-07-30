#

import os
import boto3
from aws_lambda_powertools import Logger


class Connections:
    logger = Logger()
    region_name = os.environ["AWS_REGION"]
    agent_bucket_name = os.environ["AGENT_BUCKET_NAME"]
    log_level = os.environ["LOG_LEVEL"]
    soft_alert_topic = os.environ["SOFT_ALERT_TOPIC_ARN"]
    high_alert_topic = os.environ["HIGH_ALERT_TOPIC_ARN"]
    knowledgebase_destination_prefix = os.environ["KNOWLEDGEBASE_DESTINATION_PREFIX"]

    s3_resource = boto3.resource("s3", region_name=region_name)
    s3_client = boto3.client("s3", region_name=region_name)
    sns_client = boto3.client("sns", region_name=region_name)
    bedrock_client = boto3.client("bedrock-runtime", region_name=region_name)
