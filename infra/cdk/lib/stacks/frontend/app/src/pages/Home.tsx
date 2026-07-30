import {
  Badge,
  Box,
  ColumnLayout,
  Container,
  ContentLayout,
  Header,
  Link,
  SpaceBetween,
} from "@cloudscape-design/components";
import { useI18n } from "../i18n";

const services = [
  { titleKey: "services.bedrock.title", descKey: "services.bedrock.description", href: "https://aws.amazon.com/bedrock/", icon: "/service-icons/Arch_Amazon-Bedrock_64.svg" },
  { titleKey: "services.strands.title", descKey: "services.strands.description", href: "https://strandsagents.com/latest/", icon: "/icons/strands_agents.svg" },
  { titleKey: "services.nova.title", descKey: "services.nova.description", href: "https://aws.amazon.com/nova/", icon: "/icons/amazon_nova.svg" },
  { titleKey: "services.sitewise.title", descKey: "services.sitewise.description", href: "https://aws.amazon.com/iot-core/", icon: "/service-icons/Arch_AWS-IoT-Core_64.svg" },
];

interface Feature {
  titleKey: string;
  textKey: string;
  emoji: string;
  status: "implemented" | "wip" | "not-started";
}

const features: Feature[] = [
  { titleKey: "features.coreAgents.title", textKey: "features.coreAgents.text", emoji: "🤖", status: "implemented" },
  { titleKey: "features.connect.title", textKey: "features.connect.text", emoji: "📞", status: "wip" },
  { titleKey: "features.dualKB.title", textKey: "features.dualKB.text", emoji: "📚", status: "implemented" },
  { titleKey: "features.kvs.title", textKey: "features.kvs.text", emoji: "🎥", status: "implemented" },
  { titleKey: "features.edge.title", textKey: "features.edge.text", emoji: "⚡", status: "wip" },
  { titleKey: "features.digitalTwin.title", textKey: "features.digitalTwin.text", emoji: "🏗️", status: "wip" },
  { titleKey: "features.scenarioBuilder.title", textKey: "features.scenarioBuilder.text", emoji: "🎬", status: "implemented" },
  { titleKey: "features.proactiveOutreach.title", textKey: "features.proactiveOutreach.text", emoji: "📨", status: "implemented" },
  { titleKey: "features.voiceEdge.title", textKey: "features.voiceEdge.text", emoji: "🎙️", status: "implemented" },
];

export default function Home() {
  const { t } = useI18n();

  return (
    <ContentLayout
      header={
        <Header variant="h1" description={t("app.subtitle")}>
          {t("home.heading")}
        </Header>
      }
    >
      <SpaceBetween size="l">
        <Container>
          <Box variant="p" fontSize="heading-m" textAlign="center" padding="l">
            {t("home.tagline")}
          </Box>
          <Box variant="p" textAlign="center" color="text-body-secondary">
            {t("home.description")}
          </Box>
        </Container>

        <ColumnLayout columns={2}>
          {services.map((s) => (
            <Container
              key={s.titleKey}
              header={
                <Header variant="h3" description={t(s.descKey)}>
                  <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                    <img src={s.icon} alt={t(s.titleKey)} style={{ width: 32, height: 32 }} />
                    <Link href={s.href} external>{t(s.titleKey)}</Link>
                  </SpaceBetween>
                </Header>
              }
            />
          ))}
        </ColumnLayout>

        <Container header={<Header variant="h2">{t("features.title")}</Header>}>
          <ColumnLayout columns={3} variant="text-grid">
            {features.map((f) => (
              <div key={f.titleKey}>
                <SpaceBetween size="xxs">
                  <Box variant="h4">
                    {f.emoji} {t(f.titleKey)}
                  </Box>
                  <Badge color={f.status === "implemented" ? "green" : f.status === "wip" ? "blue" : "grey"}>
                    {f.status === "implemented" ? t("status.implemented") : f.status === "wip" ? t("status.wip") : t("status.notImplemented")}
                  </Badge>
                  <Box variant="p" color="text-body-secondary">
                    {t(f.textKey)}
                  </Box>
                </SpaceBetween>
              </div>
            ))}
          </ColumnLayout>
        </Container>
      </SpaceBetween>
    </ContentLayout>
  );
}
