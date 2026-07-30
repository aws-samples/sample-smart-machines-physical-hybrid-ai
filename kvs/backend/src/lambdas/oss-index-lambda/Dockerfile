# checkov:skip=CKV_DOCKER_2,CKV_DOCKER_3: Lambda runtime manages USER and HEALTHCHECK
FROM public.ecr.aws/lambda/python:3.12
RUN pip install --no-cache-dir opensearch-py requests-aws4auth requests boto3
COPY index.py ${LAMBDA_TASK_ROOT}/
CMD ["index.handler"]
