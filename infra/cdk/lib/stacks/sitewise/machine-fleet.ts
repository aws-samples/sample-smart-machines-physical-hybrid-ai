import { CfnAsset } from "aws-cdk-lib/aws-iotsitewise";
import { RemovalPolicy } from "aws-cdk-lib";
import { Construct } from "constructs";
import { ComponentDef, InstanceDef, MachineTypeSchema } from "./types";
import { MachineModels } from "./machine-models";

/**
 * Creates N asset instances for a machine type.
 *
 * Each instance walks the schema tree and creates CfnAsset resources
 * with property aliases following the convention:
 *   `v3/Excavator-001/Engine/Temperature`
 */
export class MachineFleet extends Construct {
  public readonly assets: CfnAsset[] = [];

  constructor(
    scope: Construct,
    id: string,
    props: {
      schema: MachineTypeSchema;
      models: MachineModels;
      instances: InstanceDef[];
      /** Path segments used for alias building. Defaults to component name segments. */
      aliasMap?: Record<string, string[]>;
      /** Prefix prepended to all property aliases (e.g. "v3"). */
      aliasPrefix?: string;
      /** Prefix prepended to asset names for console clarity (e.g. "V3"). */
      namePrefix?: string;
    },
  ) {
    super(scope, id);
    const { schema, models, instances, aliasMap, aliasPrefix, namePrefix } = props;
    const aliasPfx = aliasPrefix ? `${aliasPrefix}/` : "";
    const namePfx = namePrefix ? `${namePrefix} ` : "";

    for (const [idx, inst] of instances.entries()) {
      const instScope = new Construct(this, `I${idx}`);
      const childAssets: { logicalId: string; asset: CfnAsset }[] = [];

      for (const comp of schema.components) {
        const asset = this.buildComponentAsset(
          instScope, inst, comp, models, [comp.name], aliasMap, aliasPfx, namePfx,
        );
        childAssets.push({ logicalId: comp.key, asset });
      }

      const rootAsset = new CfnAsset(instScope, "Root", {
        assetName: `${namePfx}${inst.name}`,
        assetModelId: models.rootModel.ref,
        assetExternalId: `v3-${inst.name}`,
        assetProperties: schema.rootProperties.map((p) => ({
          logicalId: p.logicalId,
          notificationState: "ENABLED" as const,
          alias: `${aliasPfx}${inst.name}/${p.name}`,
        })),
        assetHierarchies: childAssets.map((c) => ({
          logicalId: c.logicalId,
          childAssetId: c.asset.ref,
        })),
      });

      for (const c of childAssets) {
        rootAsset.addDependency(c.asset);
      }
      rootAsset.applyRemovalPolicy(RemovalPolicy.DESTROY);
      this.assets.push(rootAsset);
    }
  }

  private buildComponentAsset(
    scope: Construct,
    inst: InstanceDef,
    comp: ComponentDef,
    models: MachineModels,
    pathSegments: string[],
    aliasMap?: Record<string, string[]>,
    aliasPfx = "",
    namePfx = "",
  ): CfnAsset {
    const childAssets: { logicalId: string; asset: CfnAsset }[] = [];
    if (comp.children) {
      for (const child of comp.children) {
        const childAsset = this.buildComponentAsset(
          scope, inst, child, models, [...pathSegments, child.name], aliasMap, aliasPfx, namePfx,
        );
        childAssets.push({ logicalId: child.key, asset: childAsset });
      }
    }

    const aliasPath = aliasMap?.[comp.key] ?? pathSegments;

    const asset = new CfnAsset(scope, comp.key, {
      assetName: `${namePfx}${inst.name}-${comp.name.replace(/\s+/g, "-")}`,
      assetModelId: models.componentModels[comp.key].ref,
      assetExternalId: `v3-${inst.name}-${comp.key}`,
      assetProperties: comp.properties.map((p) => ({
        logicalId: p.logicalId,
        notificationState: "ENABLED" as const,
        alias: `${aliasPfx}${inst.name}/${aliasPath.join("/")}/${p.name}`,
      })),
      ...(childAssets.length > 0
        ? {
            assetHierarchies: childAssets.map((c) => ({
              logicalId: c.logicalId,
              childAssetId: c.asset.ref,
            })),
          }
        : {}),
    });

    for (const c of childAssets) {
      asset.addDependency(c.asset);
    }

    return asset;
  }
}
