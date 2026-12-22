import express from "express";
import "dotenv/config";
import cors from "cors";
import sequelize, { connectDB } from "./config/database/db.js";
import "./usermanagement/models/index.js"; // loads User, Address and their associations
import userRoutes from "./usermanagement/routes/user.routes.js";
import { UPLOAD_DIR } from "./usermanagement/middleware/multer.middlewear.js";

const app = express();
app.use(express.json());
app.use(cors({
    origin: "*"
}));

const PORT = process.env.PORT || 3000;

app.use("/uploads", express.static(UPLOAD_DIR));
app.use(userRoutes);

const startServer = async () => {
    try {
        await connectDB();

        // Auto-create tables only outside production.
        // In production, tables must already exist (use migrations).
        if (process.env.NODE_ENV !== "production") {
            await sequelize.sync({alter: true});
            console.log("Database tables synced (non-production mode)");
        } else {
            console.log("Production mode: skipping automatic table sync");
        }

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Application startup failed:", error.message);
        process.exit(1);
    }
};

startServer();