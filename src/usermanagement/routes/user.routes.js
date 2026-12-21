import { Router } from "express";
import { checkUser } from "../middleware/checkUser.js";
import { getUsers ,postUser,getUser} from "../controllers/user.controller.js";

const router = Router();

router.get("/users", checkUser, getUsers);
router.post("/signup", postUser);
router.post("/login", getUser);

export default router;
