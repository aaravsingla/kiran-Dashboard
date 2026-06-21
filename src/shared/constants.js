// src/shared/constants.js
export const FIELD_NAMES = [
    "fullName", "monthlyIncome", "loanAmount", "loanPurpose",
    "desiredTenure", "employmentType", "existingEMIs", "panLast4", "city"
  ];
  export const TOTAL_FIELDS = 9;
  export const STATUS = { WAITING: "waiting", ACTIVE: "active", ENDED: "ended" };
  export const FRAUD_STATUS = { OK: "ok", SOFT: "soft", HARD: "hard" };
  export const CONSENT_STATES = ["none", "disclosed", "requested", "granted", "verified"];
  export const TIERS = { A: "A", B: "B", C: "C", REJECT: "reject" };