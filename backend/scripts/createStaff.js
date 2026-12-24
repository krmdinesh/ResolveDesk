require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/User");

const createStaff = async () => {
    try {
        const [role, email, name] = process.argv.slice(2);

        if (
            !["admin", "engineer"].includes(role) ||
            !email ||
            !name
        ) {
            throw new Error("Invalid staff details");
        }

        await mongoose.connect(process.env.MONGO_URI, {
            dbName: "resolvedesk"
        });

        await User.init();

        const existingUser = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingUser) {
            console.log("User already exists");
            return;
        }

        const password = crypto.randomBytes(16).toString("hex");
        const hashedPassword = await bcrypt.hash(password, 12);

        await User.create({
            name,
            email,
            password: hashedPassword,
            role
        });

        console.log("Account created successfully");
        console.log("Role:", role);
        console.log("Email:", email);
        console.log("Password:", password);

    } catch (error) {
        console.log("Failed:", error.message);

    } finally {
        await mongoose.disconnect();
    }
};

createStaff();