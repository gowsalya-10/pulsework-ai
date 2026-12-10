
import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import WsUserMap from "../models/wsUserMap.js";
import authenticate from "../middleware/authenticate.js";
import logger from "../../config/logger.js";

const router = Router();
router.use(authenticate);

const requireWorkspaceAccess = (source, elevatedRoleOnly = false) => async (req, res, next) => {
    const workspaceId = source === "body"
        ? req.body?.workspaceId
        : req.query.workspaceId;

    if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "A valid workspaceId is required." });
    }

    try {
        const mapping = await WsUserMap.findOne({
            userId: req.userId,
            workspaceId,
        }).select("role workspaceId");

        if (!mapping) {
            return res.status(403).json({ message: "You are not a member of this workspace." });
        }

        if (elevatedRoleOnly && !["owner", "admin"].includes(mapping.role)) {
            return res.status(403).json({
                message: "Only workspace owners or admins can create tasks.",
            });
        }

        req.workspaceId = mapping.workspaceId;
        next();
    } catch (error) {
        logger.error("Could not verify workspace access for task request.", {
            error: error.message,
        });
        return res.status(500).json({ message: "Unable to verify workspace access." });
    }
};

// GET all tasks
router.get("/", requireWorkspaceAccess("query"), (req, res) => {
    return Task.find({ userId: req.userId, workspaceId: req.workspaceId }).sort({ createdAt: -1 })
        .then((tasks) => res.json(tasks))
        .catch((err) => res.status(500).json({ error: err.message }));
});

// GET task by ID
router.get("/:id", requireWorkspaceAccess("query"), (req, res) => {
    return Task.findOne({
        _id: req.params.id,
        userId: req.userId,
        workspaceId: req.workspaceId,
    })
        .then((task) => {
            if (!task) {
                return res.status(404).json({ message: "Task not found" });
            }

            res.json(task);
        })
        .catch((err) => res.status(400).json({ error: err.message }));
});

// POST create task
router.post("/", requireWorkspaceAccess("body", true), (req, res) => {
    const {
        title,
        description = "",
        status = "todo",
        priority = "medium",
        dueDate = null,
    } = req.body;

    return Task.create({
        title,
        description,
        status,
        priority,
        dueDate: dueDate || null,
        owner: req.userEmail,
        userId: req.userId,
        workspaceId: req.workspaceId,
    })
        .then((newTask) => {
            try {
                const workspaceHandler = req.app.get("workspaceHandler");
                workspaceHandler.broadcastEvent(req.workspaceId, "new_task", newTask);
            } catch (error) {
                logger.error("Task created but could not be broadcast to its workspace.", {
                    error: error.message,
                });
            }

            return res.status(201).json(newTask);
        })
        .catch((err) => res.status(400).json({ error: err.message }));
});

// PUT update task
router.put("/:id", requireWorkspaceAccess("query"), (req, res) => {
    const { title, description, status, priority, dueDate } = req.body;
    const updates = { title, description, status, priority };
    if (dueDate !== undefined) {
        updates.dueDate = dueDate || null;
    }
    Object.keys(updates).forEach((key) => {
        if (updates[key] === undefined) {
            delete updates[key];
        }
    });

    return Task.findOneAndUpdate(
        { _id: req.params.id, userId: req.userId, workspaceId: req.workspaceId },
        updates,
        { new: true, runValidators: true }
    )
        .then((updatedTask) => {
            if (!updatedTask) {
                return res.status(404).json({ message: "Task not found" });
            }

            res.json({
                message: "Task Updated Successfully",
                updatedTask
            });
        })
        .catch((err) => res.status(400).json({ error: err.message }));
});

// DELETE task
router.delete("/:id", requireWorkspaceAccess("query"), (req, res) => {
    return Task.findOneAndDelete({
        _id: req.params.id,
        userId: req.userId,
        workspaceId: req.workspaceId,
    })
        .then((deletedTask) => {
            if (!deletedTask) {
                return res.status(404).json({ message: "Task not found" });
            }

            res.json({
                message: "Successfully deleted",
                deletedTask
            });
        })
        .catch((err) => res.status(400).json({ error: err.message }));
});

export default router;
