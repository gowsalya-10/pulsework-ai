import mongoose from "mongoose";
import { Server } from "socket.io";
import WsUserMap from "../src/models/wsUserMap.js";
import User from "../src/models/User.js";
import Workspace from "../src/models/Workspace.js";
import socketAuth from "./socketauth.js";
import socketHandler from "./socketHandler.js";
import createWorkspaceHandler from "./workspaceHandler.js";
import logger from "../config/logger.js";

export const setupWorkspaceSockets = (httpServer, allowedOrigins, app) => {
    const io = new Server(httpServer, {
        cors: {
            origin: allowedOrigins,
            credentials: true,
        },
    });

    io.use(socketAuth);
    const workspaceHandler = createWorkspaceHandler(io);
    app.set("workspaceHandler", workspaceHandler);
    socketHandler(io);

    io.on("connection", (socket) => {
        socket.on("workspace:create", async (payload = {}, acknowledge) => {
            const name = typeof payload?.name === "string" ? payload.name.trim() : "";
            if (!name || name.length > 100) {
                const result = {
                    ok: false,
                    error: "Workspace name must be between 1 and 100 characters.",
                };
                if (typeof acknowledge === "function") {
                    acknowledge(result);
                } else {
                    socket.emit("workspace:error", result);
                }
                return;
            }

            try {
                const workspace = await Workspace.create({
                    name,
                    owner: socket.data.userId,
                });
                try {
                    await WsUserMap.create({
                        userId: socket.data.userId,
                        workspaceId: workspace._id,
                        role: "admin",
                    });
                } catch (error) {
                    await Workspace.deleteOne({ _id: workspace._id });
                    throw error;
                }

                try {
                    await workspaceHandler.joinRoom(socket.data.userId, workspace._id);
                } catch (error) {
                    logger.error("Workspace created but could not join its socket room.", {
                        error: error.message,
                    });
                }

                const result = { ok: true, workspace };

                if (typeof acknowledge === "function") {
                    acknowledge(result);
                } else {
                    socket.emit("workspace:created", workspace);
                }
            } catch (error) {
                logger.error("Failed to create workspace.", { error: error.message });
                const result = {
                    ok: false,
                    error: "Unable to create the workspace.",
                };
                if (typeof acknowledge === "function") {
                    acknowledge(result);
                } else {
                    socket.emit("workspace:error", result);
                }
            }
        });

        socket.on("workspace:add-member", async (payload = {}, acknowledge) => {
            const workspaceId = payload?.workspaceId;
            const userId = payload?.userId;
            const respond = (eventName, result) => {
                if (typeof acknowledge === "function") {
                    acknowledge(result);
                } else {
                    socket.emit(eventName, result);
                }
            };

            if (payload?.role !== undefined && typeof payload.role !== "string") {
                respond("workspace:error", {
                    ok: false,
                    error: "Role must be a string.",
                });
                return;
            }

            const role = payload?.role === undefined
                ? "member"
                : payload.role.trim().toLowerCase();

            if (!mongoose.isValidObjectId(workspaceId) || !mongoose.isValidObjectId(userId)) {
                respond("workspace:error", {
                    ok: false,
                    error: "Valid workspaceId and userId values are required.",
                });
                return;
            }

            if (!["admin", "member"].includes(role)) {
                respond("workspace:error", {
                    ok: false,
                    error: "New members can only be assigned the admin or member role.",
                });
                return;
            }

            try {
                const requesterMapping = await WsUserMap.findOne({
                    workspaceId,
                    userId: socket.data.userId,
                });

                if (!requesterMapping || !["owner", "admin"].includes(requesterMapping.role)) {
                    respond("workspace:error", {
                        ok: false,
                        error: "Only workspace owners and admins can add members.",
                    });
                    return;
                }

                const workspace = await Workspace.findById(workspaceId).select("owner");
                if (!workspace) {
                    respond("workspace:error", {
                        ok: false,
                        error: "Workspace not found.",
                    });
                    return;
                }

                if (role === "admin" && String(workspace.owner) !== socket.data.userId) {
                    respond("workspace:error", {
                        ok: false,
                        error: "Only the workspace creator can assign the admin role.",
                    });
                    return;
                }

                const userExists = await User.exists({ _id: userId });
                if (!userExists) {
                    respond("workspace:error", {
                        ok: false,
                        error: "User not found.",
                    });
                    return;
                }

                const mapping = await WsUserMap.create({
                    userId,
                    workspaceId,
                    role,
                });
                respond("workspace:member-added", { ok: true, mapping });
            } catch (error) {
                if (error.code === 11000) {
                    respond("workspace:error", {
                        ok: false,
                        error: "User is already a member of this workspace.",
                    });
                    return;
                }

                logger.error("Failed to add workspace member.", { error: error.message });
                respond("workspace:error", {
                    ok: false,
                    error: "Unable to add the workspace member.",
                });
            }
        });
    });

    return io;
};

export default Workspace;