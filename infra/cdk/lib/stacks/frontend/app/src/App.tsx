import "@cloudscape-design/global-styles/index.css";
import "@aws-amplify/ui-react/styles.css";
import { useAuthenticator } from "@aws-amplify/ui-react";
import { Spinner } from "@cloudscape-design/components";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { I18nProvider } from "./i18n";
import { AppDataProvider } from "./providers/AppDataProvider";
import { AUTH_DISABLED } from "./auth";
import Shell from "./components/Shell";
import Home from "./pages/Home";
import DemoSetup from "./pages/DemoSetup";
import Dashboard from "./pages/Dashboard";
import Machines from "./pages/Machines";
import Analytics from "./pages/Analytics";
import KnowledgeBasePage from "./pages/KnowledgeBase";
import AiAssistant from "./pages/AiAssistant";
import ScenarioBuilder from "./pages/ScenarioBuilder";
import Placeholder from "./pages/Placeholder";
import Login from "./pages/Login";
import KvsMonitoring from "./pages/KvsVideoMonitoring";
import Ticketing from "./pages/Ticketing";
import Alerts from "./pages/Alerts";
import AlertsHuman from "./pages/AlertsHuman";
import AlertsClassical from "./pages/AlertsClassical";
import AlertsAgentic from "./pages/AlertsAgentic";
import DigitalTwin from "./pages/DigitalTwin";
import DigitalTwinV2 from "./pages/DigitalTwinV2";
import EdgeIntelligence from "./pages/EdgeIntelligence";
import HowWeBuiltThis from "./pages/HowWeBuiltThis";
import Admin from "./pages/Admin";

function AppRoutes() {
  return (
    <I18nProvider>
      <AppDataProvider>
        <BrowserRouter>
          <Shell>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/demo-setup" element={<DemoSetup />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/machines" element={<Machines />} />
              <Route path="/kvs-frontend" element={<KvsMonitoring />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
              <Route path="/knowledge-base/c/:chatId" element={<KnowledgeBasePage />} />
              <Route path="/ai-assistant" element={<AiAssistant />} />
              <Route path="/ai-assistant/c/:chatId" element={<AiAssistant />} />
              <Route path="/scenario-builder" element={<ScenarioBuilder />} />
              <Route path="/scenario-builder/c/:chatId" element={<ScenarioBuilder />} />
              <Route path="/data-sources" element={<Placeholder titleKey="nav.dataSources" />} />
              <Route path="/ticketing" element={<Ticketing />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/alerts-human" element={<AlertsHuman />} />
              <Route path="/alerts-classical" element={<AlertsClassical />} />
              <Route path="/alerts-agentic" element={<AlertsAgentic />} />
              <Route path="/digital-twin" element={<DigitalTwin />} />
              <Route path="/digital-twin-v2" element={<DigitalTwinV2 />} />
              <Route path="/edge" element={<EdgeIntelligence />} />
              <Route path="/settings" element={<Placeholder titleKey="nav.settings" />} />
              <Route path="/how-we-built-this" element={<HowWeBuiltThis />} />
              <Route path="/admin" element={<Admin />} />
            </Routes>
          </Shell>
        </BrowserRouter>
      </AppDataProvider>
    </I18nProvider>
  );
}

export default function App() {
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus]);

  if (AUTH_DISABLED) return <AppRoutes />;
  if (authStatus === "configuring") return <Spinner size="large" />;
  if (authStatus !== "authenticated") return <I18nProvider><Login /></I18nProvider>;
  return <AppRoutes />;
}
