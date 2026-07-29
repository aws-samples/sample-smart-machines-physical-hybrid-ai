# checkov:skip=CKV_DOCKER_2,CKV_DOCKER_3: Lambda runtime manages USER and HEALTHCHECK
FROM public.ecr.aws/lambda/python:3.12

COPY requirements.txt .
RUN pip install -r requirements.txt --target "${LAMBDA_TASK_ROOT}"

COPY orchestrator.py ${LAMBDA_TASK_ROOT}/

CMD ["orchestrator.handler"]
