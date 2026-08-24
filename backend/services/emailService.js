const nodemailer = require('nodemailer')

const sendEmail = async ({ to, subject, text, html }) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env

  // Check if SMTP is configured
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASSWORD) are missing in production!')
    }
    console.warn('\n⚠️  [DEVELOPER WARNING] SMTP email service is not configured in .env!')
    console.warn(`👉 TO: ${to}`)
    console.warn(`👉 SUBJECT: ${subject}`)
    console.warn(`👉 CONTENT:\n${text || html}\n`)
    return { success: true, mock: true }
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT) || 587,
      secure: parseInt(SMTP_PORT) === 465, // true for 465, false for other ports
      auth: {
        user: SMTP_USER,
        password: SMTP_PASSWORD
      }
    })

    const mailOptions = {
      from: `"MoodMusic AI" <${SMTP_USER}>`,
      to,
      subject,
      text,
      html
    }

    const info = await transporter.sendMail(mailOptions)
    console.log(`✉️  Email sent successfully: ${info.messageId}`)
    return { success: true, messageId: info.messageId }
  } catch (error) {
    console.error('🔥 Nodemailer Error:', error)
    throw new Error(`Email delivery failed: ${error.message}`)
  }
}

module.exports = { sendEmail }
