import {
  BadRequestException,
  ConflictRequestException,
  NotFoundRequestException,
} from "../../common/exceptions";
import { UserRepository } from "../../DB/repository";
import {
  compareHash,
  generateEncryption,
  generateHash,
} from "../../common/utils/security";
import {
  confirmEmailDto,
  LoginDto,
  ResendConfirmEmailDto,
  SignupDto,
} from "./auth.dto";
import { IUser } from "../../common/interfaces/user.interface";
import { emailEvent, emailTemplate, sendEmail } from "../../common/utils/email";
import { redisService, TokenService } from "../../common/services";
import { EmailEnum } from "../../common/enums/email.enums";
import { createRandomOtp } from "../../common/utils/otp";
import { Provider } from "../../common/enums";
import { ILoginResponse } from "./auth.entity";
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { CLIENT_IDS } from "../../config/config";

export class AuthenticationService {
  private readonly userRepository: UserRepository;
  private readonly redis = redisService;
  private readonly tokenService: TokenService;

  constructor() {
    this.userRepository = new UserRepository();
    this.redis = redisService;
    this.tokenService = new TokenService();
  }

  public async login(
    inputs: LoginDto,
    issuer: string,
  ): Promise<ILoginResponse> {
    const { email, password } = inputs;

    const user = await this.userRepository.findOne({
      filter: {
        email,
        provider: Provider.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });

    if (!user) {
      throw new NotFoundRequestException("Invalid login credentials");
    }

    if (
      !(await compareHash({ plainText: password, cipherText: user.password }))
    ) {
      throw new NotFoundRequestException("Invalid login credentials");
    }

    return await this.tokenService.createLoginCredentials(user, issuer);
  }

  private async sendEmailOtp({
    email,
    subject,
    title,
  }: {
    email: string;
    subject: EmailEnum;
    title: string;
  }) {
    const isBlockedTTL = await this.redis.ttl(
      this.redis.blockOtpKey({ email, subject }),
    );
    if (isBlockedTTL > 0) {
      throw new BadRequestException(
        `Sorry we cannot request new otp while are blocked please try again after ${isBlockedTTL}`,
      );
    }

    const remainingOtpTTL = await this.redis.ttl(
      this.redis.otpKey({ email, subject }),
    );
    if (remainingOtpTTL > 0) {
      throw new BadRequestException(
        `Sorry we cannot request new otp while current otp still active please try again after ${remainingOtpTTL}`,
      );
    }

    const maxTrial = await this.redis.get(
      this.redis.maxAttemptOtpKey({ email, subject }),
    );
    if (maxTrial >= 3) {
      await this.redis.set({
        key: this.redis.blockOtpKey({ email, subject }),
        value: "1",
        ttl: 7 * 60,
      });
      throw new BadRequestException(`you have reached the max trial`);
    }

    const code = createRandomOtp();
    await this.redis.set({
      key: this.redis.otpKey({ email, subject }),
      value: await generateHash({ plainText: `${code}` }),
      ttl: 120,
    });

    emailEvent.emit("sendEmail", async () => {
      await sendEmail({
        to: email,
        subject,
        html: emailTemplate({ code, title }),
      });

      await this.redis.incr(this.redis.maxAttemptOtpKey({ email, subject }));
    });
  }

  public async confirmEmail({ email, otp }: confirmEmailDto) {
    const hashOtp = await this.redis.get(
      this.redis.otpKey({ email, subject: EmailEnum.CONFIRM_EMAIL }),
    );
    if (!hashOtp) {
      throw new NotFoundRequestException("Expired otp");
    }

    const account = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: Provider.SYSTEM,
      },
    });
    if (!account) {
      throw new NotFoundRequestException("Fail to find matching account");
    }

    if (!(await compareHash({ plainText: otp, cipherText: hashOtp }))) {
      throw new ConflictRequestException("Invalid otp");
    }

    account.confirmEmail = new Date().toISOString();
    await account.save();

    await this.redis.deleteKey(
      await this.redis.keys(this.redis.otpKey({ email })),
    );
    return;
  }

  public async resendConfirmEmail({ email }: ResendConfirmEmailDto) {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: Provider.SYSTEM,
      },
    });
    if (!account) {
      throw new NotFoundRequestException("Fail to find matching account");
    }

    await this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: "Verify Email",
    });
    console.log(account);

    return;
  }

  public async signup({
    email,
    username,
    password,
    phone,
  }: SignupDto): Promise<IUser> {
    const checkUserExist = await this.userRepository.findOne({
      filter: { email },
      projection: "email",
      options: { lean: false },
    });

    console.log({ checkUserExist });

    if (checkUserExist) {
      await checkUserExist.save();
      throw new ConflictRequestException("Email exist");
    }

    const user = await this.userRepository.createOne({
      data: {
        email,
        username,
        password: await generateHash({ plainText: password }),
        phone: phone ? await generateEncryption(phone) : undefined,
      },
    });

    if (!user) {
      throw new BadRequestException("Fail");
    }

    await this.sendEmailOtp({
      email: user.email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: "Confirm your email - SochialMediaApp",
    });

    return user.toJSON();
  }

  // ─── Google OAuth Methods ────────────────────────────────────────────────────

  private async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
      idToken,
      audience: CLIENT_IDS,
    });
    const payload = ticket.getPayload();
    if (!payload?.email_verified) {
      throw new BadRequestException("Invalid token payload");
    }
    return payload;
  }

  async loginWithGmail(idToken: string, issuer: string) {
    const payload = await this.verifyGoogleAccount(idToken);

    const user = await this.userRepository.findOne({
      filter: {
        email: payload.email as string,
        provider: Provider.GOOGLE,
      },
    });
    if (!user) {
      throw new NotFoundRequestException(
        "Invalid account provider or not register account",
      );
    }

    return await this.tokenService.createLoginCredentials(user, issuer);
  }

  async signupWithGmail(idToken: string, issuer: string) {
    const payload = await this.verifyGoogleAccount(idToken);

    const checkExist = await this.userRepository.findOne({
      filter: { email: payload.email as string },
    });

    console.log({ checkExist });

    if (checkExist) {
      if (checkExist.provider !== Provider.GOOGLE) {
        throw new ConflictRequestException("Invalid account provider");
      }
      return {
        status: 200,
        credentials: await this.loginWithGmail(idToken, issuer),
      };
    }

    const account = await this.userRepository.createOne({
      data: {
        firstName: payload.given_name as string,
        lastName: payload.family_name as string,
        email: payload.email as string,
        profilePicture: payload.picture as string,
        confirmEmail: new Date(),
        provider: Provider.GOOGLE,
      },
    });

    return {
      status: 201,
      credentials: await this.tokenService.createLoginCredentials(
        account,
        issuer,
      ),
    };
  }
}

export default new AuthenticationService();
