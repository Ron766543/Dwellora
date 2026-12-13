const config = require('../config/config')
const nodemailer = require('nodemailer');
const { google } = require('googleapis')

const OAuth2 = google.auth.OAuth2;

const oauth2Client = new OAuth2(
    config.CLIENT_ID,
    config.CLIENT_SECRET,
    "https://developers.google.com/oauthplayground"
)


oauth2Client.setCredentials({
    refresh_token: config.REFRESH_TOKEN,
});

const createTransporter = async () => {
    const accessToken = await oauth2Client.getAccessToken();


    return nodemailer.createTransport({
        service: 'gmail',
        auth: {
            type: 'OAuth2',
            user: config.EMAIL_USER,
            clientId: config.CLIENT_ID,
            clientSecret: config.CLIENT_SECRET,
            refreshToken: config.REFRESH_TOKEN,
            accessToken: accessToken.token,
        },

    });
}


const sendEmail = async (to, subject, text, html) => {
    const mailTransporter = await createTransporter();

    const info = await mailTransporter.sendMail({
        from: `"Dwellora" <${config.EMAIL_USER}>`,
        to,
        subject,
        text,
        html,
    })

    const recipientRejected = Array.isArray(info.rejected) && info.rejected.includes(to);
    if (!Array.isArray(info.accepted) || !info.accepted.includes(to) || recipientRejected) {
        const error = new Error("Mail provider did not accept the recipient");
        error.status = 502;
        throw error;
    }

    return info;
}

module.exports = { sendEmail };