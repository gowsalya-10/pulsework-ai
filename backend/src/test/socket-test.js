import http from "node:http";
import { Server } from "socket.io";
import logger from "../../config/logger.js";

const server = http.createServer();
const io = new Server(server);

io.on("connection", (socket) => {
    logger.info("A user is connected.");

    socket.on("hello", (_message, acknowledge) => {
        logger.info("Received a socket test message.");
        if (typeof acknowledge === "function") {
            acknowledge("got it");
        }
    });

    socket.on("disconnect", () => {
        logger.info("A user disconnected.");
    });
});

const port = Number(process.env.SOCKET_TEST_PORT || 3001);
server.listen(port, () => {
    logger.info("Socket test server listening.", { port });
});

