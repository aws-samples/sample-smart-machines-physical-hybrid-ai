import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";

const ses = new SESv2Client({ region: process.env.AWS_REGION || "us-east-1" });
const FROM_EMAIL = process.env.FROM_EMAIL || "no-reply@smartmachines.aws.dev";

/** Escape HTML special chars to prevent XSS in email body. */
function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const { connectionId, domainName, stage } = event.requestContext;
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` });
  const body = event.body ? JSON.parse(event.body) : {};
  const payload = body.payload || {};

  const { emailAddress, deviceID, diagnosis } = payload;

  if (!emailAddress) {
    await send(api, connectionId, { type: "send_email_error", data: { error: "emailAddress is required" } });
    return { statusCode: 400, body: "Missing emailAddress" };
  }

  try {
    await ses.send(new SendEmailCommand({
      FromEmailAddress: FROM_EMAIL,
      Destination: { ToAddresses: [emailAddress] },
      Content: {
        Simple: {
          Subject: { Data: `Smart Machines — Diagnosis Report for ${deviceID || "Unknown"}` },
          Body: {
            Text: { Data: `Machine: ${deviceID || "Unknown"}\n\n${diagnosis || "No diagnosis available."}` },
            Html: {
              Data: `<h2>Smart Machines — Diagnosis Report</h2>
<p><strong>Machine:</strong> ${escapeHtml(deviceID || "Unknown")}</p>
<hr/>
<pre style="white-space:pre-wrap;font-family:inherit;">${escapeHtml(diagnosis || "No diagnosis available.")}</pre>
<hr/>
<p style="color:#666;font-size:12px;">This is an automated report from AWS Smart Machines.</p>`,
            },
          },
        },
      },
    }));

    await send(api, connectionId, {
      type: "send_email_status",
      data: { message: `Email sent to ${emailAddress}` },
    });

    return { statusCode: 200, body: "OK" };
  } catch (e: any) {
    console.error("Send email error:", e);
    await send(api, connectionId, { type: "send_email_error", data: { error: e.message } });
    return { statusCode: 500, body: e.message };
  }
};

async function send(api: ApiGatewayManagementApiClient, connectionId: string, data: any) {
  await api.send(new PostToConnectionCommand({ ConnectionId: connectionId, Data: JSON.stringify(data) }));
}
