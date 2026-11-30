import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path: string) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("available-device queries and assignment guards exclude non-production hardware", async () => {
  const [
    onboardingPage,
    addService,
    replacePage,
    editPage,
    assignAction,
    canonicalAssign,
    replacementOp,
    registerForm,
    devicesTable,
  ] = await Promise.all([
    read("app/admin/subscriptions/canonical/new/page.tsx"),
    read("lib/services/subscription-service-addition-service.ts"),
    read("app/admin/devices/[id]/replace/page.tsx"),
    read("app/admin/devices/[id]/edit/page.tsx"),
    read("app/admin/devices/actions.ts"),
    read("lib/services/canonical-subscription-application-service.ts"),
    read("lib/services/device-assignment-operation-service.ts"),
    read("components/admin/device-register-form.tsx"),
    read("components/admin/devices-table-client.tsx"),
  ]);

  assert.match(onboardingPage, /usagePurpose:\s*"customer"/);
  assert.match(onboardingPage, /device:\s*\{\s*usagePurpose:\s*"customer"\s*\}/);
  assert.match(addService, /usagePurpose:\s*"customer"/);
  assert.match(addService, /device:\s*\{\s*usagePurpose:\s*"customer"\s*\}/);
  assert.match(replacePage, /usagePurpose:\s*"customer"/);
  assert.match(editPage, /usagePurpose:\s*"customer"/);
  assert.match(editPage, /isAssignablePurpose\(device\.usagePurpose\)/);
  assert.match(assignAction, /nonAssignablePurposeMessage/);
  assert.match(canonicalAssign, /nonAssignablePurposeMessage/);
  assert.match(replacementOp, /nonAssignablePurposeMessage/);
  assert.match(registerForm, /canAssignOnRegister/);
  assert.match(devicesTable, /isDeviceReadyToAssign/);
  assert.match(devicesTable, /Not available/);
});
