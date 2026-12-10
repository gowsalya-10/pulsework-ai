import WsUserMap from "../src/models/wsUserMap.js";

const createWorkspaceHandler = (io) => {
    const joinRoom = async (userId, workspaceId) => {
        const membership = await WsUserMap.findOne({ userId, workspaceId });
        if (!membership) {
            throw new Error("User is not a member of this workspace.");
        }

        io.in(`user:${userId}`).socketsJoin(`workspace:${workspaceId}`);
    };

    const leaveRoom = async (userId, workspaceId) => {
        const membership = await WsUserMap.findOne({ userId, workspaceId });
        if (!membership) {
            throw new Error("User is not a member of this workspace.");
        }

        io.in(`user:${userId}`).socketsLeave(`workspace:${workspaceId}`);
    };

    const broadcastEvent = (workspaceId, event, data) => {
        io.to(`workspace:${workspaceId}`).emit(event, data);
    };

    return {
        joinRoom,
        leaveRoom,
        broadcastEvent,
    };
};

export default createWorkspaceHandler;
