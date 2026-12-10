import mongoose from "mongoose";

const wsUserMapSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
    },
    role: {
        type: String,
        enum: ["owner", "admin", "member"],
        required: true,
        default: "member",
    },
});

wsUserMapSchema.index({ userId: 1, workspaceId: 1 }, { unique: true });

const Map = mongoose.model("Map", wsUserMapSchema, "wsUserMaps");

export default Map;