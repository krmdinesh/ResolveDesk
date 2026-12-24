const express = require("express");

const {
    suggestSolution
} = require("../controllers/assistantController");

const {
    protect
} = require("../middleware/authMiddleware");

const router = express.Router();

router.post(
    "/suggest",
    protect,
    suggestSolution
);

module.exports = router;