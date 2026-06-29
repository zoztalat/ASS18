import * as nodemailer from "nodemailer"

import { APP_EMAIL, APP_EMAIL_PASSWORD } from "../../../config/config"
import Mail from "nodemailer/lib/mailer"
import { BadRequestException } from "../../exceptions"

export const sendEmail = async ({
  to,
  cc,
  bcc,
  html,
  subject,
  attachments = [],
}: Mail.Options): Promise<void> => {

  if (!to && !cc && !bcc) {
    throw new BadRequestException("Invalid recipient")
  }

  if (!(html as string)?.length && !attachments?.length) {
    throw new BadRequestException("Invalid mail content")
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: APP_EMAIL,
      pass: APP_EMAIL_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: APP_EMAIL,
    to,
    cc,
    bcc,
    subject,
    html,
    attachments,
  })
}