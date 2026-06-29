import { type NextFunction, type Request, type Response, Router } from "express";
import userService from "./user.service";
import { authentication, authorization } from "../../middleware";
import { TokenTypeEnum } from "../../common/enums";
import { endpoint } from "./user.autherization";
import { successResponse } from "../../common/recponse";

const router = Router()

router.get("/",
    authentication(),
    authorization(endpoint.profile),
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.profile(req.user)
        return successResponse({ res, data })
    })

router.post("/logout", authentication(), async (req, res, next) => {

    const status = await userService.logout(req.body, req.user, req.decoded as { jti: string, iat: number, sub: string })
    return successResponse({ res, status })
})

router.post("/rotate-token", authentication(TokenTypeEnum.REFRESH),
    async (req: Request, res: Response, next: NextFunction) => {
        const credentials = await userService.rotateToken(req.user, req.decoded as { jti: string, iat: number, sub: string }, `${req.protocol}://${req.headers.host}`)
        return successResponse({ res, status: 201, data: { ...credentials } })
    })

export default router