export type ReleaseStatus =
  | "Global Release Active"
  | "Selective Release Active"
  | "Replaced"
  | "Rolling Out";

export const STATUS_TONES: Record<ReleaseStatus, string> = {
  "Global Release Active": "bg-green-500/20 text-green-600",
  "Selective Release Active": "bg-green-500/20 text-green-600",
  "Rolling Out": "bg-blue-500/20 text-blue-500",
  Replaced: "bg-orange-500/20 text-orange-600",
};

export type UpdateType = "Suggested" | "Forced";
export type DistributionType = "Global" | "Selective";

export interface PublicRelease {
  id: string;
  name: string;
  build: string;
  updateType: UpdateType;
  /** Display string, e.g. "Global" or "Selective (8 countries)". */
  distribution: string;
  distributionType: DistributionType;
  /** Country names for Selective releases; empty for Global. */
  countries: string[];
  /** ISO country codes from the API; used when saving selective edits. */
  countryCodes: string[];
  status: ReleaseStatus;
  created: string;
}

export const BUILD_OPTIONS = [
  { value: "3.5.0 (#148)", label: "3.5.0 (#148)" },
  { value: "3.4.9 (#147)", label: "3.4.9 (#147)" },
  { value: "3.4.2 (#142)", label: "3.4.2 (#142)" },
  { value: "3.4.1 (#141)", label: "3.4.1 (#141)" },
  { value: "3.3.9 (#137)", label: "3.3.9 (#137)" },
];

function distributionLabel(type: DistributionType, countries: string[]): string {
  if (type === "Global") return "Global";
  return `Selective (${countries.length} ${countries.length === 1 ? "country" : "countries"})`;
}

export function buildDistribution(
  type: DistributionType,
  countries: string[],
  countryCodes: string[] = [],
): Pick<PublicRelease, "distribution" | "distributionType" | "countries" | "countryCodes"> {
  return {
    distributionType: type,
    countries,
    countryCodes,
    distribution: distributionLabel(type, countries),
  };
}

/* Mock data; swap for the API result. */
export const MOCK_RELEASES: PublicRelease[] = [
  {
    id: "pub_01",
    name: "Spring rollout",
    build: "3.4.2 (#142)",
    updateType: "Suggested",
    status: "Global Release Active",
    created: "20/04/2026 09:00",
    ...buildDistribution("Global", []),
  },
  {
    id: "pub_02",
    name: "EU compliance update",
    build: "3.4.1 (#141)",
    updateType: "Forced",
    status: "Replaced",
    created: "02/04/2026 14:30",
    ...buildDistribution(
      "Selective",
      [
        "Germany",
        "France",
        "Italy",
        "Spain",
        "Netherlands",
        "Belgium",
        "Austria",
        "Poland",
      ],
      ["DE", "FR", "IT", "ES", "NL", "BE", "AT", "PL"],
    ),
  },
  {
    id: "pub_03",
    name: "Winter promo",
    build: "3.3.9 (#137)",
    updateType: "Suggested",
    status: "Replaced",
    created: "20/01/2026 11:15",
    ...buildDistribution("Global", []),
  },
];
