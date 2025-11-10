import express from "express";
import { getAllUsers, getUserById, updateUserById } from "../controller/user.js";
import { protect } from "../middleware/middleware.js";

const router = express.Router();

router.get("/", protect, getAllUsers);
router.get("/me", protect, (req, res) => {
  res.json(req.user);
});
router.get("/:id", protect, getUserById);
router.put("/:id", protect, updateUserById);

export default router;
