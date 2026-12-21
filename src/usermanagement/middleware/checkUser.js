import jwt from "jsonwebtoken";
export const checkUser = (req, res, next) => {
    const header = req.headers["authorization"];
    const token = header && header.split(" ")[1]; // "Bearer <token>"
    if (!token) {
        return res.status(400).json({
            error: "Token is required"
        });
    }
    try {
       req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({
            error: "Invalid token"
        });
    }

    next();
};