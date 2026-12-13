const jwt = require('jsonwebtoken');
const config = require('../config/config');

// ValidateRegister
const validateRegister = (req, res, next) => {

    const { name, email, phone, password, role } = req.body;
    const allowedRoles = ["customer", "owner"];

    if (!name || !email || !password || !phone) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    if (!role || !allowedRoles.includes(role)) {
        return res.status(400).json({
            message: "Role must be either guest or host"
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: 'Password must be at least 8 characters'
        });
    }

    next();
}

// ValidateLogin
const validateLogin = async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and Password are required"
        });
    }
    next();
}

// validate verify Email
const validateVerifyEmail = async (req, res, next) => {
    const {email, otp} = req.body;

    if (!email || !otp) {
        return res.status(400).json({
            message: "Invalid Credentials"
        })
    }

    next();
}

// logout user
const authenticateUser = (req, res, next) => {
    const token = req.cookies && req.cookies.token;
    if (!token) {
        return res.status(401).json({
            message: "Unauthorized"
        });
    }

    try {
        jwt.verify(token, config.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({
            message: "Unauthorized"
        });
    }

    next();
}

// forget password
const checkEmail = async (req, res, next) => {
    const {email} = req.body;

    if (!email) {
        return res.status(400).json({
            message: 'Email is required'
        });
    }
    next();
}

// verifyOTP
const verifyOtp = async (req, res, next) => {
    const { email, otp } = req.body;
    if(!email || !otp || !/^\d{6}$/.test(String(otp))) {
        return res.status(400).json({
            message: "Email and valid 6-digit OTP are required"
        });
    }

    next();
}

// validateResetPassword
const validateResetPassword = (req, res, next) => {
    const { email, resetToken, newPassword } = req.body || {};
    if (
        typeof email !== "string" || !email.trim() ||
        typeof resetToken !== "string" || !resetToken.trim() ||
        typeof newPassword !== "string"
    ) {
        return res.status(400).json({
            message: "Email, resetToken, and new password are required"
        });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters"
        });
    }
    next();
}

module.exports = { validateRegister, validateLogin, validateVerifyEmail, authenticateUser, checkEmail, verifyOtp, validateResetPassword};