const express = require("express");

const {
    addComment,
    getComments
} = require("../controllers/commentController");

const {
    protect
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/:ticketId", protect, getComments);

router.post("/:ticketId", protect, addComment);

module.exports = router;