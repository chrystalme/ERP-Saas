"use client";

/**
 * DEV-ONLY AUTO-FILL HELPER — REMOVE BEFORE PRODUCTION.
 *
 * Renders a small "Fill sample data" button that calls `onFill` to populate the
 * form. Intended only to speed up local manual testing so you don't have to type
 * KYC/registration data by hand.
 *
 * To remove for production: delete the import + the <DevFillButton .../> usage
 * on each page (login + register). No other code depends on this file.
 */
export default function DevFillButton({ onFill }: { onFill: () => void }) {
  return (
    <button
      type="button"
      onClick={onFill}
      title="DEV-ONLY: autofill sample data"
      style={{
        width: "100%",
        marginTop: 10,
        padding: "8px 12px",
        fontSize: 13,
        fontWeight: 600,
        color: "#92400e",
        background: "#fef3c7",
        border: "1px dashed #f59e0b",
        borderRadius: 8,
        cursor: "pointer",
      }}
    >
      🧪 DEV: Fill sample data
    </button>
  );
}

/** Shared sample credentials for the login form (matches seeded admin user). */
export const SAMPLE_LOGIN = {
  email: "admin@erp.test",
  password: "Admin123!",
};

/** Shared sample KYC registration payload for the register form. */
export const SAMPLE_REGISTER = {
  email: "acme@acme-test.com",
  password: "Test123!",
  confirm: "Test123!",
  legalEntityName: "Acme Industries LLC",
  entityType: "LLC",
  registrationNumber: "US-12345678",
  countryOfIncorp: "US",
  registeredAddress: "1 Market St, San Francisco, CA 94105",
  establishedDate: "2015-06-01",
  repFullName: "Jane Doe",
  repPhone: "+14155550123",
  repIdType: "Passport",
  repIdNumber: "X1234567",
  isPep: false,
  acceptedTerms: true,
};
