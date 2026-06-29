"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserModel = void 0;
const enums_1 = require("../../common/enums");
const mongoose_1 = require("mongoose");
const userSchema = new mongoose_1.Schema({
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: {
        type: String,
        required: function () {
            return this.provider === enums_1.Provider.SYSTEM;
        },
    },
    createdAt: { type: Date },
    updatedAt: { type: Date },
    phone: { type: String },
    profilePicture: { type: String },
    profileCoverPicture: { type: String },
    gender: { type: Number, enum: enums_1.Gender, default: enums_1.Gender.MALE },
    provider: { type: Number, enum: enums_1.Provider, default: enums_1.Provider.SYSTEM },
    role: { type: Number, enum: enums_1.UserRole, default: enums_1.UserRole.USER },
    changeCredentialsTime: { type: Date },
    DOB: { type: Date },
    confirmEmail: { type: String },
}, {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    optimisticConcurrency: true,
    autoIndex: true,
    strict: true,
    timestamps: true,
    collection: "users",
    strictQuery: true,
});
userSchema
    .virtual("username")
    .set(function (value) {
    const [firstName, lastName] = value.split(" ");
    this.firstName = firstName || "";
    this.lastName = lastName || "";
})
    .get(function () {
    return `${this.firstName} ${this.lastName}`;
});
exports.UserModel = mongoose_1.models.user || (0, mongoose_1.model)("user", userSchema);
