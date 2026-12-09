import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parse_server_env } from "@/lib/env_schema";

const make_key = () => randomBytes(32).toString("base64");

function build_valid_env(): Record<string, string> {
  return {
    NODE_ENV: "test",
    DATABASE_URL: "mysql://fictitious_user:fictitious_pass@localhost:3306/organizate_test",
    APP_URL: "http://localhost:3000",
    BETTER_AUTH_URL: "http://localhost:3000",
    BETTER_AUTH_SECRET: "x".repeat(40),
    FIELD_ENCRYPTION_KEYS: JSON.stringify({ k1: make_key() }),
    FIELD_ENCRYPTION_ACTIVE_KEY_ID: "k1",
    LOOKUP_HMAC_KEY: make_key(),
  };
}

describe("parse_server_env", () => {
  it("accepts a valid configuration and applies defaults", () => {
    const env = parse_server_env(build_valid_env());
    expect(env.STORAGE_DRIVER).toBe("local_disk");
    expect(Object.keys(env.FIELD_ENCRYPTION_KEYS)).toEqual(["k1"]);
  });

  it("rejects a missing database url without echoing secret values", () => {
    const source = build_valid_env();
    delete source.DATABASE_URL;
    expect(() => parse_server_env(source)).toThrow(/DATABASE_URL/);
  });

  it("rejects an active key id that is not in the key ring", () => {
    const source = { ...build_valid_env(), FIELD_ENCRYPTION_ACTIVE_KEY_ID: "k9" };
    expect(() => parse_server_env(source)).toThrow(/FIELD_ENCRYPTION_ACTIVE_KEY_ID/);
  });

  it("rejects a lookup key equal to an encryption key", () => {
    const shared_key = make_key();
    const source = {
      ...build_valid_env(),
      FIELD_ENCRYPTION_KEYS: JSON.stringify({ k1: shared_key }),
      LOOKUP_HMAC_KEY: shared_key,
    };
    expect(() => parse_server_env(source)).toThrow(/LOOKUP_HMAC_KEY/);
  });

  it("rejects keys that are not 32 bytes", () => {
    const source = { ...build_valid_env(), LOOKUP_HMAC_KEY: Buffer.from("short").toString("base64") };
    expect(() => parse_server_env(source)).toThrow(/LOOKUP_HMAC_KEY/);
  });

  it("never includes secret values in the error message", () => {
    const secret = "super_secret_value_that_must_not_leak";
    const source = { ...build_valid_env(), BETTER_AUTH_SECRET: "short", LOOKUP_HMAC_KEY: secret };
    try {
      parse_server_env(source);
      expect.unreachable();
    } catch (error) {
      expect((error as Error).message).not.toContain(secret);
    }
  });

  it("requires bucket credentials when using s3 storage", () => {
    const source = { ...build_valid_env(), STORAGE_DRIVER: "s3" };
    expect(() => parse_server_env(source)).toThrow(/STORAGE_BUCKET/);
  });
});
