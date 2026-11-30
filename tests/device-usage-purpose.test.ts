import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isDeviceReadyToAssign, type DeviceListRow } from "../lib/admin/device-list";
import {
  isAssignablePurpose,
  isCustomerPurpose,
  nonAssignablePurposeMessage,
} from "../lib/admin/device-usage-purpose";

describe("device usage purpose assignment", () => {
  it("treats only production hardware as assignable", () => {
    assert.equal(isCustomerPurpose("customer"), true);
    assert.equal(isAssignablePurpose("customer"), true);
    for (const purpose of ["internal_demo", "field_test", "personal"] as const) {
      assert.equal(isAssignablePurpose(purpose), false);
      assert.match(nonAssignablePurposeMessage(purpose), /cannot be assigned/);
    }
  });
});

function row(overrides: Partial<DeviceListRow> = {}): DeviceListRow {
  return {
    id: "d1",
    label: null,
    imei: "123",
    serialNumber: null,
    firmwareVersion: null,
    status: "in_stock",
    condition: "new",
    usagePurpose: "customer",
    objectType: null,
    tags: [],
    deviceModel: { name: "GT06", manufacturer: null },
    modelInitials: "GT",
    sim: null,
    assignedCustomer: null,
    ...overrides,
  };
}

describe("isDeviceReadyToAssign", () => {
  it("is true for sound unassigned production stock", () => {
    assert.equal(isDeviceReadyToAssign(row()), true);
  });

  it("excludes internal, demo, field-test, and personal units", () => {
    assert.equal(isDeviceReadyToAssign(row({ usagePurpose: "internal_demo" })), false);
    assert.equal(isDeviceReadyToAssign(row({ usagePurpose: "field_test" })), false);
    assert.equal(isDeviceReadyToAssign(row({ usagePurpose: "personal" })), false);
  });

  it("excludes faulty, assigned, or not-in-stock units", () => {
    assert.equal(isDeviceReadyToAssign(row({ condition: "faulty" })), false);
    assert.equal(isDeviceReadyToAssign(row({ status: "assigned" })), false);
    assert.equal(
      isDeviceReadyToAssign(row({ assignedCustomer: { id: "c1", displayName: "Acme", initials: "A" } })),
      false,
    );
  });
});
