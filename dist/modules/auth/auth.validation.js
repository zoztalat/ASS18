"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signup = exports.login = exports.confirmEmail = exports.resendConfirmEmail = void 0;
const zod_1 = require("zod");
const validation_1 = require("../../common/validation");
exports.resendConfirmEmail = {
    body: zod_1.z.strictObject({
        email: validation_1.generalValidation.email,
    }),
};
exports.confirmEmail = {
    body: exports.resendConfirmEmail.body.safeExtend({
        otp: validation_1.generalValidation.otp,
    }),
};
exports.login = {
    body: zod_1.z.strictObject({
        email: validation_1.generalValidation.email,
        password: validation_1.generalValidation.password,
    }),
};
exports.signup = {
    body: exports.login.body
        .safeExtend({
        username: validation_1.generalValidation.username,
        confirmPassword: validation_1.generalValidation.confirmPassword,
        phone: validation_1.generalValidation.phone,
    })
        .refine((data) => {
        return data.password === data.confirmPassword;
    }, {
        message: "Passwords do not match",
    }),
};
