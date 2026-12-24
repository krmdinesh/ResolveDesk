const express = require("express");

const {
    createTicket,
    getTickets,
    getEngineers,
    assignTicket,
    updateTicketStatus
} = require("../controllers/ticketController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

router.post(
    "/",
    protect,
    authorize("employee"),
    createTicket
);

router.get("/", protect, getTickets);

router.get(
    "/engineers",
    protect,
    authorize("admin"),
    getEngineers
);

router.patch(
    "/:id/assign",
    protect,
    authorize("admin"),
    assignTicket
);

router.patch(
    "/:id/status",
    protect,
    authorize("engineer", "employee"),
    updateTicketStatus
);

module.exports = router;