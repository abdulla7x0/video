export type SkillOrigin = "official" | "community";

export type PricingModel = "free" | "paid" | "freemium";

export type SkillPublicationStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "quarantined"
  | "archived";

export type SecurityScanStatus = "pending" | "passed" | "warning" | "quarantined" | "rejected";

export type SupportedAgentId = "antigravity" | "claude-code" | "generic";

export type AgentCompatibilityStatus = "verified" | "compatible" | "experimental" | "unsupported";

export type DependencyType = "runtime" | "cli" | "package" | "mcp" | "browser" | "other";

export type SkillOptionalFolder =
  | "references"
  | "prompts"
  | "scripts"
  | "assets"
  | "examples"
  | "config";

export interface SkillDependency {
  name: string;
  type: DependencyType;
  versionConstraint?: string;
  required: boolean;
  purpose: string;
  installHint?: string;
}

export interface ExternalApiRequirement {
  provider: string;
  purpose: string;
  required: boolean;
  hasFreeTier: boolean;
  requiresPaidAccount: boolean;
  estimatedCostNote?: string;
  docsUrl?: string;
}

export interface SkillQualityDisclosure {
  whatItDoes: string;
  outputTypes: string[];
  supportedAgents: SupportedAgentId[];
  requiredTools: string[];
  externalApisRequired: boolean;
  hasPaidExternalApis: boolean;
  howToInstallSummary: string;
  howToUseSummary: string;
  filesCreatedOrModified: string[];
  knownLimitations: string[];
}

export interface AgentCompatibilityEntry {
  agentId: SupportedAgentId;
  status: AgentCompatibilityStatus;
  packageFormat: string;
  destinationGuidance: string;
  manualSteps: string[];
  troubleshooting: string[];
}

export interface SkillManifest {
  slug: string;
  name: string;
  version: string;
  shortDescription: string;
  categorySlug: string;
  tags: string[];
  origin: SkillOrigin;
  pricingModel: PricingModel;
  license: string;
  entryFile: "SKILL.md";
  readmeFile?: "README.md";
  dependencies: SkillDependency[];
  externalApis: ExternalApiRequirement[];
  supportedAgents: SupportedAgentId[];
  disclosure: SkillQualityDisclosure;
  containsExecutableScripts: boolean;
}

export interface InitialSkillCategory {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  subtopics: string[];
}

export interface AgentAdapterDefinition {
  id: SupportedAgentId;
  name: string;
  vendor: string;
  summary: string;
  packageFormat: string;
  defaultDestination: string;
  supportsOneClickInstall: boolean;
  manualInstallSteps: string[];
  troubleshooting: string[];
  docsNote: string;
}
