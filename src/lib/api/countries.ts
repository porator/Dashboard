/** ISO 3166-1 alpha-2 codes used by the ADM public-release API. */
export const COUNTRY_CODE_TO_NAME: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  JP: "Japan",
  KR: "South Korea",
  BR: "Brazil",
  CA: "Canada",
  AU: "Australia",
  IN: "India",
  MX: "Mexico",
  ES: "Spain",
  IT: "Italy",
  NL: "Netherlands",
  SE: "Sweden",
  AT: "Austria",
  BE: "Belgium",
  PL: "Poland",
  DK: "Denmark",
  FI: "Finland",
  NO: "Norway",
  NZ: "New Zealand",
  PT: "Portugal",
  CH: "Switzerland",
  IL: "Israel",
};

export const COUNTRY_OPTIONS = Object.entries(COUNTRY_CODE_TO_NAME).map(([code, name]) => ({
  value: code,
  label: name,
}));
