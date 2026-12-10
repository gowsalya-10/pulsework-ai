import requireAuth from "../middleware/authenticate";
import { describe, expect, jest, test } from "@jest/globals";
import jwt from "jsonwebtoken";

describe("Testing Authentication requirement middleware", () => {
    test("Auth header is missing", () => {
        const req = { headers: {} };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };
        const next = jest.fn();

        requireAuth(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Login required" });
        expect(next).not.toHaveBeenCalled();
    });

    test("Token format is not Bearer", () => {
        const req = { headers: { authorization: "Basic test-token" } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };
        const next = jest.fn();

        requireAuth(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Login required" });
        expect(next).not.toHaveBeenCalled();
    });

    test("Bearer format has no token", () => {
        const req = { headers: { authorization: "Bearer " } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };
        const next = jest.fn();

        requireAuth(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Login required" });
        expect(next).not.toHaveBeenCalled();
    });

    test("Valid Bearer token authenticates the request", () => {
        process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";
        const token = jwt.sign(
            { email: "test@example.com" },
            process.env.JWT_SECRET,
            { subject: "user-123", expiresIn: "1h", algorithm: "HS256" }
        );
        const req = { headers: { authorization: `Bearer ${token}` } };
        const res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };
        const next = jest.fn();

        requireAuth(req, res, next);

        expect(req.userId).toBe("user-123");
        expect(req.userEmail).toBe("test@example.com");
        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();    });
});