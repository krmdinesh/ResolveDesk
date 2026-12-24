const Ticket = require("../models/Ticket");
const TicketComment = require("../models/TicketComment");

async function getAccessibleTicket(ticketId, user) {
    const filter = {
        _id: ticketId
    };

    if (user.role === "employee") {
        filter.createdBy = user._id;
    } else if (user.role === "engineer") {
        filter.assignedTo = user._id;
    } else if (user.role !== "admin") {
        return null;
    }

    return Ticket.findOne(filter);
}

function notifyComment(req, ticket) {
    try {
        const io = req.app.get("io");

        if (!io) return;

        let channel = io.to("role:admin")
            .to(`user:${ticket.createdBy}`);

        if (ticket.assignedTo) {
            channel = channel.to(
                `user:${ticket.assignedTo}`
            );
        }

        channel.emit("ticket:comment");

    } catch (error) {
        console.error("Notification error:", error.message);
    }
}

const addComment = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const message = req.body?.message;

        if (!/^[a-f0-9]{24}$/i.test(ticketId)) {
            return res.status(400).json({
                message: "Invalid ticket ID"
            });
        }

        if (
            typeof message !== "string" ||
            !message.trim() ||
            message.trim().length > 2000
        ) {
            return res.status(400).json({
                message: "Enter a valid comment up to 2000 characters"
            });
        }

        const ticket = await getAccessibleTicket(
            ticketId,
            req.user
        );

        if (!ticket) {
            return res.status(404).json({
                message: "Ticket not found"
            });
        }

        const comment = await TicketComment.create({
            ticket: ticketId,
            author: req.user._id,
            message: message.trim()
        });

        notifyComment(req, ticket);

        res.status(201).json({
            message: "Comment added successfully",
            commentId: comment._id
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to add comment"
        });
    }
};

const getComments = async (req, res) => {
    try {
        const { ticketId } = req.params;

        if (!/^[a-f0-9]{24}$/i.test(ticketId)) {
            return res.status(400).json({
                message: "Invalid ticket ID"
            });
        }

        const ticket = await getAccessibleTicket(
            ticketId,
            req.user
        );

        if (!ticket) {
            return res.status(404).json({
                message: "Ticket not found"
            });
        }

        const comments = await TicketComment.find({
            ticket: ticketId
        })
        .populate("author", "name role")
        .sort({ createdAt: -1, _id: -1 })
        .limit(100);

        res.json({
            comments: comments.reverse()
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch comments"
        });
    }
};

module.exports = {
    addComment,
    getComments
};