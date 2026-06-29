"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthenticationService = void 0;
const exceptions_1 = require("../../common/exceptions");
const repository_1 = require("../../DB/repository");
const security_1 = require("../../common/utils/security");
const email_1 = require("../../common/utils/email");
const services_1 = require("../../common/services");
const email_enums_1 = require("../../common/enums/email.enums");
const otp_1 = require("../../common/utils/otp");
const enums_1 = require("../../common/enums");
const google_auth_library_1 = require("google-auth-library");
const config_1 = require("../../config/config");
class AuthenticationService {
    userRepository;
    redis = services_1.redisService;
    tokenService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.redis = services_1.redisService;
        this.tokenService = new services_1.TokenService();
    }
    async login(inputs, issuer) {
        const { email, password } = inputs;
        const user = await this.userRepository.findOne({
            filter: {
                email,
                provider: enums_1.Provider.SYSTEM,
                confirmEmail: { $exists: true },
            },
        });
        if (!user) {
            throw new exceptions_1.NotFoundRequestException("Invalid login credentials");
        }
        if (!(await (0, security_1.compareHash)({ plainText: password, cipherText: user.password }))) {
            throw new exceptions_1.NotFoundRequestException("Invalid login credentials");
        }
        return await this.tokenService.createLoginCredentials(user, issuer);
    }
    async sendEmailOtp({ email, subject, title, }) {
        const isBlockedTTL = await this.redis.ttl(this.redis.blockOtpKey({ email, subject }));
        if (isBlockedTTL > 0) {
            throw new exceptions_1.BadRequestException(`Sorry we cannot request new otp while are blocked please try again after ${isBlockedTTL}`);
        }
        const remainingOtpTTL = await this.redis.ttl(this.redis.otpKey({ email, subject }));
        if (remainingOtpTTL > 0) {
            throw new exceptions_1.BadRequestException(`Sorry we cannot request new otp while current otp still active please try again after ${remainingOtpTTL}`);
        }
        const maxTrial = await this.redis.get(this.redis.maxAttemptOtpKey({ email, subject }));
        if (maxTrial >= 3) {
            await this.redis.set({
                key: this.redis.blockOtpKey({ email, subject }),
                value: "1",
                ttl: 7 * 60,
            });
            throw new exceptions_1.BadRequestException(`you have reached the max trial`);
        }
        const code = (0, otp_1.createRandomOtp)();
        await this.redis.set({
            key: this.redis.otpKey({ email, subject }),
            value: await (0, security_1.generateHash)({ plainText: `${code}` }),
            ttl: 120,
        });
        email_1.emailEvent.emit("sendEmail", async () => {
            await (0, email_1.sendEmail)({
                to: email,
                subject,
                html: (0, email_1.emailTemplate)({ code, title }),
            });
            await this.redis.incr(this.redis.maxAttemptOtpKey({ email, subject }));
        });
    }
    async confirmEmail({ email, otp }) {
        const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: email_enums_1.EmailEnum.CONFIRM_EMAIL }));
        if (!hashOtp) {
            throw new exceptions_1.NotFoundRequestException("Expired otp");
        }
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: false },
                provider: enums_1.Provider.SYSTEM,
            },
        });
        if (!account) {
            throw new exceptions_1.NotFoundRequestException("Fail to find matching account");
        }
        if (!(await (0, security_1.compareHash)({ plainText: otp, cipherText: hashOtp }))) {
            throw new exceptions_1.ConflictRequestException("Invalid otp");
        }
        account.confirmEmail = new Date().toISOString();
        await account.save();
        await this.redis.deleteKey(await this.redis.keys(this.redis.otpKey({ email })));
        return;
    }
    async resendConfirmEmail({ email }) {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: false },
                provider: enums_1.Provider.SYSTEM,
            },
        });
        if (!account) {
            throw new exceptions_1.NotFoundRequestException("Fail to find matching account");
        }
        await this.sendEmailOtp({
            email,
            subject: email_enums_1.EmailEnum.CONFIRM_EMAIL,
            title: "Verify Email",
        });
        console.log(account);
        return;
    }
    async signup({ email, username, password, phone, }) {
        const checkUserExist = await this.userRepository.findOne({
            filter: { email },
            projection: "email",
            options: { lean: false },
        });
        console.log({ checkUserExist });
        if (checkUserExist) {
            await checkUserExist.save();
            throw new exceptions_1.ConflictRequestException("Email exist");
        }
        const user = await this.userRepository.createOne({
            data: {
                email,
                username,
                password: await (0, security_1.generateHash)({ plainText: password }),
                phone: phone ? await (0, security_1.generateEncryption)(phone) : undefined,
            },
        });
        if (!user) {
            throw new exceptions_1.BadRequestException("Fail");
        }
        await this.sendEmailOtp({
            email: user.email,
            subject: email_enums_1.EmailEnum.CONFIRM_EMAIL,
            title: "Confirm your email - SochialMediaApp",
        });
        return user.toJSON();
    }
    async verifyGoogleAccount(idToken) {
        const client = new google_auth_library_1.OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken,
            audience: config_1.CLIENT_IDS,
        });
        const payload = ticket.getPayload();
        if (!payload?.email_verified) {
            throw new exceptions_1.BadRequestException("Invalid token payload");
        }
        return payload;
    }
    async loginWithGmail(idToken, issuer) {
        const payload = await this.verifyGoogleAccount(idToken);
        const user = await this.userRepository.findOne({
            filter: {
                email: payload.email,
                provider: enums_1.Provider.GOOGLE,
            },
        });
        if (!user) {
            throw new exceptions_1.NotFoundRequestException("Invalid account provider or not register account");
        }
        return await this.tokenService.createLoginCredentials(user, issuer);
    }
    async signupWithGmail(idToken, issuer) {
        const payload = await this.verifyGoogleAccount(idToken);
        const checkExist = await this.userRepository.findOne({
            filter: { email: payload.email },
        });
        console.log({ checkExist });
        if (checkExist) {
            if (checkExist.provider !== enums_1.Provider.GOOGLE) {
                throw new exceptions_1.ConflictRequestException("Invalid account provider");
            }
            return {
                status: 200,
                credentials: await this.loginWithGmail(idToken, issuer),
            };
        }
        const account = await this.userRepository.createOne({
            data: {
                firstName: payload.given_name,
                lastName: payload.family_name,
                email: payload.email,
                profilePicture: payload.picture,
                confirmEmail: new Date(),
                provider: enums_1.Provider.GOOGLE,
            },
        });
        return {
            status: 201,
            credentials: await this.tokenService.createLoginCredentials(account, issuer),
        };
    }
}
exports.AuthenticationService = AuthenticationService;
exports.default = new AuthenticationService();
