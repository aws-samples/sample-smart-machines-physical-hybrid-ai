# Third-Party Licenses

This project uses the following third-party dependencies. Most are licensed under permissive licenses (MIT, Apache 2.0) compatible with this project's MIT-0 license. Dependencies with different license terms are listed below.

## Edge Intelligence Component (`edge/`)

The edge inference module uses the following packages that carry their own license obligations:

| Package | Version | License | Notes |
|---------|---------|---------|-------|
| [ultralytics](https://github.com/ultralytics/ultralytics) | >=8.0 | **AGPL-3.0** | Used for YOLOWorld object detection on NVIDIA Jetson. Users must comply with AGPL-3.0 terms when using this package. A [commercial license](https://ultralytics.com/license) is available from Ultralytics. |
| [Moondream](https://github.com/vikhyat/moondream) | latest | Apache 2.0 | Vision-language model used via Ollama for scene understanding. |
| [Ollama](https://github.com/ollama/ollama) | latest | MIT | Local model runtime for Moondream VLM. |
| [OpenCV (opencv-python)](https://github.com/opencv/opencv) | >=4.8 | Apache 2.0 | Computer vision library for frame processing. |

### AGPL-3.0 Notice for `ultralytics`

The `edge/vision_server.py` file imports from the `ultralytics` package which is licensed under AGPL-3.0. This means:

- If you modify and distribute this edge component, you must make your source code available under AGPL-3.0 terms
- The AGPL-3.0 license applies only to the `ultralytics` dependency, not to the rest of this repository
- The remainder of this project is licensed under MIT-0
- If you wish to use the edge component without AGPL obligations, you may obtain a [commercial license from Ultralytics](https://ultralytics.com/license) or replace the dependency with an alternative object detection library

## Core Application

| Package | License | Used In |
|---------|---------|---------|
| [Strands Agents](https://github.com/strands-agents/sdk-python) | Apache 2.0 | AI agent orchestration |
| [boto3](https://github.com/boto/boto3) | Apache 2.0 | AWS SDK |
| [AWS CDK](https://github.com/aws/aws-cdk) | Apache 2.0 | Infrastructure as code |
| [React](https://github.com/facebook/react) | MIT | Frontend framework |
| [Cloudscape Design System](https://github.com/cloudscape-design/components) | Apache 2.0 | UI components |
| [MapLibre GL](https://github.com/maplibre/maplibre-gl-js) | BSD-3-Clause | Map rendering |
| [Three.js](https://github.com/mrdoob/three.js) | MIT | 3D rendering (future) |

## AWS Service Icons

Icons in `frontend/app/public/icons/` and `frontend/app/public/service-icons/` are from the [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/) set, which are free to use in the context of AWS architecture diagrams and applications.

## AI Models (Cloud APIs)

The following AI models are accessed via Amazon Bedrock APIs and are not distributed with this code:

- **Anthropic Claude Sonnet 4.5** — used for multi-agent orchestration, diagnostics, and video analysis
- **Amazon Titan Embed Text V2** — used for knowledge base vector embeddings

Usage of these models is subject to [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and the respective model provider terms.
