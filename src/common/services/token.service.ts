import jwt, { JwtPayload } from "jsonwebtoken";
import { randomUUID } from "crypto";
import { HydratedDocument, Types } from "mongoose";
import { UserRepository } from "../../DB/repository";
import { redisService, RedisService } from "../../common/services";
import { IUser } from "../../common/interfaces/user.interface";

import {
  BadRequestException,
  NotFoundRequestException,
  UnAutheraizedException,
} from "../../common/exceptions";

import { TokenTypeEnum, UserRole } from "../enums";
import {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
  SYSTEM_ACCESS_TOKEN_SIGNATURE,
  SYSTEM_REFRESH_TOKEN_SIGNATURE,
  USER_ACCESS_TOKEN_SIGNATURE,
  USER_REFRESH_TOKEN_SIGNATURE,
} from "../../config";

type SignaturesType = { accessSignature: string; refreshSignature: string };

export class TokenService {
  private readonly userRepository: UserRepository;
  private readonly redis: RedisService;

  constructor() {
    this.userRepository = new UserRepository();
    this.redis = redisService;
  }

  // ─── Detect Signature Level ───────────────────────────────────────────────
  detectSignatureLevel = async (role: UserRole): Promise<SignaturesType> => {
    let signatures: SignaturesType;
    switch (role) {
      case UserRole.ADMIN:
        signatures = {
          accessSignature: SYSTEM_ACCESS_TOKEN_SIGNATURE,
          refreshSignature: SYSTEM_REFRESH_TOKEN_SIGNATURE,
        };
        break;
      default:
        signatures = {
          accessSignature: USER_ACCESS_TOKEN_SIGNATURE,
          refreshSignature: USER_REFRESH_TOKEN_SIGNATURE,
        };
        break;
    }
    return signatures;
  };

  // ─── Get Signature ────────────────────────────────────────────────────────
  getSignature = async (
    tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS,
    signatureLevel: UserRole,
  ): Promise<string> => {
    const signatures = await this.detectSignatureLevel(signatureLevel);
    let signature: string;
    switch (tokenType) {
      case TokenTypeEnum.REFRESH:
        signature = signatures.refreshSignature;
        break;
      default:
        signature = signatures.accessSignature;
        break;
    }
    return signature;
  };

  // ─── Sign ─────────────────────────────────────────────────────────────────
  private sign = async ({
    payload,
    secret,
    options,
  }: {
    payload: object;
    secret: string;
    options: jwt.SignOptions;
  }): Promise<string> => {
    return jwt.sign(payload, secret, options);
  };

  // ─── Verify ───────────────────────────────────────────────────────────────
  private verify = async ({
    token,
    secret,
  }: {
    token: string;
    secret: string;
  }): Promise<JwtPayload> => {
    return jwt.verify(token, secret) as JwtPayload;
  };

  // ─── Create Login Credentials ─────────────────────────────────────────────
  createLoginCredentials = async (
    user: HydratedDocument<IUser>,
    issuer: string,
  ): Promise<{ access_token: string; refresh_token: string }> => {
    const { accessSignature, refreshSignature } =
      await this.detectSignatureLevel(user.role!);

    const jwtid = randomUUID();

    const access_token = await this.sign({
      payload: { sub: user._id },
      secret: accessSignature,
      options: {
        issuer,
        audience: [
          TokenTypeEnum.ACCESS as unknown as string,
          user.role as unknown as string,
        ],
        expiresIn: ACCESS_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });

    const refresh_token = await this.sign({
      payload: { sub: user._id },
      secret: refreshSignature,
      options: {
        issuer,
        audience: [
          TokenTypeEnum.REFRESH as unknown as string,
          user.role as unknown as string,
        ],
        expiresIn: REFRESH_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });

    return { access_token, refresh_token };
  };

  // ─── Decode Token ─────────────────────────────────────────────────────────
  decodeToken = async ({
    token,
    tokenType = TokenTypeEnum.ACCESS,
  }: {
    token: string;
    tokenType: TokenTypeEnum;
  }): Promise<{
    user: HydratedDocument<IUser>;
    decoded: JwtPayload;
  }> => {
    const decoded = jwt.decode(token) as JwtPayload;
    console.log({ decoded });

    if (!decoded?.aud?.length) {
      throw new BadRequestException("Missing token audience");
    }

    const [tokenApproach, signatureLevel] = decoded.aud;
    console.log({ tokenApproach, signatureLevel });

    if (tokenApproach === undefined || signatureLevel === undefined) {
      throw new BadRequestException(`Missing token audience`);
    }

    if (tokenType !== (tokenApproach as unknown as TokenTypeEnum)) {
      throw new BadRequestException(
        `Invalid token approach only ${tokenType} allowed for this endpoint`,
      );
    }

    if (
      decoded.jti &&
      (await this.redis.get(
        this.redis.revokeTokenKey({
          userId: decoded.sub as string,
          jti: decoded.jti,
        }),
      ))
    ) {
      throw new UnAutheraizedException("Invalid login session");
    }

    const secret = await this.getSignature(
      tokenApproach as unknown as TokenTypeEnum,
      signatureLevel as unknown as UserRole,
    );
    console.log({ secret });

    const verifiedData = await this.verify({ token, secret });

    if (!verifiedData?.sub) {
      throw new BadRequestException("Invalid token payload");
    }

    const user = await this.userRepository.findOne({
      filter: { _id: verifiedData.sub },
    });

    if (!user) {
      throw new NotFoundRequestException("Not register account");
    }

    if (
      user.changeCredentialsTime &&
      user.changeCredentialsTime?.getTime() >=
        ((decoded.iat as number) || 0) * 1000
    ) {
      throw new UnAutheraizedException("Invalid login session");
    }

    return { user, decoded };
  };

  // ─── Create Revoke Token ───────────────────────────────────────────────────

  createRevokeToken = async ({
    userId,
    jti,
    ttl,
  }: {
    userId: Types.ObjectId | string;
    jti: string;
    ttl: number;
  }) => {
    await this.redis.set({
      key: this.redis.revokeTokenKey({ userId, jti }),
      value: jti,
      ttl,
    });
    return;
  };
}

export default new TokenService();
