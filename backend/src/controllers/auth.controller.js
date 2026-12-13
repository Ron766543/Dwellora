const authService = require('../services/auth.service')

// register user 
const registerUser = async (req, res) => {
    try {
        const result = await authService.registerUser(req.body);

        return res.status(201).json(result);
    }
    catch (error) {
        return res.status(error.status || 500).json({
            message: error.message
        });

    }
};

//  login user
const loginUser = async (req, res) => {
    try {
        const result = await authService.loginUser(req.body)
        res.cookie("token", result.token, {
            httpOnly: true,
            sameSite: "strict",
            secure: process.env.NODE_ENV === "production"
        })
        res.status(200).json({
            message: "Login successful",
            user: result.user
        });
    }
    catch (error) {
        return res.status(error.status || 500).json({
            message: error.message
        });
    }

}

// verify email
const verifyEmail = async (req, res) => {
    try {
        const result = await authService.verifyEmail(req.body)
        res.status(200).json({
            message: "Email verified successfully",
            user: result.user
        })
    }
    catch (error) {
        return res.status(error.status || 500).json({
            message: error.message
        })
    }
}

// logout user 
const logoutUser = async (req, res) => {
    try {
        const result = await authService.logoutUser();

        res.clearCookie("token", {
            httpOnly: true,
            sameSite: "strict",
            secure: process.env.NODE_ENV === "production"
        });

        return res.status(200).json(result);
    }
    catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
}

// foeget password
const forgetPassword = async (req, res) => {
    try {
        const result = await authService.forgetPassword(req.body);
        return res.status(200).json(result);

    }
    catch (error) {
        return res.status(error.status || 500).json({
            message: error.message
        })
    }

}

// verifyResetOtp
const verifyResetOtp = async (req, res) => {
    try {
        const result = await authService.verifyResetOtp(req.body)

        if (!result.resetToken) {
            return res.status(400).json({
                message: "Invalid OTP",
                remainingAttempts: result.remainingAttempts
            });
        }

        return res.status(200).json({
            message: "OTP verified successfully",
            resetToken: result.resetToken
        })
    }
    catch (error) {
        return res.status(error.status || 500).json({
            message: error.message
        })
    }
}

// reset password 
const resetpassword = async (req, res) =>{
    try {
        const result = await authService.resetpassword(req.body);
        return res.status(200).json(result);
    }
    catch (error) {
        return res.status(error.status || 500).json({
            message: error.message
        })
    }
}

module.exports = { registerUser, loginUser, verifyEmail, logoutUser, forgetPassword, verifyResetOtp, resetpassword };