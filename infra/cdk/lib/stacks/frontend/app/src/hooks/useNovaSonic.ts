/**
 * Nova Sonic bidirectional streaming client.
 *
 * Opens a SigV4-signed WebSocket to Bedrock, streams mic audio,
 * receives transcription + tool calls + audio responses.
 *
 * Protocol: HTTP/2 event-stream over WebSocket.
 * Reference: Bedrock Nova Sonic bidirectional streaming API.
 */

import { fetchAuthSession } from "aws-amplify/auth";
import { SignatureV4 } from "@smithy/signature-v4";
import { Sha256 } from "@aws-crypto/sha256-js";
import { HttpRequest } from "@smithy/protocol-http";

const REGION = import.meta.env.VITE_REGION || "us-east-1";
const MODEL_ID = "amazon.nova-2-sonic-v1:0";

const SYSTEM_PROMPT = `You are the voice controller for a physical ESP32 excavator at a construction site.
The user speaks commands to control the excavator in real time.

Rules:
- Parse the user's spoken intent and call the appropriate tool
- If the user specifies a duration (e.g. "go forward for 3 seconds"), set duration_seconds
- For stop/emergency/halt, call control_excavator with action "stop" immediately
- Keep responses to 1 short sentence — you are speaking aloud
- You can chain commands (e.g. "go forward 3 seconds then turn left")`;

const TOOL_SPEC = {
  tools: [{
    toolSpec: {
      name: "control_excavator",
      description: "Control the physical ESP32 excavator by sending a movement command via MQTT. Available actions: forward, backward, left, right, rotate left, rotate right, arm up, arm down, stop. If duration_seconds > 0, the command runs for that duration then stops.",
      inputSchema: {
        json: {
          type: "object",
          properties: {
            action: { type: "string", description: "Movement action: forward, backward, left, right, rotate left, rotate right, arm up, arm down, stop" },
            duration_seconds: { type: "number", description: "How long to run the command in seconds. 0 = single pulse." },
          },
          required: ["action"],
        },
      },
    },
  }],
};

export interface NovaSonicCallbacks {
  onTranscript: (text: string, partial: boolean) => void;
  onToolCall: (toolName: string, input: any, toolUseId: string) => Promise<string>;
  onAudioChunk: (pcmData: ArrayBuffer) => void;
  onResponseText: (text: string) => void;
  onError: (error: string) => void;
  onStateChange: (state: "connecting" | "connected" | "listening" | "thinking" | "speaking" | "idle" | "closed") => void;
}

export class NovaSonicSession {
  private ws: WebSocket | null = null;
  private callbacks: NovaSonicCallbacks;
  private promptName = "excavator-voice-control";
  private audioContentBlockId: string | null = null;

  constructor(callbacks: NovaSonicCallbacks) {
    this.callbacks = callbacks;
  }

  async connect(): Promise<void> {
    this.callbacks.onStateChange("connecting");

    try {
      const session = await fetchAuthSession();
      const creds = session.credentials;
      if (!creds) throw new Error("No credentials");

      // Build the signed WebSocket URL
      const endpoint = `bedrock-runtime.${REGION}.amazonaws.com`;
      const path = `/model/${encodeURIComponent(MODEL_ID)}/invoke-with-bidirectional-stream`;

      const signer = new SignatureV4({
        service: "bedrock",
        region: REGION,
        credentials: {
          accessKeyId: creds.accessKeyId,
          secretAccessKey: creds.secretAccessKey,
          sessionToken: creds.sessionToken,
        },
        sha256: Sha256,
      });

      const request = new HttpRequest({
        method: "GET",
        protocol: "wss:",
        hostname: endpoint,
        path,
        headers: {
          host: endpoint,
        },
        query: {},
      });

      const signed = await signer.presign(request, { expiresIn: 300 });
      const qs = Object.entries(signed.query || {}).map(([k, v]) => `${k}=${encodeURIComponent(v as string)}`).join("&");
      const url = `wss://${endpoint}${path}?${qs}`;

      this.ws = new WebSocket(url);
      this.ws.binaryType = "arraybuffer";

      this.ws.onopen = () => {
        this.callbacks.onStateChange("connected");
        this.sendSessionConfig();
      };

      this.ws.onmessage = (event) => this.handleMessage(event);
      this.ws.onerror = (e) => this.callbacks.onError(`WebSocket error: ${e}`);
      this.ws.onclose = () => this.callbacks.onStateChange("closed");

    } catch (e: any) {
      this.callbacks.onError(`Connection failed: ${e.message}`);
      this.callbacks.onStateChange("closed");
    }
  }

