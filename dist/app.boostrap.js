"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.bootstrap = void 0;
const express_1 = __importDefault(require("express"));
const config_1 = require("./config");
const auth_1 = require("./modules/auth");
const middleware_1 = require("./middleware");
const db_connection_1 = __importDefault(require("./DB/db.connection"));
const services_1 = require("./common/services");
const user_1 = require("./modules/user");
const cors_1 = __importDefault(require("cors"));
const bootstrap = async () => {
    const app = (0, express_1.default)();
    app.use(express_1.default.json(), (0, cors_1.default)());
    app.get("/", (req, res) => {
        res.status(200).json({
            message: "Main Page",
        });
    });
    app.get("/*dummy", (req, res) => {
        res.status(404).json({
            message: "Invalid Routing",
        });
    });
    app.use("/auth", auth_1.authRouter);
    app.use("/user", user_1.userRouter);
    app.use(middleware_1.errorHandler);
    await (0, db_connection_1.default)();
    await services_1.redisService.connect();
    app.listen(config_1.PORT, () => {
        console.log(`Server is running on port ${config_1.PORT}🚀`);
    });
    console.log("App bootstraped Successfully💮");
};
exports.bootstrap = bootstrap;
