import { useMemo, useState } from "react";
import {
  Box,
  ColumnLayout,
  Container,
  ContentLayout,
  Header,
  SpaceBetween,
  StatusIndicator,
  Table,
  TableProps,
  Toggle,
} from "@cloudscape-design/components";
import { useI18n } from "../i18n";
import { useStore, Machine } from "../store";
import { useInterpolatedMachines } from "../hooks/useInterpolatedMachines";
import ExcavatorIcon from "../components/MachineVisual/ExcavatorIcon";
import EvIcon from "../components/MachineVisual/EvIcon";

function statusType(status: string): "success" | "warning" | "error" | "stopped" {
  switch (status) {
    case "operational": return "success";
    case "warning": return "warning";
    case "critical": return "error";
    default: return "stopped";
  }
}

function fmt(val: number | undefined, unit: string, decimals = 1): string {
  if (val === undefined || val === null) return "—";
  return `${val.toFixed(decimals)} ${unit}`;
}

// Column definitions keyed by i18n key for the header
const SUBSYSTEM_COLUMN_DEFS: Record<string, { id: string; headerKey: string; cell: (m: Machine) => string; getValue: (m: Machine) => number | undefined }[]> = {
  engine: [
    { id: "engineTemp", headerKey: "machines.engineTemp", cell: (m) => fmt(m.metrics?.engine?.temperature, "°C"), getValue: (m) => m.metrics?.engine?.temperature },
    { id: "engineRpm", headerKey: "machines.engineRpm", cell: (m) => fmt(m.metrics?.engine?.rpm, "rpm", 0), getValue: (m) => m.metrics?.engine?.rpm },
  ],
  "engine-oil": [
    { id: "oilTemp", headerKey: "machines.oilTemp", cell: (m) => fmt(m.metrics?.engineOil?.temperature, "°C"), getValue: (m) => m.metrics?.engineOil?.temperature },
    { id: "oilPressure", headerKey: "machines.oilPsi", cell: (m) => fmt(m.metrics?.engineOil?.pressure, "psi", 0), getValue: (m) => m.metrics?.engineOil?.pressure },
  ],
  coolant: [
    { id: "coolantTemp", headerKey: "machines.coolantTemp", cell: (m) => fmt(m.metrics?.coolant?.temperature, "°C"), getValue: (m) => m.metrics?.coolant?.temperature },
    { id: "coolantLevel", headerKey: "machines.coolantLevel", cell: (m) => fmt(m.metrics?.coolant?.level, "%", 0), getValue: (m) => m.metrics?.coolant?.level },
  ],
  fuel: [
    { id: "fuelLevel", headerKey: "machines.fuelLevel", cell: (m) => fmt(m.metrics?.fuel?.level, "%", 0), getValue: (m) => m.metrics?.fuel?.level },
  ],
  hydraulic: [
    { id: "hydraulicPsi", headerKey: "machines.hydraulicPsi", cell: (m) => fmt(m.metrics?.hydraulicSystem?.systemPressure, "psi", 0), getValue: (m) => m.metrics?.hydraulicSystem?.systemPressure },
  ],
  "hydraulic-pump": [
    { id: "pumpPsi", headerKey: "machines.pumpPsi", cell: (m) => fmt(m.metrics?.hydraulicPump?.pressure, "psi", 0), getValue: (m) => m.metrics?.hydraulicPump?.pressure },
  ],
  "hydraulic-fluid": [
    { id: "fluidTemp", headerKey: "machines.fluidTemp", cell: (m) => fmt(m.metrics?.hydraulicFluid?.temperature, "°C"), getValue: (m) => m.metrics?.hydraulicFluid?.temperature },
  ],
  "left-track": [
    { id: "leftSpeed", headerKey: "machines.leftTrack", cell: (m) => fmt(m.metrics?.leftTrack?.speed, "km/h"), getValue: (m) => m.metrics?.leftTrack?.speed },
  ],
  "right-track": [
    { id: "rightSpeed", headerKey: "machines.rightTrack", cell: (m) => fmt(m.metrics?.rightTrack?.speed, "km/h"), getValue: (m) => m.metrics?.rightTrack?.speed },
  ],
  battery: [
    { id: "soc", headerKey: "machines.soc", cell: (m) => fmt(m.metrics?.battery?.soc, "%"), getValue: (m) => m.metrics?.battery?.soc },
    { id: "battVolt", headerKey: "machines.voltage", cell: (m) => fmt(m.metrics?.battery?.voltage, "V"), getValue: (m) => m.metrics?.battery?.voltage },
    { id: "battTemp", headerKey: "machines.battTemp", cell: (m) => fmt(m.metrics?.battery?.temperature, "°C"), getValue: (m) => m.metrics?.battery?.temperature },
  ],
  "front-motor": [
    { id: "fMotorRpm", headerKey: "machines.fMotorRpm", cell: (m) => fmt(m.metrics?.frontMotor?.rpm, "rpm", 0), getValue: (m) => m.metrics?.frontMotor?.rpm },
    { id: "fMotorPwr", headerKey: "machines.fMotorKw", cell: (m) => fmt(m.metrics?.frontMotor?.power, "kW"), getValue: (m) => m.metrics?.frontMotor?.power },
  ],
  "rear-motors": [
    { id: "rMotorRpm", headerKey: "machines.rMotorRpm", cell: (m) => fmt(m.metrics?.rearMotors?.rpm, "rpm", 0), getValue: (m) => m.metrics?.rearMotors?.rpm },
    { id: "rMotorPwr", headerKey: "machines.rMotorKw", cell: (m) => fmt(m.metrics?.rearMotors?.power, "kW"), getValue: (m) => m.metrics?.rearMotors?.power },
  ],
  brakes: [
    { id: "brakePsi", headerKey: "machines.brakePsi", cell: (m) => fmt(m.metrics?.brakes?.pressure, "psi"), getValue: (m) => m.metrics?.brakes?.pressure },
  ],
  "front-tires": [
    { id: "fTirePsi", headerKey: "machines.fTirePsi", cell: (m) => fmt(m.metrics?.frontTires?.pressure, "psi"), getValue: (m) => m.metrics?.frontTires?.pressure },
  ],
  "rear-tires": [
    { id: "rTirePsi", headerKey: "machines.rTirePsi", cell: (m) => fmt(m.metrics?.rearTires?.pressure, "psi"), getValue: (m) => m.metrics?.rearTires?.pressure },
  ],
};

