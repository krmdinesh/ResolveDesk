const Ticket = require("../models/Ticket");

const getAnalytics = async (req, res) => {

    try {

        let filter;

        if (req.user.role === "employee") {

            filter = { createdBy: req.user._id };

        } else if (req.user.role === "engineer") {

            filter = { assignedTo: req.user._id };

        } else if (req.user.role === "admin") {

            filter = {};

        } else {

            return res.status(403).json({
                message: "Permission denied"
            });

        }

        const result = await Ticket.aggregate([

            {
                $match: filter
            },

            {
                $facet: {

                    total: [
                        {
                            $count: "count"
                        }
                    ],

                    status: [
                        {
                            $group: {
                                _id: "$status",
                                count: { $sum: 1 }
                            }
                        }
                    ],

                    category: [
                        {
                            $group: {
                                _id: "$category",
                                count: { $sum: 1 }
                            }
                        }
                    ],

                    priority: [
                        {
                            $group: {
                                _id: "$priority",
                                count: { $sum: 1 }
                            }
                        }
                    ]

                }
            }
        ]);

        const data = result[0];

        res.json({

            total: data.total[0]?.count || 0,
            status: data.status,
            category: data.category,
            priority: data.priority

        });

    } catch (error) {

        res.status(500).json({
            message: "Unable to load analytics"
        });

    }

};

module.exports = { getAnalytics };