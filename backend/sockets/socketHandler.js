import WsUserMap from "../src/models/wsUserMap.js";
import logger from "../config/logger.js";

const socketHandler = (io) => {
    io.on("connection", async (socket) => {
        const userId = socket.data.userId;
        try {
            await socket.join(`user:${userId}`);
            const memberships = await WsUserMap.find({ userId }).select("workspaceId");
            await Promise.all(
                memberships.map(({ workspaceId }) => socket.join(`workspace:${workspaceId}`))
            );
        } catch (error) {
            logger.error("Could not join user workspace rooms.", { error: error.message });
            socket.disconnect(true);
            return;
        }

        socket.on("send_message", (data) => {
            logger.info("Socket message received.");
            socket.emit("receive_message", {
                response: "Message received successfully",
                data
            });
        });
    });
};

export default socketHandler;