export default function Machines() {
  const { t } = useI18n();
  const machinesMap = useInterpolatedMachines();
  const simulatorRunning = useStore((s) => s.simulatorRunning);

  const machines = useMemo(() =>
    Object.values(machinesMap).sort((a, b) => a.name.localeCompare(b.name)),
    [machinesMap],
  );

  const [completeView, setCompleteView] = useState(true);

  const EXCAVATOR_SUBSYSTEMS = ["engine", "engine-oil", "coolant", "fuel", "hydraulic", "hydraulic-pump", "hydraulic-fluid", "left-track", "right-track"];
  const EV_SUBSYSTEMS = ["battery", "front-motor", "rear-motors", "brakes", "front-tires", "rear-tires"];

  const enabledSubsystems = useMemo(() => {
    if (!completeView) return new Set<string>();
    // In complete view: show columns for machine types present in data
    const hasExcavator = machines.some((m) => m.name.startsWith("Excavator"));
    const hasEv = machines.some((m) => m.name.startsWith("EV-"));
    const subs = new Set<string>();
    if (hasExcavator) EXCAVATOR_SUBSYSTEMS.forEach((s) => subs.add(s));
    if (hasEv) EV_SUBSYSTEMS.forEach((s) => subs.add(s));
    return subs;
  }, [completeView, machines]);

  const dynamicColumns: TableProps.ColumnDefinition<Machine>[] = useMemo(() => {
    const cols: TableProps.ColumnDefinition<Machine>[] = [];
    for (const [subsysKey, subCols] of Object.entries(SUBSYSTEM_COLUMN_DEFS)) {
      if (enabledSubsystems.has(subsysKey)) {
        for (const col of subCols) {
          cols.push({
            id: col.id,
            header: t(col.headerKey),
            cell: col.cell,
            sortingComparator: (a, b) => (col.getValue(a) ?? -Infinity) - (col.getValue(b) ?? -Infinity),
          });
        }
      }
    }
    return cols;
  }, [enabledSubsystems, t]);

  const counts = useMemo(() => {
    let operational = 0, warning = 0, critical = 0, offline = 0;
    for (const m of machines) {
      if (m.isStaleData || m.status === "offline") offline++;
      else if (m.status === "critical") critical++;
      else if (m.status === "warning") warning++;
      else operational++;
    }
    return { operational, warning, critical, offline, total: machines.length };
  }, [machines]);

  const allColumns: TableProps.ColumnDefinition<Machine>[] = [
    { id: "icon", header: "", cell: (m) => m.name.startsWith("EV-") ? <EvIcon size={20} /> : <ExcavatorIcon size={20} />, width: 40 },
    { id: "name", header: t("machines.machine"), cell: (m) => m.name, sortingComparator: (a, b) => a.name.localeCompare(b.name), width: 160 },
    {
      id: "status", header: t("machines.status"), width: 120,
      cell: (m) => (
        <StatusIndicator type={statusType(m.isStaleData ? "offline" : m.status)}>
          {m.isStaleData ? t("dashboard.offline") : t(`dashboard.${m.status === "operational" ? "operational" : m.status === "warning" ? "warning" : m.status === "critical" ? "critical" : "offline"}`)}
        </StatusIndicator>
      ),
      sortingComparator: (a, b) => {
        const order: Record<string, number> = { critical: 0, warning: 1, operational: 2, offline: 3 };
        return (order[a.isStaleData ? "offline" : a.status] ?? 4) - (order[b.isStaleData ? "offline" : b.status] ?? 4);
      },
    },
    ...dynamicColumns,
    { id: "updated", header: t("machines.lastUpdated"), cell: (m) => m.lastUpdated ? new Date(m.lastUpdated).toLocaleTimeString() : "—", sortingComparator: (a, b) => (Number(a.lastUpdated) || 0) - (Number(b.lastUpdated) || 0) },
  ];

  const [sortingColumn, setSortingColumn] = useState<TableProps.SortingColumn<Machine> | undefined>(undefined);
  const [sortingDescending, setSortingDescending] = useState(false);

  const sortedMachines = useMemo(() => {
    if (!sortingColumn?.sortingComparator) return machines;
    const sorted = [...machines].sort(sortingColumn.sortingComparator);
    return sortingDescending ? sorted.reverse() : sorted;
  }, [machines, sortingColumn, sortingDescending]);

  return (
    <ContentLayout
      header={<Header variant="h1" counter={`(${counts.total})`}>{t("machines.title")}</Header>}
    >
      <SpaceBetween size="l">
        <Container>
          <ColumnLayout columns={5}>
            <div>
              <Box variant="awsui-key-label">{t("alerts.total")}</Box>
              <Box variant="h2">{counts.total}</Box>
            </div>
            <div><StatusIndicator type="success">{t("dashboard.operational")}: {counts.operational}</StatusIndicator></div>
            <div><StatusIndicator type="warning">{t("dashboard.warning")}: {counts.warning}</StatusIndicator></div>
            <div><StatusIndicator type="error">{t("dashboard.critical")}: {counts.critical}</StatusIndicator></div>
            <div><StatusIndicator type="stopped">{t("dashboard.offline")}: {counts.offline}</StatusIndicator></div>
          </ColumnLayout>
        </Container>

        <Table
          items={sortedMachines}
          columnDefinitions={allColumns}
          sortingColumn={sortingColumn}
          sortingDescending={sortingDescending}
          onSortingChange={({ detail }) => {
            setSortingColumn(detail.sortingColumn);
            setSortingDescending(detail.isDescending ?? false);
          }}
          empty={
            <Box textAlign="center" padding="l">
              <Box variant="h4">{t("machines.waitingForData")}</Box>
              <Box variant="p" color="text-body-secondary">
                {simulatorRunning
                  ? t("machines.waitingForData")
                  : t("machines.goToDemoSetup")}
              </Box>
            </Box>
          }
          variant="full-page"
          stickyHeader
          header={
            <Header
              counter={`(${counts.total})`}
              actions={
                <Toggle checked={completeView} onChange={({ detail }) => setCompleteView(detail.checked)}>
                  <Box fontSize="heading-m">{completeView ? t("machines.viewComplete") : t("machines.viewSimplified")}</Box>
                </Toggle>
              }
            >
              {t("machines.title")}
            </Header>
          }
        />
      </SpaceBetween>
    </ContentLayout>
  );
}
