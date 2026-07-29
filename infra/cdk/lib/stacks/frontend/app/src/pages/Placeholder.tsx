import { ContentLayout, Header, Container, Box } from "@cloudscape-design/components";
import { useI18n } from "../i18n";

export default function Placeholder({ titleKey }: { titleKey: string }) {
  const { t } = useI18n();
  return (
    <ContentLayout header={<Header variant="h1">{t(titleKey)}</Header>}>
      <Container>
        <Box variant="p" color="text-body-secondary">{t("placeholder.comingSoon")}</Box>
      </Container>
    </ContentLayout>
  );
}
