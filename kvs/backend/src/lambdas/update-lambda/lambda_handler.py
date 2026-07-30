#

from trigger_data_source_sync import trigger_data_source_sync
from prepare_agent import prepare_bedrock_agent
from connections import Connections
from aws_lambda_powertools import Tracer

logger = Connections.logger
tracer = Tracer()

bedrock_agent = Connections.bedrock_agent
agent_id = Connections.agent_id
agent_alias_name = Connections.agent_alias_name
data_source_id = Connections.data_source_id
knowledgebase_id = Connections.knowledgebase_id


@logger.inject_lambda_context(log_event=True)
@tracer.capture_lambda_handler
def lambda_handler(event, context):
    try:
        request_type = event["RequestType"]

        if request_type == "Create":
            return on_create(event)
        elif request_type == "Delete":
            return on_delete(event)
        elif request_type == "Update":
            return on_update(event)
        else:
            raise ValueError(f"Invalid request type: {request_type}")

    except Exception as e:
        logger.error(f"An error occurred: {e}")
        raise


def on_create(event):
    physical_id = f"agent-setup-{event['RequestId']}"

    try:
        logger.info("Starting Data Source Sync.")
        trigger_data_source_sync(bedrock_agent, knowledgebase_id, data_source_id)

        logger.info("Preparing Bedrock Agent.")
        prepare_bedrock_agent(bedrock_agent, agent_id, agent_alias_name)

        logger.info("Creating Agent Alias.")
        prepare_bedrock_agent(
            bedrock_agent, agent_id, agent_alias_name, create_alias=True
        )

        return {
            "PhysicalResourceId": physical_id,
            "Data": {"AgentId": agent_id, "Status": "SUCCESS"},
        }
    except Exception as e:
        logger.error(f"Create failed: {e}")
        raise


def on_delete(event):
    physical_id = event["PhysicalResourceId"]

    try:
        response = bedrock_agent.list_agent_aliases(agentId=agent_id)
        alias_ids = [
            summary["agentAliasId"]
            for summary in response["agentAliasSummaries"]
            if summary["agentAliasId"] != "TSTALIASID"
        ]

        for agent_alias_id in alias_ids:
            logger.info(f"Deleting Agent Alias: {agent_alias_id}")
            bedrock_agent.delete_agent_alias(
                agentId=agent_id, agentAliasId=agent_alias_id
            )

        bedrock_agent.delete_agent(agentId=agent_id, skipResourceInUseCheck=False)

        return {"PhysicalResourceId": physical_id}
    except Exception as e:
        logger.error(f"Delete failed: {e}")
        raise


def on_update(event):
    physical_id = event["PhysicalResourceId"]
    return {"PhysicalResourceId": physical_id, "Data": {"Status": "NO_UPDATE_NEEDED"}}
