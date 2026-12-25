@'
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

(async () => {
    try {
        const uri = process.env.CLOUD_MONGO_URI;

        if (!uri || new URL(uri).username !== "resolvedesk_cloud") {
            throw new Error("Invalid cloud database configuration");
        }

        await mongoose.connect(uri, {
            dbName: "resolvedesk_demo"
        });

        const password = process.env.ADMIN_RESET_PASSWORD;
        const hash = await bcrypt.hash(password, 12);

        const result = await User.updateOne(
            {
                email: "admin-cloud@example.com",
                role: "admin"
            },
            {
                $set: { password: hash }
            }
        );

        console.log(result.modifiedCount === 1
            ? "ADMIN PASSWORD RESET SUCCESS"
            : "ADMIN PASSWORD RESET FAILED");

    } catch (e) {
        console.log("FAILED:", e.name, e.code);
    } finally {
        await mongoose.disconnect();
    }
})();
'@ | node