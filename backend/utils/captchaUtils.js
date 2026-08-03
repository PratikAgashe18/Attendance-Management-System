const svgCaptcha = require('svg-captcha');
const jwt = require('jsonwebtoken');

/**
 * Generate a new captcha SVG and a signed token containing the text.
 * @returns {Object} { svg, token }
 */
const generateCaptcha = () => {
    const secret = process.env.JWT_SECRET || 'fallback_secret_for_dev_only';
    if (!process.env.JWT_SECRET) {
        console.warn('JWT_SECRET is not defined in environment variables! Using fallback secret.');
    }

    try {
        const captcha = svgCaptcha.create({
            size: 6,
            noise: 2,
            color: true,
            background: '#f8f9fa'
        });

        const token = jwt.sign(
            { captchaText: captcha.text.toLowerCase() },
            secret,
            { expiresIn: '5m' }
        );

        return {
            svg: captcha.data,
            token
        };
    } catch (error) {
        console.error('Error generating captcha SVG or Token:', error);
        throw error;
    }
};

/**
 * Verify if the provided text matches the text in the token.
 * @param {string} token - The signed captcha token
 * @param {string} text - The user's guess
 * @returns {boolean}
 */
const verifyCaptchaToken = (token, text) => {
    if (!token || !text) return false;

    // Handle client-side generated fallback tokens
    if (typeof token === 'string' && token.startsWith('fallback:')) {
        try {
            const raw = Buffer.from(token.replace('fallback:', ''), 'base64').toString('ascii');
            return raw === text.trim().toLowerCase();
        } catch (e) {
            return false;
        }
    }

    try {
        const secret = process.env.JWT_SECRET || 'fallback_secret_for_dev_only';
        const decoded = jwt.verify(token, secret);
        return decoded.captchaText === text.trim().toLowerCase();
    } catch (error) {
        return false;
    }
};

module.exports = {
    generateCaptcha,
    verifyCaptchaToken
};
