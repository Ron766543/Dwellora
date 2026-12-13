const express = require('express')
const authController = require('../controllers/auth.controller');
const { validateRegister, validateLogin, validateVerifyEmail, authenticateUser, checkEmail, verifyOtp, validateResetPassword } = require('../middleware/auth.middleware');



const router = express.Router();


router.post('/register', validateRegister, authController.registerUser)            //1
router.post('/verifyEmail', validateVerifyEmail, authController.verifyEmail)       //2
router.post('/login', validateLogin, authController.loginUser)                     //3
router.post('/logout', authenticateUser, authController.logoutUser)                //4
router.post('/forgetPassword', checkEmail, authController.forgetPassword)          //5
router.post('/verifyOTP', verifyOtp, authController.verifyResetOtp)                //6
router.post('/resetpassword', validateResetPassword, authController.resetpassword) //7


module.exports = router;