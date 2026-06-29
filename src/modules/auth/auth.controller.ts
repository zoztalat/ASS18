import {
  type NextFunction,
  type Request,
  type Response,
  Router,
} from "express";
import authService from "./auth.service";
import { successResponse } from "../../common/recponse";
import { ILoginResponse } from "./auth.entity";
import { validation } from "../../middleware";
import * as authValidation from "./auth.validation";

const router = Router();

router.post(
  "/login",
  validation(authValidation.login),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await authService.login(
      req.body,
      `${req.protocol}://${req.host}`,
    );
    return successResponse<ILoginResponse>({ res, data });
  },
);
router.post("/signup/gmail", async (req, res, next) => {
  console.log(req.body);
  const { status, credentials } = await authService.signupWithGmail(
    req.body.idToken,
    `${req.protocol}://${req.host}`,
  );
  return successResponse({ res, status, data: { credentials } });
});
router.patch(
  "/confirm-email",
  validation(authValidation.confirmEmail),
  async (req, res, next) => {
    await authService.confirmEmail(req.body);
    return successResponse({ res });
  },
);

router.patch(
  "/resend-confirm-email",
  validation(authValidation.resendConfirmEmail),
  async (req, res, next) => {
    await authService.resendConfirmEmail(req.body);
    return successResponse({ res });
  },
);
router.post(
  "/signup",
  validation(authValidation.signup),
  async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    let data = await authService.signup(req.body);
    return successResponse<any>({
      res,
      data,
      message: "Signup-success",
    });
  },
);

export default router;
