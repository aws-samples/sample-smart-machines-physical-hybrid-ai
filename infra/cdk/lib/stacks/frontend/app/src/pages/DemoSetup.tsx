import { useMemo, useEffect, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  ColumnLayout,
  Container,
  ContentLayout,
  ExpandableSection,
  FormField,
  Header,
  Select,
  Slider,
  SpaceBetween,
  StatusIndicator,
  Toggle,
} from "@cloudscape-design/components";
import { useI18n } from "../i18n";
import { useStore } from "../store";
import ExcavatorVisual from "../components/MachineVisual/ExcavatorVisual";
import ExcavatorIcon from "../components/MachineVisual/ExcavatorIcon";
import EvVisual from "../components/MachineVisual/EvVisual";
import EvIcon from "../components/MachineVisual/EvIcon";
import TruckVisual from "../components/MachineVisual/TruckVisual";

// ── Machine type definitions ─────────────────────────────────────────

interface SubsystemDef {
  key: string;
  label: string;
  properties: string[];
  children?: SubsystemDef[];
}

interface MachineTypeDef {
  key: string;
  labelKey: string;
  emoji: string;
  maxUnits: number;
  defaultUnits: number;
  subsystems: SubsystemDef[];
}

const MACHINE_TYPES: MachineTypeDef[] = [
  {
    key: "excavator", labelKey: "demoSetup.machineTypes.excavator", emoji: "", maxUnits: 20, defaultUnits: 20,
    subsystems: [
      { key: "engine", label: "Engine", properties: ["RPM", "Temperature", "Operating Hours", "High Temp Alarm", "Diagnostic Code"],
        children: [
          { key: "engine-oil", label: "Engine Oil", properties: ["Temperature", "Pressure", "Level"] },
          { key: "coolant", label: "Coolant", properties: ["Temperature", "Level", "Low Level Alarm", "High Temp Alarm"] },
          { key: "fuel", label: "Fuel", properties: ["Level", "Consumption Rate"] },
        ],
      },
      { key: "hydraulic", label: "Hydraulic System", properties: ["System Pressure"],
        children: [
          { key: "hydraulic-pump", label: "Hydraulic Pump", properties: ["Pressure", "RPM"] },
          { key: "hydraulic-fluid", label: "Hydraulic Fluid", properties: ["Temperature", "Level"] },
        ],
      },
      { key: "tracks", label: "Tracks", properties: [],
        children: [
          { key: "left-track", label: "Left Track", properties: ["Speed", "Tension"] },
          { key: "right-track", label: "Right Track", properties: ["Speed", "Tension"] },
        ],
      },
    ],
  },
  {
    key: "ev", labelKey: "demoSetup.machineTypes.ev", emoji: "", maxUnits: 100, defaultUnits: 20,
    subsystems: [
      { key: "battery", label: "Battery & Charging", properties: ["State of Charge %", "Voltage", "Temperature", "Health %"],
        children: [
          { key: "charging", label: "Charging System", properties: ["Status", "Charge Rate kW", "Time to Full min", "Cycles"] },
          { key: "thermal", label: "Thermal Management", properties: ["Coolant Temp", "Flow Rate", "Cooling Active"] },
        ],
      },
      { key: "drivetrain", label: "Drivetrain", properties: [],
        children: [
          { key: "front-motor", label: "Front Motor", properties: ["RPM", "Torque Nm", "Temperature", "Power kW"] },
          { key: "rear-motors", label: "Rear Motors", properties: ["RPM", "Torque Nm", "Temperature", "Power kW"] },
          { key: "inverter", label: "Inverter", properties: ["Temperature", "Efficiency %", "Input Voltage"] },
        ],
      },
      { key: "chassis", label: "Chassis", properties: [],
        children: [
          { key: "brakes", label: "Brake System", properties: ["Pressure PSI", "Pad Wear %", "Regen Active"] },
          { key: "front-tires", label: "Front Tires", properties: ["Pressure PSI", "Temperature"] },
          { key: "rear-tires", label: "Rear Tires", properties: ["Pressure PSI", "Temperature"] },
        ],
      },
    ],
  },
  { key: "truck", labelKey: "demoSetup.machineTypes.truck", emoji: "🚛", maxUnits: 10, defaultUnits: 10,
    subsystems: [
      { key: "engine", label: "Engine", properties: ["RPM", "Temperature", "Operating Hours"] },
      { key: "transmission", label: "Transmission", properties: ["Gear", "Temperature", "Pressure"] },
      { key: "brakes", label: "Brake System", properties: ["Pressure", "Temperature", "Wear Level"] },
      { key: "tires", label: "Tires", properties: [], children: [
        { key: "fl-tire", label: "Front Left", properties: ["Pressure", "Temperature", "Tread Depth"] },
        { key: "fr-tire", label: "Front Right", properties: ["Pressure", "Temperature", "Tread Depth"] },
        { key: "rl-tire", label: "Rear Left", properties: ["Pressure", "Temperature", "Tread Depth"] },
        { key: "rr-tire", label: "Rear Right", properties: ["Pressure", "Temperature", "Tread Depth"] },
      ]},
      { key: "cargo", label: "Cargo System", properties: ["Weight", "Secured"] },
      { key: "fuel", label: "Fuel", properties: ["Level", "Consumption Rate"] },
    ],
  },
  { key: "tankTruck", labelKey: "demoSetup.machineTypes.tankTruck", emoji: "🛢️", maxUnits: 2, defaultUnits: 2,
    subsystems: [
      { key: "tank", label: "Tank", properties: ["Level", "Temperature", "Pressure"] },
      { key: "pump", label: "Pump", properties: ["Status", "Flow Rate", "Pressure", "RPM"] },
      { key: "hose", label: "Hose System", properties: ["Connected", "Pressure", "Temperature", "Flow Rate"] },
      { key: "safety", label: "Safety System", properties: ["Emergency Shutoff", "Leak Detected", "Overfill Protection"] },
      { key: "engine", label: "Engine", properties: ["RPM", "Temperature", "Operating Hours"] },
      { key: "fuel", label: "Fuel", properties: ["Level", "Consumption Rate"] },
    ],
  },
  { key: "printer", labelKey: "demoSetup.machineTypes.printer", emoji: "🖨️", maxUnits: 5, defaultUnits: 5,
    subsystems: [
      { key: "extruder", label: "Extruder", properties: ["Temperature", "Target Temp", "Flow Rate", "Filament Status", "High Temp Alarm"] },
      { key: "bed", label: "Bed", properties: ["Temperature", "Target Temp", "Leveling Status"] },
      { key: "chamber", label: "Chamber", properties: ["Temperature", "Light Status"] },
      { key: "print-job", label: "Print Job", properties: ["Status", "Progress", "Time Remaining", "Layer Number"] },
      { key: "filament", label: "Filament Slots", properties: [], children: [
        { key: "slot-1", label: "Slot 1", properties: ["Presence", "Material Type", "Remaining %"] },
        { key: "slot-2", label: "Slot 2", properties: ["Presence", "Material Type", "Remaining %"] },
        { key: "slot-3", label: "Slot 3", properties: ["Presence", "Material Type", "Remaining %"] },
        { key: "slot-4", label: "Slot 4", properties: ["Presence", "Material Type", "Remaining %"] },
      ]},
      { key: "cooling", label: "Cooling", properties: ["Fan Speed"] },
    ],
  },
  { key: "generator", labelKey: "demoSetup.machineTypes.generator", emoji: "⚡", maxUnits: 5, defaultUnits: 3,
    subsystems: [
      { key: "engine", label: "Engine", properties: ["RPM", "Temperature", "Operating Hours"] },
      { key: "alternator", label: "Alternator", properties: ["Voltage", "Current", "Frequency", "Power Output"] },
      { key: "fuel", label: "Fuel", properties: ["Level", "Consumption Rate", "Runtime Remaining"] },
      { key: "cooling", label: "Cooling", properties: ["Temperature", "Coolant Level"] },
      { key: "control-panel", label: "Control Panel", properties: ["Load %", "Status"] },
    ],
  },
  { key: "pump", labelKey: "demoSetup.machineTypes.pump", emoji: "💧", maxUnits: 5, defaultUnits: 3,
    subsystems: [
      { key: "motor", label: "Motor", properties: ["RPM", "Temperature", "Current", "Power"] },
      { key: "impeller", label: "Impeller", properties: ["Speed", "Vibration", "Wear %"] },
      { key: "inlet", label: "Inlet", properties: ["Pressure", "Temperature", "Flow Rate"] },
      { key: "outlet", label: "Outlet", properties: ["Pressure", "Temperature", "Flow Rate"] },
      { key: "seal", label: "Seal", properties: ["Temperature", "Pressure", "Leak Detection"] },
    ],
  },
  {
    key: "robot-arm", labelKey: "demoSetup.machineTypes.robotArm", emoji: "🦾", maxUnits: 10, defaultUnits: 10,
    subsystems: [
      { key: "base", label: "Base", properties: ["Rotation Angle", "Speed", "Torque"] },
      { key: "shoulder", label: "Shoulder Joint", properties: ["Angle", "Temperature", "Vibration", "Wear %"] },
      { key: "elbow", label: "Elbow Joint", properties: ["Angle", "Temperature", "Vibration", "Wear %"] },
      { key: "wrist", label: "Wrist", properties: ["Angle", "Temperature", "Vibration"] },
      { key: "end-effector", label: "End Effector", properties: ["Grip Force N", "Temperature", "Cycle Count"] },
      { key: "controller", label: "Controller", properties: ["CPU Load %", "Program Status", "Calibration Offset mm", "Error Code"] },
    ],
  },
];

