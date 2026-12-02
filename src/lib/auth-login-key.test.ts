import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildVerifyCodeBody,
  buildVerifyLoginKeyBody,
  mapLoginKeyError,
  sanitizeLoginKey,
  stripLoginKeyFromSearch,
} from "./auth-login-key";

describe("auth-login-key", () => {
  it("accepts opaque url-safe keys", () => {
    assert.equal(sanitizeLoginKey("AbCdEfGhIjKlMnOpQrStUv"), "AbCdEfGhIjKlMnOpQrStUv");
    assert.equal(sanitizeLoginKey("  aaaa_bbbb-cccc_dddd  "), "aaaa_bbbb-cccc_dddd");
  });

  it("rejects short, long, or unsafe keys", () => {
    assert.equal(sanitizeLoginKey("short"), null);
    assert.equal(sanitizeLoginKey("123456"), null);
    assert.equal(sanitizeLoginKey("has spaces in key!!"), null);
    assert.equal(sanitizeLoginKey("a".repeat(200)), null);
    assert.equal(sanitizeLoginKey(""), null);
    assert.equal(sanitizeLoginKey(null), null);
  });

  it("builds verify bodies for code and loginKey", () => {
    assert.deepEqual(buildVerifyCodeBody("123456"), { code: "123456", entrySite: "prof" });
    assert.deepEqual(buildVerifyLoginKeyBody("AbCdEfGhIjKlMnOpQrStUv"), {
      loginKey: "AbCdEfGhIjKlMnOpQrStUv",
      entrySite: "prof",
    });
  });

  it("strips loginKey from the query string without leaking other params", () => {
    assert.equal(
      stripLoginKeyFromSearch("?loginKey=AbCdEfGhIjKlMnOpQrStUv&returnTo=%2Fscanner"),
      "?returnTo=%2Fscanner",
    );
    assert.equal(stripLoginKeyFromSearch("?loginKey=AbCdEfGhIjKlMnOpQrStUv"), "");
  });

  it("maps expired/used and wrong-site loginKey errors", () => {
    assert.match(mapLoginKeyError(401, null), /недействительна|уже использована/i);
    assert.match(
      mapLoginKeyError(401, { error: "Код выдан для другого кабинета. Запросите новый код." }),
      /другого кабинета/i,
    );
    assert.match(mapLoginKeyError(429, { retryAfter: 12 }), /12 сек/i);
  });
});
