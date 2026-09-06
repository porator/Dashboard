export const TESTER_STATUSES = ["Installed", "Update Pending", "Inactive"] as const;

export type TesterStatus = (typeof TESTER_STATUSES)[number];

/** Semantic chip tone per status (same Chip pattern as the Builds table). */
export const TESTER_STATUS_TONES: Record<TesterStatus, string> = {
  Installed: "bg-green-500/20 text-green-600",
  "Update Pending": "bg-amber-500/20 text-amber-600",
  Inactive: "bg-zinc-500/20 text-zinc-500",
};

export interface Tester {
  customerId: string;
  currentVersion: string;
  status: TesterStatus;
  added: string;
}

/* Mock data; swap for the API result. */
export const MOCK_TESTERS: Tester[] = [
  { customerId: "cus_aa19xx", currentVersion: "3.4.0", status: "Installed", added: "15/06/2026 09:00" },
  { customerId: "cus_55ajeo", currentVersion: "3.3.9", status: "Update Pending", added: "03/06/2026 14:30" },
  { customerId: "cus_9k2mfp", currentVersion: "3.4.0", status: "Installed", added: "28/05/2026 11:15" },
  { customerId: "cus_x7d3qt", currentVersion: "3.4.0", status: "Installed", added: "21/05/2026 16:00" },
  { customerId: "cus_b81wzn", currentVersion: "3.3.8", status: "Update Pending", added: "14/05/2026 08:45" },
  { customerId: "cus_e4r6yh", currentVersion: "3.4.0", status: "Installed", added: "02/05/2026 10:30" },
  { customerId: "cus_m3n8vc", currentVersion: "3.3.9", status: "Update Pending", added: "19/04/2026 13:00" },
  { customerId: "cus_q6s1lk", currentVersion: "3.4.0", status: "Installed", added: "11/04/2026 15:20" },
  { customerId: "cus_t9u4jd", currentVersion: "3.4.0", status: "Installed", added: "27/03/2026 09:45" },
  { customerId: "cus_w2z5hg", currentVersion: "3.3.7", status: "Update Pending", added: "12/03/2026 17:00" },
  { customerId: "cus_p8a0rb", currentVersion: "3.4.0", status: "Installed", added: "25/02/2026 12:10" },
  { customerId: "cus_f5c7ms", currentVersion: "3.4.0", status: "Installed", added: "06/02/2026 08:00" },
];
