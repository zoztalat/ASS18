"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_service_1 = __importDefault(require("./user.service"));
const middleware_1 = require("../../middleware");
const enums_1 = require("../../common/enums");
const user_autherization_1 = require("./user.autherization");
const recponse_1 = require("../../common/recponse");
const router = (0, express_1.Router)();
router.get("/", (0, middleware_1.authentication)(), (0, middleware_1.authorization)(user_autherization_1.endpoint.profile), async (req, res, next) => {
    const data = await user_service_1.default.profile(req.user);
    return (0, recponse_1.successResponse)({ res, data });
});
router.post("/logout", (0, middleware_1.authentication)(), async (req, res, next) => {
    const status = await user_service_1.default.logout(req.body, req.user, req.decoded);
    return (0, recponse_1.successResponse)({ res, status });
});
router.post("/rotate-token", (0, middleware_1.authentication)(enums_1.TokenTypeEnum.REFRESH), async (req, res, next) => {
    const credentials = await user_service_1.default.rotateToken(req.user, req.decoded, `${req.protocol}://${req.headers.host}`);
    return (0, recponse_1.successResponse)({ res, status: 201, data: { ...credentials } });
});
exports.default = router;
