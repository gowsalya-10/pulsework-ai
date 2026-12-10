
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import authenticate from "../middleware/authenticate.js";
import logger from "../../config/logger.js";

const router = Router();

const sessionCookie = "pulseworks_session";
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: sessionDurationMs,
    path: "/",
});

// Generate JWT and create session cookie
const createSession = (res, user) => {
    const token = jwt.sign(
        { email: user.email },
        process.env.JWT_SECRET,
        {
            subject: user.id,
            expiresIn: "7d",
            algorithm: "HS256"
        }
    );

    res.cookie(sessionCookie, token, cookieOptions());
    return token;
};

// Send user details
const sendUser = (res, user, token, status = 200) => {
    res.status(status).json({
        user: {
            id: user.id,
            email: user.email,
        },
        token,
    });
};

// REGISTER
router.post("/register", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
            message: "Enter a valid email address."
        });
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            message: "Password must be at least 8 characters and no more than 72 bytes."
        });
    }

    return User.findOne({ email })
        .then((existingUser) => {
            if (existingUser) {
                res.status(409).json({
                    message: "An account with this email already exists."
                });
                return null;
            }

            return bcrypt.hash(password, 12)
                .then((passwordHash) => User.create({ email, passwordHash }))
                .then((user) => {
                    logger.info("User registration completed.");

                    const token = createSession(res, user);
                    sendUser(res, user, token, 201);
                });
        })
        .catch((error) => {
            logger.error("Registration failed.", { error: error.message });
            res.status(500).json({
                message: "Unable to create your account right now."
            });
        });
});

// LOGIN
router.post("/login", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required."
        });
    }

    return User.findOne({ email })
        .select("+passwordHash")
        .then((user) => {
            if (!user || !user.passwordHash) {
                res.status(401).json({
                    message: "Email or password is incorrect."
                });
                return null;
            }

            return bcrypt.compare(password, user.passwordHash)
                .then((matches) => {
                    if (!matches) {
                        res.status(401).json({
                            message: "Email or password is incorrect."
                        });
                        return;
                    }

                    const token = createSession(res, user);
                    logger.info("User login completed.");
                    sendUser(res, user, token);
                });
        })
        .catch((error) => {
            logger.error("Login failed.", { error: error.message });
            res.status(500).json({
                message: "Unable to log in right now."
            });
        });
});

// LOGOUT
router.post("/logout", (req, res) => {
    res.clearCookie(sessionCookie, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
    });

    res.status(204).end();
});

// CHECK CURRENT SESSION
router.get("/me", (req, res) => {
    if (!req.cookies?.[sessionCookie]) {
        return res.json({ user: null });
    }

    authenticate(req, res, () => {
        res.json({
            user: {
                id: req.userId,
                email: req.userEmail,
            },
        });
    });
});

export default router;
