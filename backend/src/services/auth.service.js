const userModel = require("../models/user.model");
const { generateOtp, generateOtpHtml } = require("../utils/generateToken");
const otpModel = require('../models/otp.model')
const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const jwt = require('jsonwebtoken');
const { sendEmail } = require("./email.service");
const config = require('../config/config')


// register services
const registerUser = async (data) => {

    const { name, email, phone, password, role } = data;

    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    const existingUser = await userModel.findOne({ email: normalizedEmail });

    if (existingUser) {
        throw {
            status: 409,
            message: "Account already exists with this email. Please login instead."
        };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await userModel.create({
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role,
        phone
    })

    const otp = generateOtp();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    await otpModel.create({
        email: normalizedEmail,
        user: user._id,
        otpHash,
        purpose: 'email-verification',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000)
    })

    await sendEmail(normalizedEmail, "OTP Verification", `Your OTP is: ${otp}`, generateOtpHtml(otp))

    return {
        message: "User registered successfully",
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            verified: user.verified,
            createdAt: user.createdAt.toLocaleString('en-IN'),
            updatedAt: user.updatedAt.toLocaleString('en-IN'),
        },
    }
}

// login services
const loginUser = async (data) => {
    const { email, password } = data;

    const user = await userModel.findOne({ email })

    if (!user) {
        throw {
            status: 401,
            message: "Invalid credentials"
        }
    }

    if (!user.verified) {
        throw {
            status: 401,
            message: "Please verify your email before logging in."
        }
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
        throw {
            status: 401,
            message: "Invalid Email and Password"
        }
    }

    const token = jwt.sign({
        id: user._id,
        role: user.role,
    }, config.JWT_SECRET, { expiresIn: "7d" })

    return {
        token,
        user
    }
}

// verifyEmail services
const verifyEmail = async (data) => {
    const { email, otp } = data;

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    const otpDoc = await otpModel.findOne({
        email,
        otpHash
    })

    if (!otpDoc) {
        throw {
            status: 400,
            message: "Invalid OTP"
        }
    }

    const user = await userModel.findByIdAndUpdate(otpDoc.user, {
        verified: true
    }, { new: true })
    await otpModel.deleteMany({
        user: otpDoc.user
    })

    return {

        user: {
            id: user._id,
            email: user.email,
            verified: user.verified
        }
    }

}

// logout services

const logoutUser = async () => {
    return {
        message: "Logout successful"
    }
}

// forget password
const forgetPassword = async (data) => {

    const { email } = data;
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    const user = await userModel.findOne({ email: normalizedEmail })
    if (!user || !user.verified) {
        return {
            message: 'If the account exists, an OTP will be sent.'
        }
    }

    const otp = crypto.randomInt(100000, 999999).toString().padStart(6, '0');
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    await otpModel.deleteMany({
        user: user._id,
        purpose: 'password-reset'
    })

    await otpModel.create({
        email: user.email,
        user: user._id,
        otpHash: otpHash,
        purpose: "password-reset",
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        attempts: 0,
        verified: null
    })
    await sendEmail(
        user.email,
        "Password Reset Otp",
        `Your password rest OTP is: ${otp}`,
        generateOtpHtml(otp)
    )

    return {
        message: "If the account exist, an OTP will be sent"
    }
}

// verifyOTP
const verifyResetOtp = async (data) => {
    const { email, otp } = data

    const normalizedEmail = email.trim().toLowerCase();
    const otpDoc = await otpModel.findOne({
        email: normalizedEmail,
        purpose: "password-reset",
        expiresAt: { $gt: new Date() },
        verifiedAt: null
    });

    if (!otpDoc) {
        throw {
            status: 400,
            message: "Invalid or expired OTP"
        }
    }

    if (otpDoc.attempts >= 5) {
        await otpModel.deleteOne({ _id: otpDoc._id });
        throw {
            status: 429,
            message: "Too many incorrect attempts. Request a new OTP"
        }
    }

    const enteredHash = crypto.createHash("sha256").update(String(otp)).digest();
    const storedHash = Buffer.from(otpDoc.otpHash, "hex");
    const isValidOtp = storedHash.length === enteredHash.length && crypto.timingSafeEqual(enteredHash, storedHash);

    if (!isValidOtp) {
        otpDoc.attempts += 1;
        await otpDoc.save();
        return {
            remainingAttempts: 5 - otpDoc.attempts
        }
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    otpDoc.verifiedAt = new Date();

    otpDoc.resetTokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    await otpDoc.save();

    return {
        resetToken
    }
}

// reset password
const resetpassword = async (data) => {
    const { email, resetToken, newPassword } = data

    const normalizedEmail = email.trim().toLowerCase();

    const otpDoc = await otpModel.findOne({
        email: normalizedEmail,
        purpose: "password-reset",
        verifiedAt: { $ne: null },
        expiresAt: { $gt: new Date() }
    })

    if (!otpDoc || !otpDoc.resetTokenHash) {
        throw {
            status: 400,
            message: "Invalid or expired password reset request"
        }
    }
    const enteredTokenHash = crypto.createHash("sha256").update(resetToken).digest();

    const storedTokenHash = Buffer.from(otpDoc.resetTokenHash, "hex");

    const isValidToken = storedTokenHash.length === enteredTokenHash.length && crypto.timingSafeEqual(enteredTokenHash, storedTokenHash);
    if (!isValidToken) {
        throw {
            status: 401,
            message: "Invalid reset token"
        };
    }
    const user = await userModel.findById(otpDoc.user)

    if (!user) {
        throw {
            status: 400,
            message: "Unable to reset password"
        };
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    user.password = hashedPassword
    await user.save();
    await otpModel.deleteOne({
        _id: otpDoc._id
    })

    return {
        message: "Password reset successfully, Please login again."
    }
}

module.exports = { registerUser, loginUser, verifyEmail, logoutUser, forgetPassword, verifyResetOtp, resetpassword };