// ── City presets (base coords in JSONL are Las Vegas) ────────────────

export const CITY_PRESETS: Record<string, { label: string; center: [number, number]; offset: [number, number] }> = {
  "tokyo":       { label: "Tokyo",               center: [139.69, 35.68],   offset: [254.87, -0.42] },
  "stockholm":   { label: "Stockholm",            center: [18.07, 59.33],    offset: [133.25, 23.23] },
  "hannover":    { label: "Hannover",             center: [9.74, 52.37],     offset: [124.92, 16.27] },
  "madrid":      { label: "Madrid",               center: [-3.70, 40.42],    offset: [111.48, 4.32] },
  "london":      { label: "London",               center: [-0.12, 51.51],    offset: [115.06, 15.41] },
  "amsterdam":   { label: "Amsterdam",            center: [4.90, 52.37],     offset: [120.08, 16.27] },
  "milano":      { label: "Milano",               center: [9.19, 45.46],     offset: [124.37, 9.36] },
  "dubai":       { label: "Dubai",                center: [55.27, 25.20],    offset: [170.45, -10.90] },
  "sydney":      { label: "Sydney",               center: [151.21, -33.87],  offset: [266.39, -69.97] },
  "las-vegas":   { label: "Las Vegas",            center: [-115.18, 36.10],  offset: [0, 0] },
};

