import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readRememberedGoogleAccounts,
  rememberGoogleAccount,
  removeRememberedGoogleAccount,
} from "@/lib/remembered-google-accounts";

describe("Remembered Google Accounts Helper", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });
  });

  it("stores only non-sensitive metadata and deduplicates by email", () => {
    rememberGoogleAccount({
      email: "Customer@Example.COM",
      displayName: "Asha Verma",
      photoURL: "https://lh3.googleusercontent.com/avatar.png",
    });
    const list = rememberGoogleAccount({
      email: "customer@example.com",
      displayName: "Asha Verma Updated",
      photoURL: "https://lh3.googleusercontent.com/avatar2.png",
    });

    expect(list).toHaveLength(1);
    expect(list[0]?.email).toBe("customer@example.com");
    expect(list[0]?.displayName).toBe("Asha Verma Updated");
    expect(Object.keys(list[0] ?? {}).sort()).toEqual([
      "displayName",
      "email",
      "lastUsedAt",
      "photoURL",
    ]);
  });

  it("caps stored accounts at 5 and removes entries cleanly", () => {
    for (let i = 1; i <= 7; i += 1) {
      rememberGoogleAccount({ email: `user${i}@packntry.test`, displayName: `User ${i}` });
    }
    expect(readRememberedGoogleAccounts()).toHaveLength(5);

    const afterRemove = removeRememberedGoogleAccount("user7@packntry.test");
    expect(afterRemove.some((a) => a.email === "user7@packntry.test")).toBe(false);
  });

  it("rejects non-http photo URLs", () => {
    const list = rememberGoogleAccount({
      email: "safe@packntry.test",
      displayName: "Safe User",
      photoURL: "javascript:alert(1)",
    });
    expect(list[0]?.photoURL).toBeNull();
  });
});
