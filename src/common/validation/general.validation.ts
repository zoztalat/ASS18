import { z } from "zod";

export const generalValidation = {
  email: z.email(),
  password: z
    .string()
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
      error:
        "Password must contain at least one uppercase letter, one lowercase letter, and one number",
    })
    .min(6),
  otp: z.string({ error: "otp is required" }).regex(/^\d{6}$/),
  username: z.string().min(1, "UserName is Mandatory"),
  confirmPassword: z.string(),
  phone: z
    .string({ error: "Phone is required" })
    .regex(/^(00201|\+201|01)(0|1|2|5)\d{8}$/)
    .optional(),
};
