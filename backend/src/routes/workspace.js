import { Router } from "express";
import Workspace from "../models/Workspace.js";
import WsUserMap from "../models/wsUserMap.js";
import authenticate from "../middleware/authenticate.js";
import logger from "../../config/logger.js";

const router = Router();
router.use(authenticate);

router.get("/", async (req, res) => {
    try {
        const mappings = await WsUserMap.find({ userId: req.userId })
            .populate("workspaceId", "name owner");
        const workspaces = mappings
            .filter((mapping) => mapping.workspaceId)
            .map((mapping) => ({
                _id: mapping.workspaceId._id,
                name: mapping.workspaceId.name,
                owner: mapping.workspaceId.owner,
                role: mapping.role,
            }));

        return res.json(workspaces);
    } catch (error) {
        logger.error("Could not load user workspaces.", { error: error.message });
        return res.status(500).json({ message: "Unable to load workspaces." });
    }
});

router.post("/addWorkspace", async (req, res) => {
    const content = req.body?.content;
    const name = typeof content?.name === "string" ? content.name.trim() : "";

    if (!name || name.length > 100) {
        return res.status(400).json({
            message: "Workspace name must be between 1 and 100 characters.",
        });
    }

    let workspace;
    try {
        workspace = await Workspace.create({
            name,
            owner: req.userId,
        });
        const mapping = await WsUserMap.create({
            userId: req.userId,
            workspaceId: workspace._id,
            role: "admin",
        });

        const workspaceHandler = req.app.get("workspaceHandler");
        try {
            await workspaceHandler.joinRoom(req.userId, workspace._id);
        } catch (error) {
            logger.error("Workspace created but could not join its socket room.", {
                error: error.message,
            });
        }

        return res.status(201).json({
            message: "Workspace created successfully.",
            result: workspace,
            mapping,
        });
    } catch (error) {
        if (workspace) {
            try {
                await Workspace.deleteOne({ _id: workspace._id });
            } catch (cleanupError) {
                logger.error("Failed to remove workspace after mapping error.", {
                    error: cleanupError.message,
                });
            }
        }

        logger.error("Workspace creation failed.", { error: error.message });
        return res.status(500).json({ message: "Workspace creation failed." });
    }
});

export default router;
