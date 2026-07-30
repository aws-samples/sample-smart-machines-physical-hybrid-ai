import { RemovalPolicy } from "aws-cdk-lib";
import { CfnAssetModel } from "aws-cdk-lib/aws-iotsitewise";
import { Construct } from "constructs";
import { ComponentDef, MachineTypeSchema } from "./types";

/**
 * Creates all CfnAssetModels for a machine type from its schema.
 *
 * Models are created bottom-up (leaf components first) so parent
 * hierarchies can reference child model IDs.
 *
 * Usage:
 *   const models = new MachineModels(this, "Excavator", { schema: EXCAVATOR });
 *   // models.rootModel  → the top-level CfnAssetModel
 *   // models.componentModels["engine"] → the Engine CfnAssetModel
 */
export class MachineModels extends Construct {
  public readonly rootModel: CfnAssetModel;
  public readonly componentModels: Record<string, CfnAssetModel> = {};

  constructor(scope: Construct, id: string, props: { schema: MachineTypeSchema; modelPrefix?: string }) {
    super(scope, id);
    const { schema, modelPrefix } = props;
    const pfx = modelPrefix ? `${modelPrefix} ` : "";

    // Build component models recursively (bottom-up)
    for (const comp of schema.components) {
      this.buildComponentModel(comp, schema.key, pfx, schema.name);
    }

    // Build root model
    this.rootModel = new CfnAssetModel(this, "RootModel", {
      assetModelName: `${pfx}${schema.name}`,
      assetModelDescription: schema.name,
      assetModelExternalId: `${schema.key}-model-v3`,
      assetModelProperties: schema.rootProperties.map((p) => ({
        name: p.name,
        dataType: p.dataType,
        logicalId: p.logicalId,
        unit: p.unit,
        type: {
          typeName: p.typeName,
          ...(p.defaultValue ? { attribute: { defaultValue: p.defaultValue } } : {}),
        },
      })),
      assetModelHierarchies: schema.components.map((c) => ({
        name: c.name,
        logicalId: c.key,
        childAssetModelId: this.componentModels[c.key].ref,
      })),
    });
    this.rootModel.applyRemovalPolicy(RemovalPolicy.DESTROY);
  }

  private buildComponentModel(comp: ComponentDef, schemaKey: string, pfx: string, schemaName: string): CfnAssetModel {
    // Recurse children first
    const childModels: CfnAssetModel[] = [];
    if (comp.children) {
      for (const child of comp.children) {
        childModels.push(this.buildComponentModel(child, schemaKey, pfx, schemaName));
      }
    }

    const model = new CfnAssetModel(this, `${comp.key}Model`, {
      assetModelName: `${pfx}${schemaName} ${comp.name}`,
      assetModelDescription: comp.name,
      assetModelExternalId: `${schemaKey}-${comp.key}-model-v3`,
      assetModelProperties: comp.properties.map((p) => ({
        name: p.name,
        dataType: p.dataType,
        logicalId: p.logicalId,
        unit: p.unit,
        type: {
          typeName: p.typeName,
          ...(p.defaultValue ? { attribute: { defaultValue: p.defaultValue } } : {}),
        },
      })),
      ...(comp.children && comp.children.length > 0
        ? {
            assetModelHierarchies: comp.children.map((child) => ({
              name: child.name,
              logicalId: child.key,
              childAssetModelId: this.componentModels[child.key].ref,
            })),
          }
        : {}),
    });
    model.applyRemovalPolicy(RemovalPolicy.DESTROY);

    this.componentModels[comp.key] = model;
    return model;
  }
}
