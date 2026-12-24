const Ticket = require("../models/Ticket");
const User = require("../models/User");

function notifyTicketUpdate(req, ticket) {
    try {
        const io = req.app.get("io");

        if (!io) return;

        let channel = io.to("role:admin");

        if (ticket.createdBy) {
            channel = channel.to(
                `user:${ticket.createdBy.toString()}`
            );
        }

        if (ticket.assignedTo) {
            channel = channel.to(
                `user:${ticket.assignedTo.toString()}`
            );
        }

        channel.emit("ticket:updated");

    } catch (error) {
        console.error("Notification error:", error.message);
    }
}

function validId(id) {
    return typeof id === "string" &&
        /^[a-f0-9]{24}$/i.test(id);
}

const createTicket = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            priority
        } = req.body;

        if (
            typeof title !== "string" ||
            typeof description !== "string" ||
            !title.trim() ||
            !description.trim()
        ) {
            return res.status(400).json({
                message: "Title and description are required"
            });
        }

        const ticket = await Ticket.create({
            title: title.trim(),
            description: description.trim(),
            category,
            priority,
            createdBy: req.user._id
        });

        notifyTicketUpdate(req, ticket);

        res.status(201).json({
            message: "Ticket created successfully",
            ticket
        });

    } catch (error) {
        res.status(
            error.name === "ValidationError" ? 400 : 500
        ).json({
            message: "Unable to create ticket"
        });
    }
};

const getTickets = async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === "employee") {
            filter.createdBy = req.user._id;
        } else if (req.user.role === "engineer") {
            filter.assignedTo = req.user._id;
        } else if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const tickets = await Ticket.find(filter)
            .populate("createdBy", "name email")
            .populate("assignedTo", "name email")
            .sort({ createdAt: -1 })
            .limit(50);

        res.json({ tickets });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch tickets"
        });
    }
};

const getEngineers = async (req, res) => {
    try {
        const engineers = await User.find({
            role: "engineer",
            isActive: true
        }).select("name email");

        res.json({ engineers });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch engineers"
        });
    }
};

const assignTicket = async (req, res) => {
    try {
        const { id } = req.params;

        const engineerId =
            req.body.engineerId || req.body.assignedTo;

        if (!validId(id) || !validId(engineerId)) {
            return res.status(400).json({
                message: "Invalid ticket or engineer ID"
            });
        }

        const engineer = await User.findOne({
            _id: engineerId,
            role: "engineer",
            isActive: true
        });

        if (!engineer) {
            return res.status(404).json({
                message: "Engineer not found"
            });
        }

        const ticket = await Ticket.findOneAndUpdate(
            {
                _id: id,
                status: "open"
            },
            {
                assignedTo: engineerId,
                status: "assigned"
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!ticket) {
            return res.status(409).json({
                message: "Ticket not available for assignment"
            });
        }

        notifyTicketUpdate(req, ticket);

        res.json({
            message: "Ticket assigned successfully",
            ticket
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to assign ticket"
        });
    }
};

const updateTicketStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!validId(id)) {
            return res.status(400).json({
                message: "Invalid ticket ID"
            });
        }

        let filter = { _id: id };

        if (req.user.role === "engineer") {
            filter.assignedTo = req.user._id;

            if (status === "in_progress") {
                filter.status = "assigned";
            } else if (status === "resolved") {
                filter.status = "in_progress";
            } else {
                return res.status(400).json({
                    message: "Invalid status transition"
                });
            }

        } else if (req.user.role === "employee") {

            if (status !== "closed") {
                return res.status(400).json({
                    message: "Invalid status transition"
                });
            }

            filter.createdBy = req.user._id;
            filter.status = "resolved";

        } else {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const ticket = await Ticket.findOneAndUpdate(
            filter,
            { status },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!ticket) {
            return res.status(409).json({
                message: "Status update not allowed"
            });
        }

        notifyTicketUpdate(req, ticket);

        res.json({
            message: "Ticket status updated successfully",
            ticket
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update ticket status"
        });
    }
};

module.exports = {
    createTicket,
    getTickets,
    getEngineers,
    assignTicket,
    updateTicketStatus
};