const mongoose = require("mongoose");

async function reserveGeminiRequest(
    collection = mongoose.connection.db.collection("gemini_quota"),
    now = Date.now()
) {
    const minuteBucket = Math.floor(now / 60000);
    const dayBucket = Math.floor(now / 86400000);

    const filter = {
        _id: "cloud-global",

        $and: [
            {
                $or: [
                    { minuteBucket: { $lt: minuteBucket } },
                    {
                        minuteBucket,
                        minuteCount: { $lt: 2 }
                    }
                ]
            },
            {
                $or: [
                    { dayBucket: { $lt: dayBucket } },
                    {
                        dayBucket,
                        dayCount: { $lt: 10 }
                    }
                ]
            }
        ]
    };

    const update = [
        {
            $set: {
                minuteCount: {
                    $cond: [
                        { $eq: ["$minuteBucket", minuteBucket] },
                        {
                            $add: [
                                { $ifNull: ["$minuteCount", 0] },
                                1
                            ]
                        },
                        1
                    ]
                },

                dayCount: {
                    $cond: [
                        { $eq: ["$dayBucket", dayBucket] },
                        {
                            $add: [
                                { $ifNull: ["$dayCount", 0] },
                                1
                            ]
                        },
                        1
                    ]
                },

                minuteBucket,
                dayBucket,
                updatedAt: new Date(now)
            }
        }
    ];

    try {
        const result = await collection.updateOne(
            filter,
            update,
            { upsert: true }
        );

        return result.acknowledged &&
            (result.matchedCount === 1 || result.upsertedCount === 1);

    } catch (error) {
        if (error.code === 11000) {
            return false;
        }

        throw error;
    }
}

module.exports = {
    reserveGeminiRequest
};