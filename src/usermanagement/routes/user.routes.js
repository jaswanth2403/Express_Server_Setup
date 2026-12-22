import { Router } from "express";
import { checkUser } from "../middleware/checkUser.js";
import { getUsers ,postUser,getUser,postAddress} from "../controllers/user.controller.js";
import { upload, handleUploadError } from "../middleware/multer.middlewear.js";

const router = Router();

router.get("/users", checkUser, getUsers);
router.post("/signup", upload.single("profilePic"), handleUploadError, postUser);
router.post("/login", getUser);
router.post("/users/:userId/addresses", postAddress);

export default router;
