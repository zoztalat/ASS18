"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generalValidation = void 0;
const zod_1 = require("zod");
exports.generalValidation = {
    email: zod_1.z.email(),
    password: zod_1.z
        .string()
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        error: "Password must contain at least one uppercase letter, one lowercase letter, and one number",
    })
        .min(6),
    otp: zod_1.z.string({ error: "otp is required" }).regex(/^\d{6}$/),
    username: zod_1.z.string().min(1, "UserName is Mandatory"),
    confirmPassword: zod_1.z.string(),
    phone: zod_1.z
        .string({ error: "Phone is required" })
        .regex(/^(00201|\+201|01)(0|1|2|5)\d{8}$/)
        .optional(),
};
