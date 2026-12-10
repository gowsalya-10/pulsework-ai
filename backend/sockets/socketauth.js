import jwt from "jsonwebtoken";

const socketAuth = (socket, next) => {
    const authorization = socket.handshake.headers.authorization || "";
    const bearerToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    const cookieHeader = socket.handshake.headers.cookie || "";
    const sessionCookie = cookieHeader
        .split(";")
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith("pulseworks_session="));
    const cookieToken = sessionCookie?.slice("pulseworks_session=".length);
    const token = socket.handshake.auth?.token || bearerToken || cookieToken;

    if (typeof token !== "string" || !token) {
        return next(new Error("Authentication required."));
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"],
        });
    } catch {
        return next(new Error("Invalid or expired session."));
    }

    if (typeof payload === "string" || !payload.sub) {
        return next(new Error("Invalid session."));
    }

    socket.data.userId = payload.sub;
    return next();
};

export default socketAuth;