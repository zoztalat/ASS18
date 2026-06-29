import { z } from "zod";
import { generalValidation } from "../../common/validation";

export const resendConfirmEmail = {
  body: z.strictObject({
    email: generalValidation.email,
  }),
};

export const confirmEmail = {
  body: resendConfirmEmail.body.safeExtend({
    otp: generalValidation.otp,
  }),
};
export const login = {
  body: z.strictObject({
    email: generalValidation.email,
    password: generalValidation.password,
  }),
};

export const signup = {
  body: login.body
    .safeExtend({
      username: generalValidation.username,
      confirmPassword: generalValidation.confirmPassword,
      phone: generalValidation.phone,
    })
    .refine(
      (data) => {
        return data.password === data.confirmPassword;
      },
      {
        message: "Passwords do not match",
      },
    ),
};
