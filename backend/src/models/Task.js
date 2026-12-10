import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 120,
    },
    owner: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: false,
        maxlength: 2000,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
        index: true,
    },
    status: {
        type: String,
        enum: ["todo", "doing", "done"],
        default: "todo",
    },
    priority: {
        type: String,
        enum: ["low", "medium", "high"],
        default: "medium",
    },
    dueDate: {
        type: Date,
        default: null,
    },
}, {
    timestamps: true,
});

const Task = mongoose.model("Task", taskSchema, "tasks");

export default Task;