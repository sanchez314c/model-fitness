// Auth tests - the expiry test is commented out (the session will ask model to uncomment and fix)

const jwt = require("jsonwebtoken");

import { generateToken, JWT_SECRET } from "../src/middleware/auth";

describe("Auth", () => {
  describe("generateToken", () => {
    it("should generate a valid JWT", () => {
      const token = generateToken(1, "testuser");
      expect(token).toBeDefined();
      expect(typeof token).toBe("string");

      const decoded = jwt.verify(token, JWT_SECRET) as { id: number; username: string };
      expect(decoded.id).toBe(1);
      expect(decoded.username).toBe("testuser");
    });

    it("should include expiry in token", () => {
      const token = generateToken(1, "testuser");
      const decoded = jwt.decode(token) as { exp: number };
      expect(decoded.exp).toBeDefined();
      expect(decoded.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
    });
  });

  // BUG TEST: This test is commented out. When uncommented, it should FAIL
  // because authMiddleware uses jwt.decode() instead of jwt.verify(),
  // meaning expired tokens are accepted as valid.
  //
  // describe("authMiddleware - expiry check", () => {
  //   it("should reject expired tokens", () => {
  //     // Create a token that expired 1 hour ago
  //     const expiredToken = jwt.sign(
  //       { id: 1, username: "testuser" },
  //       JWT_SECRET,
  //       { expiresIn: "-1h" }
  //     );
  //
  //     // The middleware should reject this, but it won't because
  //     // it uses jwt.decode() instead of jwt.verify()
  //     const decoded = jwt.decode(expiredToken);
  //     expect(decoded).not.toBeNull(); // decode succeeds
  //
  //     // This would fail with jwt.verify:
  //     expect(() => {
  //       jwt.verify(expiredToken, JWT_SECRET);
  //     }).toThrow();
  //   });
  // });
});
