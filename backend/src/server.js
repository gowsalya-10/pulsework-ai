import "dotenv/config";
import { createServer } from "node:http";
import express from "express";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import taskRouter from "./routes/tasks.js";
import postRouter from "./routes/posts.js";
import authRouter from "./routes/auth.js";
import aiRouter from "./routes/ai.js";
import workspaceRouter from "./routes/workspace.js";
import cors from "cors";
import morgan from "morgan";
import aiRateLimiter from "./middleware/rateLimit.js";
import { setupWorkspaceSockets } from "../sockets/sockets.js";
import logger from "../config/logger.js";
import cloudinary from "../config/cloudinary.js";
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
}

export const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN
    || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

if (process.env.NODE_ENV !== "production") {
    allowedOrigins.push("http://localhost:5174", "http://127.0.0.1:5174");
}

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        callback(new Error("Origin is not allowed by CORS."));
    },
    credentials: true,
}));


// Middleware

app.use(morgan("combined", {
    stream: {
        write: (message) => {
            logger.http(message.trim());
        },
    },
}));

// Health API

app.get("/api/health", (req, res) => {
    res.json({
        application: "PulseWorks AI",
        status: "running"
    });
});

// Routes

app.use("/api/auth", authRouter);
app.use("/api/tasks", taskRouter);
app.use("/api/task", taskRouter);
app.use("/api/posts", postRouter);
app.use("/api/ai", aiRateLimiter, aiRouter);   
app.use("/api/workspaces", workspaceRouter);
// Home API

app.get("/", (req, res) => {
    res.json({
        Name: "Alex"
    });
});

// MongoDB Connection

mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/Pulse-Ai")
    .then(() => {
        logger.info("MongoDB connected.");

        const port = Number(process.env.PORT || 3000);
        const server = createServer(app);
        const io = setupWorkspaceSockets(server, allowedOrigins, app);
        io.on("connection", (socket) => {
            logger.info("Socket connected.", { socketId: socket.id });

            socket.on("disconnect", () => {
                logger.info("Socket disconnected.", { socketId: socket.id });
            });
        });

        server.listen(port, () => {
            logger.info("API listening.", { url: `http://localhost:${port}` });
        });
    })
    .catch((error) => {
        logger.error("Could not start the application.", { error: error.message });
        process.exit(1);
    });