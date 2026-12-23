import { createTransport } from "nodemailer";
import { emailTemplate, resetTemplate } from "./template.js";

// Give up quickly, so a slow mail server does not leave requests hanging.
let mailer = () =>
  createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL,
      pass: process.env.APP_PASSWORD,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

export async function sendEmail(email, token) {
  await mailer().sendMail({
    from: `"Souqly" <${process.env.SEND_EMAIL}>`, // sender address
    to: `<${email}>`,
    subject: "Souqly Verifying", // Subject line
    text: "Verify Email", // plain text body
    html: emailTemplate(token), // html body
  });
}

export async function resetPass(email, code) {
  await mailer().sendMail({
    from: `"Souqly" <${process.env.SEND_EMAIL}>`, // sender address
    to: `<${email}>`,
    subject: "Souqly Verifying", // Subject line
    text: "Verify Email", // plain text body
    html: resetTemplate(code), // html body
  });
}