  private sendEvent(event: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(event));
    }
  }

  private sendSessionConfig(): void {
    // Session start
    this.sendEvent({
      event: {
        sessionStart: {
          inferenceConfiguration: {
            maxTokens: 1024,
            topP: 0.9,
            temperature: 0.7,
          },
        },
      },
    });

    // System prompt
    this.sendEvent({
      event: {
        promptStart: {
          promptName: this.promptName,
          textOutputConfiguration: { mediaType: "text/plain" },
          audioOutputConfiguration: {
            mediaType: "audio/lpcm",
            sampleRateHertz: 24000,
            sampleSizeBits: 16,
            channelCount: 1,
          },
        },
      },
    });

    // System content
    this.sendEvent({
      event: {
        contentStart: {
          promptName: this.promptName,
          contentName: "systemPrompt",
          type: "TEXT",
          role: "system",
          textInputConfiguration: { mediaType: "text/plain" },
        },
      },
    });

    this.sendEvent({
      event: {
        textInput: {
          promptName: this.promptName,
          contentName: "systemPrompt",
          content: SYSTEM_PROMPT,
        },
      },
    });

    this.sendEvent({
      event: {
        contentEnd: {
          promptName: this.promptName,
          contentName: "systemPrompt",
        },
      },
    });

    // Tool configuration
    this.sendEvent({
      event: {
        toolConfiguration: {
          promptName: this.promptName,
          ...TOOL_SPEC,
        },
      },
    });

    // Start audio input content block
    this.sendEvent({
      event: {
        contentStart: {
          promptName: this.promptName,
          contentName: "audioInput",
          type: "AUDIO",
          role: "user",
          audioInputConfiguration: {
            mediaType: "audio/lpcm",
            sampleRateHertz: 16000,
            sampleSizeBits: 16,
            channelCount: 1,
          },
        },
      },
    });

    this.callbacks.onStateChange("listening");
  }

  sendAudioChunk(pcmData: ArrayBuffer): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;

    // Convert to base64
    const bytes = new Uint8Array(pcmData);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const b64 = btoa(binary);

    this.sendEvent({
      event: {
        audioInput: {
          promptName: this.promptName,
          contentName: "audioInput",
          content: b64,
        },
      },
    });
  }

  private async handleMessage(event: MessageEvent): Promise<void> {
    try {
      let data: any;
      if (event.data instanceof ArrayBuffer) {
        data = JSON.parse(new TextDecoder().decode(event.data));
      } else {
        data = JSON.parse(event.data);
      }

      const evt = data.event;
      if (!evt) return;

      // Transcript
      if (evt.textOutput) {
        const role = evt.textOutput.role;
        const content = evt.textOutput.content || "";
        if (role === "user") {
          this.callbacks.onTranscript(content, false);
        } else if (role === "assistant") {
          this.callbacks.onResponseText(content);
        }
      }

      // Audio output
      if (evt.audioOutput) {
        this.callbacks.onStateChange("speaking");
        const b64 = evt.audioOutput.content;
        if (b64) {
          const binary = atob(b64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          this.callbacks.onAudioChunk(bytes.buffer);
        }
      }

      // Content start (track audio blocks)
      if (evt.contentStart) {
        if (evt.contentStart.type === "AUDIO" && evt.contentStart.role === "assistant") {
          this.audioContentBlockId = evt.contentStart.contentName;
          this.callbacks.onStateChange("speaking");
        }
        if (evt.contentStart.type === "TOOL") {
          this.callbacks.onStateChange("thinking");
        }
      }

      // Tool use
      if (evt.toolUse) {
        const toolName = evt.toolUse.toolName;
        const input = typeof evt.toolUse.content === "string" ? JSON.parse(evt.toolUse.content) : evt.toolUse.content;
        const toolUseId = evt.toolUse.toolUseId || evt.toolUse.contentName;

        // Execute tool and send result back
        const result = await this.callbacks.onToolCall(toolName, input, toolUseId);

        // Send tool result
        this.sendEvent({
          event: {
            contentStart: {
              promptName: this.promptName,
              contentName: `toolResult-${toolUseId}`,
              type: "TOOL_RESULT",
              role: "tool",
              toolResultInputConfiguration: {
                toolUseId,
                type: "TEXT",
                textInputConfiguration: { mediaType: "text/plain" },
              },
            },
          },
        });

        this.sendEvent({
          event: {
            textInput: {
              promptName: this.promptName,
              contentName: `toolResult-${toolUseId}`,
              content: result,
            },
          },
        });

        this.sendEvent({
          event: {
            contentEnd: {
              promptName: this.promptName,
              contentName: `toolResult-${toolUseId}`,
            },
          },
        });
      }

      // Content end
      if (evt.contentEnd) {
        if (evt.contentEnd.contentName === this.audioContentBlockId) {
          this.callbacks.onStateChange("listening");
          this.audioContentBlockId = null;
        }
      }

      // Prompt end / session end
      if (evt.promptEnd || evt.sessionEnd) {
        this.callbacks.onStateChange("idle");
      }

    } catch (e: any) {
      console.error("Nova Sonic message parse error:", e, event.data);
    }
  }

  stopAudioInput(): void {
    this.sendEvent({
      event: {
        contentEnd: {
          promptName: this.promptName,
          contentName: "audioInput",
        },
      },
    });
  }

  close(): void {
    // End prompt and session
    this.sendEvent({
      event: {
        promptEnd: { promptName: this.promptName },
      },
    });
    this.sendEvent({
      event: { sessionEnd: {} },
    });
    setTimeout(() => {
      this.ws?.close();
      this.ws = null;
    }, 500);
  }
}
