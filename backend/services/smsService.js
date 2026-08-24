const twilio = require('twilio')

const sendSMS = async ({ to, body }) => {
  const accountSid = process.env.SMS_API_KEY
  const authToken = process.env.SMS_API_SECRET
  const fromNumber = process.env.SMS_FROM_NUMBER || process.env.TWILIO_PHONE_NUMBER

  // Check if Twilio is configured
  if (!accountSid || !authToken || !fromNumber) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMS credentials (SMS_API_KEY, SMS_API_SECRET, SMS_FROM_NUMBER) are missing in production!')
    }
    console.warn('\n⚠️  [DEVELOPER WARNING] Twilio SMS service is not configured in .env!')
    console.warn(`👉 TO: ${to}`)
    console.warn(`👉 SMS BODY: ${body}\n`)
    return { success: true, mock: true }
  }

  try {
    const client = twilio(accountSid, authToken)
    const message = await client.messages.create({
      body,
      from: fromNumber,
      to
    })
    console.log(`📱 SMS sent successfully: ${message.sid}`)
    return { success: true, sid: message.sid }
  } catch (error) {
    console.error('🔥 Twilio SMS Error:', error)
    throw new Error(`SMS delivery failed: ${error.message}`)
  }
}

module.exports = { sendSMS }