const CITY_KEYS = Object.keys(CITY_PRESETS);

// ── Helpers ──────────────────────────────────────────────────────────

interface MachineConfig { enabled: boolean; units: number; enabledSubsystems: Set<string>; }

function allKeys(subs: SubsystemDef[]): string[] {
  return subs.flatMap((s) => [s.key, ...(s.children ? allKeys(s.children) : [])]);
}

function countSensors(subs: SubsystemDef[], enabled: Set<string>): number {
  let n = 0;
  for (const s of subs) {
    if (!enabled.has(s.key)) continue;
    n += s.properties.length;
    if (s.children) n += countSensors(s.children, enabled);
  }
  return n;
}

// ── Component ────────────────────────────────────────────────────────

export default function DemoSetup() {
  const { t } = useI18n();
  const cityOptions = CITY_KEYS.map((key) => ({ value: key, label: t(`city.${key}`) !== `city.${key}` ? t(`city.${key}`) : CITY_PRESETS[key].label }));
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const storedConfigs = useStore((s) => s.demoConfigs);
  const setDemoConfigs = useStore((s) => s.setDemoConfigs);
  const demoCity = useStore((s) => s.demoCity);
  const setDemoCity = useStore((s) => s.setDemoCity);

  const [saving, setSaving] = useState(false);

  // Init defaults
  useEffect(() => {
    if (Object.keys(storedConfigs).length === 0) resetDefaults();
  }, []);

  // Convert store → Sets
  const configs = useMemo(() => {
    const r: Record<string, MachineConfig> = {};
    for (const mt of MACHINE_TYPES) {
      const s = storedConfigs[mt.key];
      const enabled = s ? s.enabled : mt.key === "excavator";
      r[mt.key] = {
        enabled,
        units: s?.units ?? (enabled ? mt.defaultUnits : 0),
        enabledSubsystems: new Set(s?.enabledSubsystems ?? (enabled ? allKeys(mt.subsystems) : [])),
      };
    }
    return r;
  }, [storedConfigs]);

  const persist = (c: Record<string, MachineConfig>) => {
    const o: Record<string, any> = {};
    for (const [k, v] of Object.entries(c)) o[k] = { enabled: v.enabled, units: v.units, enabledSubsystems: [...v.enabledSubsystems] };
    setDemoConfigs(o);
  };


  useEffect(() => { setSaving(false); }, []);

  // Collect only effectively active subsystems (parent chain must be enabled)
  const effectiveSubsystems = (mt: MachineTypeDef, enabled: Set<string>): string[] => {
    const result: string[] = [];
    const walk = (subs: SubsystemDef[]) => {
      for (const s of subs) {
        if (!enabled.has(s.key)) continue;
        result.push(s.key);
        if (s.children) walk(s.children);
      }
    };
    walk(mt.subsystems);
    return result;
  };


  const handleSave = () => {
    if (!sendMessage) return;
    setSaving(true);
    const configs: Record<string, any> = {};
    for (const [k, v] of Object.entries(storedConfigs)) configs[k] = v;
    sendMessage({ action: "machine_data", payload: { operation: "save_preferences", city: demoCity, configs } });
    setTimeout(() => setSaving(false), 1500);
  };

  const resetDefaults = () => {
    const d: Record<string, any> = {};
    for (const mt of MACHINE_TYPES) { const on = mt.key === "excavator"; d[mt.key] = { enabled: on, units: on ? mt.defaultUnits : 0, enabledSubsystems: on ? allKeys(mt.subsystems) : [] }; }
    setDemoConfigs(d);
  };

  const update = (key: string, patch: Partial<MachineConfig>) => persist({ ...configs, [key]: { ...configs[key], ...patch } });

  const toggleSub = (mk: string, sk: string, on: boolean) => {
    const next = new Set(configs[mk].enabledSubsystems);
    if (on) {
      next.add(sk);
    } else {
      next.delete(sk);
    }
    persist({ ...configs, [mk]: { ...configs[mk], enabledSubsystems: next } });
  };

  const toggleAll = (mk: string, on: boolean) => {
    const mt = MACHINE_TYPES.find((m) => m.key === mk)!;
    persist({ ...configs, [mk]: { ...configs[mk], enabledSubsystems: on ? new Set(allKeys(mt.subsystems)) : new Set() } });
  };

  const totals = useMemo(() => {
    let units = 0, sensors = 0;
    for (const mt of MACHINE_TYPES) { const c = configs[mt.key]; if (!c.enabled) continue; units += c.units; sensors += c.units * countSensors(mt.subsystems, c.enabledSubsystems); }
    return { units, sensors };
  }, [configs]);

  // ── Action buttons ─────────────────────────────────────────────────

  const actionButtons = (
    <SpaceBetween direction="horizontal" size="xs">
      <Button onClick={resetDefaults}>{t("demoSetup.resetDefaults")}</Button>
      <Button variant="primary" onClick={handleSave} loading={saving}>{t("demoSetup.savePreferences")}</Button>
    </SpaceBetween>
  );

  // ── Subsystem checkbox tree ────────────────────────────────────────

  const totalSensors = (sub: SubsystemDef, enabled: Set<string>): number => {
    if (!enabled.has(sub.key)) return 0;
    let n = sub.properties.length;
    if (sub.children) for (const c of sub.children) n += totalSensors(c, enabled);
    return n;
  };

  const renderSub = (mk: string, sub: SubsystemDef, depth: number) => {
    const on = configs[mk].enabledSubsystems.has(sub.key);
    const total = totalSensors(sub, configs[mk].enabledSubsystems);
    return (
      <div key={sub.key} style={{ paddingLeft: depth * 24 }}>
        <Checkbox checked={on} onChange={({ detail }) => toggleSub(mk, sub.key, detail.checked)}>
          {t(`sub.${sub.key}`) !== `sub.${sub.key}` ? t(`sub.${sub.key}`) : sub.label}
          {on && total > 0 && <Box variant="span" color="text-body-secondary"> — {total} {t("demoSetup.sensors")}</Box>}
        </Checkbox>
        {on && sub.properties.length > 0 && (
          <div style={{ paddingLeft: 28, display: "flex", flexWrap: "wrap", gap: 4, marginTop: 2, marginBottom: 4 }}>
            {sub.properties.map((p) => (
              <Box key={p} variant="span" fontSize="body-s" color="text-body-secondary"
                padding={{ left: "xs", right: "xs" }}
                display="inline-block"
              >
                <span style={{ background: "var(--color-background-container-header, rgba(128,128,128,0.1))", borderRadius: 4, padding: "1px 8px", fontSize: "12px" }}>{t(`prop.${p.replace(/\s+/g, '')}`) !== `prop.${p.replace(/\s+/g, '')}` ? t(`prop.${p.replace(/\s+/g, '')}`) : p}</span>
              </Box>
            ))}
          </div>
        )}
        {on && sub.children?.map((c) => renderSub(mk, c, depth + 1))}
      </div>
    );
  };

  // ── Render ─────────────────────────────────────────────────────────

  return (
    <ContentLayout header={<Header variant="h1" description={t("demoSetup.description")} actions={actionButtons}>{t("demoSetup.heading")}</Header>}>
      <SpaceBetween size="l">

        {/* Summary */}
        <Container>
          <ColumnLayout columns={4}>
            <div>
              <Box variant="awsui-key-label">{t("demoSetup.totalMachines")}</Box>
              <Box variant="h1">{totals.units}</Box>
            </div>
            <div>
              <Box variant="awsui-key-label">{t("demoSetup.dataPointsEvery5s")}</Box>
              <Box variant="h1">{totals.sensors.toLocaleString()}</Box>
            </div>
            <div>
              <FormField label={t("demoSetup.city")}>
                <Select
                  selectedOption={cityOptions.find((o) => o.value === demoCity) || cityOptions[0]}
                  onChange={({ detail }) => setDemoCity(detail.selectedOption.value!)}
                  options={cityOptions}
                />
              </FormField>
            </div>
            <div>
              <Box variant="awsui-key-label">{t("demoSetup.connection")}</Box>
              <StatusIndicator type={isConnected ? "success" : "error"}>{isConnected ? t("demoSetup.connected") : t("demoSetup.disconnected")}</StatusIndicator>
            </div>
          </ColumnLayout>
        </Container>

        {/* Machine cards */}
        <ColumnLayout columns={2}>
          {MACHINE_TYPES.map((mt) => {
            const cfg = configs[mt.key];
            const sensors = countSensors(mt.subsystems, cfg.enabledSubsystems);

            return (
              <Container
                key={mt.key}
                header={
                  <Header variant="h3" actions={<Toggle checked={cfg.enabled} onChange={({ detail }) => update(mt.key, { enabled: detail.checked })} />}>
                    {mt.key === "excavator" ? <ExcavatorIcon size={28} /> : mt.key === "ev" ? <EvIcon size={28} /> : mt.emoji} {t(mt.labelKey)}
                  </Header>
                }
              >
                {cfg.enabled ? (
                  <SpaceBetween size="m">
                    {/* Machine visual */}
                    {mt.key === "excavator" && (
                      <ExcavatorVisual
                        enabledSubsystems={cfg.enabledSubsystems}
                        effectiveSubsystems={new Set(effectiveSubsystems(mt, cfg.enabledSubsystems))}
                      />
                    )}
                    {mt.key === "ev" && (
                      <EvVisual
                        enabledSubsystems={cfg.enabledSubsystems}
                        effectiveSubsystems={new Set(effectiveSubsystems(mt, cfg.enabledSubsystems))}
                      />
                    )}
                    {mt.key === "truck" && (
                      <TruckVisual
                        enabledSubsystems={cfg.enabledSubsystems}
                        effectiveSubsystems={new Set(effectiveSubsystems(mt, cfg.enabledSubsystems))}
                      />
                    )}

                    {/* Units slider */}
                    <div>
                      <Box variant="awsui-key-label">{cfg.units} {t("demoSetup.units")} · {sensors} {t("demoSetup.sensors")} · {cfg.units * sensors} {t("demoSetup.dataPoints")}</Box>
                      <Slider value={cfg.units} min={0} max={mt.maxUnits} step={1} onChange={({ detail }) => update(mt.key, { units: detail.value })} tickMarks hideFillLine />
                    </div>

                    {/* Sensors */}
                    <ExpandableSection headerText={`${t("demoSetup.sensors")} (${sensors} ${t("demoSetup.active")})`} defaultExpanded={false}>
                      <SpaceBetween size="xxs">
                        <SpaceBetween direction="horizontal" size="xs">
                          <Button variant="inline-link" onClick={() => toggleAll(mt.key, true)}>{t("demoSetup.enableAll")}</Button>
                          <Button variant="inline-link" onClick={() => toggleAll(mt.key, false)}>{t("demoSetup.disableAll")}</Button>
                        </SpaceBetween>
                        {mt.subsystems.map((sub) => renderSub(mt.key, sub, 0))}
                      </SpaceBetween>
                    </ExpandableSection>
                  </SpaceBetween>
                ) : (
                  <Box color="text-status-inactive" textAlign="center" padding="l">{t("demoSetup.disabled")}</Box>
                )}
              </Container>
            );
          })}
        </ColumnLayout>

        {/* Bottom actions */}
        <Box float="right">{actionButtons}</Box>
      </SpaceBetween>
    </ContentLayout>
  );
}
