import type { AdminSettings } from "@/lib/types";

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  googleEnabled: true,
  phoneEnabled: false,
  demoAuthEnabled: true,
  tapQuizEnabled: true,
  accounts: [
    {
      email: "admin@kwizmash.local",
      name: "Prototype admin",
      role: "admin",
      authMethods: ["demo"],
    },
  ],
  groups: [
    {
      id: "family",
      name: "Family night",
      memberEmails: [],
    },
  ],
};
