import { useState } from "react";
import { Box, Container, ContentLayout, Header, SegmentedControl, SpaceBetween } from "@cloudscape-design/components";
import { useI18n } from "../i18n";

export default function HowWeBuiltThis() {
  const { t } = useI18n();
  const [level, setLevel] = useState("L100");

  return (
    <ContentLayout header={<Header variant="h1">{t("nav.howWeBuiltThis")}</Header>}>
      <SpaceBetween size="l">
        <Container header={
          <Header variant="h2" actions={
            <SegmentedControl
              selectedId={level}
              onChange={({ detail }) => setLevel(detail.selectedId)}
              options={[
                { id: "L100", text: t("hwbt.l100") },
                { id: "L300", text: t("hwbt.l300") },
              ]}
            />
          }>
            {t("hwbt.archDiagram")}
          </Header>
        }>
          {level === "L100" ? <L100 /> : <L300 />}
        </Container>
      </SpaceBetween>
    </ContentLayout>
  );
}

function L100() {
  const { t } = useI18n();
  return (
    <SpaceBetween size="l">
      <SpaceBetween size="m">
        <Box variant="h3">{t("hwbt.whatIs")}</Box>
        <Box variant="p">{t("hwbt.whatIsDesc")}</Box>
        <Box variant="h3">{t("hwbt.howItWorks")}</Box>
        <Box variant="p">{t("hwbt.howItWorksP1")}</Box>
        <Box variant="p">{t("hwbt.howItWorksP2")}</Box>
        <Box variant="h3">{t("hwbt.keyCaps")}</Box>
        <Box variant="p"><strong>{t("hwbt.fleet")}</strong> — {t("hwbt.fleetDesc")}</Box>
        <Box variant="p"><strong>{t("hwbt.agenticAI")}</strong> — {t("hwbt.agenticAIDesc")}</Box>
        <Box variant="p"><strong>{t("hwbt.scenario")}</strong> — {t("hwbt.scenarioDesc")}</Box>
        <Box variant="p"><strong>{t("hwbt.physical")}</strong> — {t("hwbt.physicalDesc")}</Box>
        <Box variant="p"><strong>{t("hwbt.edge")}</strong> — {t("hwbt.edgeDesc")}</Box>
        <Box variant="p"><strong>{t("hwbt.outreach")}</strong> — {t("hwbt.outreachDesc")}</Box>
        <Box variant="h3">{t("hwbt.awsServices")}</Box>
        <Box variant="p">{t("hwbt.awsServicesDesc")}</Box>
      </SpaceBetween>
    </SpaceBetween>
  );
}

function L300() {
  const { t } = useI18n();
  return (
    <SpaceBetween size="l">
      <SpaceBetween size="m">
        <Box variant="h3">{t("hwbt.frontend")}</Box>
        <Box variant="p">{t("hwbt.frontendDesc")}</Box>
        <Box variant="h3">{t("hwbt.wsApi")}</Box>
        <Box variant="p">{t("hwbt.wsApiDesc")}</Box>
        <Box variant="h3">{t("hwbt.aiAgents")}</Box>
        <Box variant="p">{t("hwbt.aiAgentsIntro")}</Box>
        <Box variant="p"><strong>{t("hwbt.coreOrch")}</strong> — {t("hwbt.coreOrchDesc")}</Box>
        <Box variant="p"><strong>{t("hwbt.scenarioAgent")}</strong> — {t("hwbt.scenarioAgentDesc")}</Box>
        <Box variant="p"><strong>{t("hwbt.voiceAgent")}</strong> — {t("hwbt.voiceAgentDesc")}</Box>
        <Box variant="h3">{t("hwbt.simulator")}</Box>
        <Box variant="p">{t("hwbt.simulatorDesc")}</Box>
        <Box variant="p">{t("hwbt.sitewise")}</Box>
        <Box variant="h3">{t("hwbt.dataLayer")}</Box>
        <Box variant="p">{t("hwbt.dataLayerDesc")}</Box>
        <Box variant="h3">{t("hwbt.physicalEdge")}</Box>
        <Box variant="p"><strong>{t("hwbt.esp32")}</strong> — {t("hwbt.esp32Desc")}</Box>
        <Box variant="p"><strong>{t("hwbt.jetson")}</strong> — {t("hwbt.jetsonDesc")}</Box>
        <Box variant="h3">{t("hwbt.connect")}</Box>
        <Box variant="p">{t("hwbt.connectDesc")}</Box>
        <Box variant="h3">{t("hwbt.kvs")}</Box>
        <Box variant="p">{t("hwbt.kvsDesc")}</Box>
        <Box variant="h3">{t("hwbt.cicd")}</Box>
        <Box variant="p">{t("hwbt.cicdDesc")}</Box>
      </SpaceBetween>
    </SpaceBetween>
  );
}
