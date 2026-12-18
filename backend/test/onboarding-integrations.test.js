import test from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/User.js";
import { completeUserOnboarding } from "../src/services/user.service.js";
import { completeOnboardingSchema } from "../src/validators/user.validator.js";

test("onboarding saves tool preferences without marking integrations connected", async t => {
  const user = {
    _id: "owner", onboarding: { connectedApps: ["existing"] },
    save: async () => {},
  };
  t.mock.method(User, "findById", async () => user);
  const input = completeOnboardingSchema.parse({ preferredIntegrations: ["slack", "google-meet", "slack"] });
  const result = await completeUserOnboarding("owner", input);
  assert.deepEqual(result.onboarding.preferredIntegrations, ["slack", "google-meet"]);
  assert.deepEqual(result.onboarding.connectedApps, ["existing"]);
  assert.equal(result.onboardingCompleted, true);
});
