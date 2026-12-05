import { describe, it, expect, beforeAll } from "vitest";
import { makeJWT, validateJWT, hashPassword, checkPasswordHash, extractBearerToken } from "./auth.js";
import { UnauthorizedError, BadRequestError } from "./api/errors.js";

describe("Password Hashing", () => {
  const password1 = "correctPassword123!";
  const password2 = "anotherPassword456!";
  let hash1: string;
  let hash2: string;

  beforeAll(async () => {
    hash1 = await hashPassword(password1);
    hash2 = await hashPassword(password2);
  });

  it("should return true for the correct password", async () => {
    expect(await checkPasswordHash(password1, hash1)).toBe(true);
  });

  it("should return false for the wrong password", async () => {
    expect(await checkPasswordHash(password2, hash1)).toBe(false);
  });

  it("should produce different hashes for different passwords", () => {
    expect(hash1).not.toBe(hash2);
  });

  it("should return false for an invalid hash", async () => {
    expect(await checkPasswordHash(password1, "not-a-hash")).toBe(false);
  });
});

describe("JWT", () => {
  const userID = "c2a3e5f0-1234-4abc-9def-0123456789ab";
  const secret = "test-secret";
  let validToken: string;

  beforeAll(() => {
    validToken = makeJWT(userID, 3600, secret);
  });

  it("should return the user ID for a valid token", () => {
    expect(validateJWT(validToken, secret)).toBe(userID);
  });

  it("should reject a token signed with the wrong secret", () => {
    expect(() => validateJWT(validToken, "wrong-secret")).toThrow(UnauthorizedError);
  });

  it("should reject an expired token", () => {
    const expiredToken = makeJWT(userID, -1, secret);
    expect(() => validateJWT(expiredToken, secret)).toThrow(UnauthorizedError);
  });

  it("should reject a malformed token", () => {
    expect(() => validateJWT("not.a.jwt", secret)).toThrow(UnauthorizedError);
  });

  it("should reject a tampered token", () => {
    const [header, , signature] = validToken.split(".");
    const fakePayload = Buffer.from(
      JSON.stringify({ iss: "chirpy", sub: "someone-else", iat: 0, exp: 9999999999 }),
    ).toString("base64url");
    expect(() => validateJWT(`${header}.${fakePayload}.${signature}`, secret)).toThrow(
      UnauthorizedError,
    );
  });
});

describe("Bearer", () => {
const test1 = "Bearer abc123";
const test2 = "Bearer   abc123";
const test3 = "  Bearer abc123 ";
const test4 = "Bearerabc123";
const test5 = "Bearer ";
const test6 = "abc123";
const test7 = "";
  it ("Expected input should return the bearer hash", () => {
    expect(extractBearerToken(test1)).toBe("abc123");
  });

  it ("Extra spaces between, should return the bearer hash", () => {
    expect(extractBearerToken(test2)).toBe("abc123");
  });

  it ("Extra spaces at ends should return hash", () => {
    expect(extractBearerToken(test3)).toBe("abc123");
  });

  it ("no spaces at all should throw", () => {
    expect(() => extractBearerToken(test4)).toThrow(BadRequestError);
  });

  it ("Empty hash should throw", () => {
    expect(() => extractBearerToken(test5)).toThrow(BadRequestError);
  });

  it ("No Bearer should throw error", () => {
    expect(() => extractBearerToken(test6)).toThrow(BadRequestError);
  });

  it ("empty string should throw error", () => {
    expect(() => extractBearerToken(test7)).toThrow(BadRequestError);
  });

});