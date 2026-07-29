/**
 * Data-driven SiteWise schema.
 *
 * Each machine type is described as a plain object tree.
 * The generic constructs (MachineModels / MachineFleet) walk this tree
 * and create the CfnAssetModel / CfnAsset resources automatically.
 *
 * To add a new machine type: define a new MachineTypeSchema and call
 * MachineModels + MachineFleet — zero new CDK constructs needed.
 */

export interface PropertyDef {
  name: string;
  logicalId: string;
  dataType: "DOUBLE" | "STRING" | "BOOLEAN" | "INTEGER";
  unit?: string;
  typeName: "Measurement" | "Attribute";
  defaultValue?: string;
}

export interface ComponentDef {
  /** Display name used for the CfnAssetModel (e.g. "Engine Oil") */
  name: string;
  /** Unique key used in externalId and construct ids (e.g. "engine-oil") */
  key: string;
  properties: PropertyDef[];
  children?: ComponentDef[];
}

export interface MachineTypeSchema {
  /** Display name (e.g. "Excavator") */
  name: string;
  /** Unique key used in externalId prefix (e.g. "excavator") */
  key: string;
  /** Root-level properties on the top asset (e.g. Machine ID, Type, Location) */
  rootProperties: PropertyDef[];
  /** Subsystem tree — each entry becomes a child hierarchy */
  components: ComponentDef[];
}

export interface InstanceDef {
  /** Asset name (e.g. "Excavator-001") */
  name: string;
  /** Optional static attribute overrides keyed by property logicalId */
  attributes?: Record<string, string>;
}

/**
 * Builds the property alias for a given instance + component path + property.
 *
 * Convention follows V2: `Excavator-001/Engine/Temperature`
 * The aliasPrefix on the component controls the path segment.
 */
export function buildAlias(
  instanceName: string,
  pathSegments: string[],
  propertyName: string,
): string {
  const parts = [instanceName, ...pathSegments, propertyName];
  return parts.join("/");
}
