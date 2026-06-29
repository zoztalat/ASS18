"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Provider = exports.Gender = exports.UserRole = void 0;
var UserRole;
(function (UserRole) {
    UserRole[UserRole["USER"] = 0] = "USER";
    UserRole[UserRole["ADMIN"] = 1] = "ADMIN";
})(UserRole || (exports.UserRole = UserRole = {}));
var Gender;
(function (Gender) {
    Gender[Gender["MALE"] = 0] = "MALE";
    Gender[Gender["FEMALE"] = 1] = "FEMALE";
})(Gender || (exports.Gender = Gender = {}));
var Provider;
(function (Provider) {
    Provider[Provider["SYSTEM"] = 0] = "SYSTEM";
    Provider[Provider["GOOGLE"] = 1] = "GOOGLE";
})(Provider || (exports.Provider = Provider = {}));
