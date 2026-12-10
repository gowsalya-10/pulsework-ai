import jwt from "jsonwebtoken";

const requireAuth  = (req, res, next) => {
    const authorization = typeof req.get === "function"
        ? req.get("authorization") || ""
        : req.headers?.authorization || req.headers?.Authorization || "";
    const bearerMatch = typeof authorization === "string"
        ? authorization.trim().match(/^Bearer[ \t]+([^\s]+)$/i)
        : null;
    const token = authorization
        ? bearerMatch?.[1]
        : req.cookies?.pulseworks_session;
 
    if (!token) {
        return res.status(401).json({ message: "Login required" });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"],
        });

        if (typeof payload === "string" || !payload.sub) {
            return res.status(401).json({ message: "Your session is invalid. Please log in again." });
        }

        req.userId = payload.sub;
        req.userEmail = payload.email;
        next();
    } catch {
        res.status(401).json({ message: "Your session has expired. Please log in again." });
    }
};

export default requireAuth;
