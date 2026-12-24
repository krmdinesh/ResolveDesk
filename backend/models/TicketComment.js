const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
    {
        ticket: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Ticket",
            required: true
        },
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000
        }
    },
    {
        timestamps: true
    }
);

commentSchema.index({
    ticket: 1,
    createdAt: -1,
    _id: -1
});

module.exports = mongoose.model(
    "TicketComment",
    commentSchema
);