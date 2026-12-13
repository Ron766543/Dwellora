const mongoose = require('mongoose')



const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: [true, "Email must be unique"],

    },
    password: {
        type: String,
        required: [true, "Password is required"],

    },
    role: {
        type: String,
        enum: ['customer', 'owner', 'admin'],
        default: 'customer',

    },
    phone: {
        type: String,
        required: [true, "Phone number is required"],
    },
    verified: {
        type: Boolean,
        default: false,
    },
},
    {
        timestamps: true,
    }
);

const userModel = mongoose.model("user", userSchema);

module.exports = userModel;