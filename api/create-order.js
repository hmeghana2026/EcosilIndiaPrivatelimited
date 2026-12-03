// POST /api/create-order
// Creates a Razorpay order for a customer-entered amount.
// Body: { amount (integer, paise), currency?, receipt? }
// Returns: { order_id, amount, currency, key_id }

const Razorpay = require('razorpay')

const MIN_AMOUNT_PAISE = 100

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) {
    console.error('Razorpay keys are not configured')
    return res.status(500).json({ error: 'Payment service is not configured' })
  }

  const body = req.body || {}
  const amount = Number(body.amount)
  const currency = typeof body.currency === 'string' && body.currency ? body.currency.toUpperCase() : 'INR'
  const receipt = String(body.receipt || `rcpt_${Date.now()}`).slice(0, 40)

  if (!Number.isInteger(amount) || amount < MIN_AMOUNT_PAISE) {
    return res.status(400).json({ error: `Amount must be a whole number of paise, at least ${MIN_AMOUNT_PAISE} (₹1)` })
  }
  if (!/^[A-Z]{3}$/.test(currency)) {
    return res.status(400).json({ error: 'Invalid currency' })
  }

  try {
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret })
    const order = await razorpay.orders.create({ amount, currency, receipt })
    return res.status(200).json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: keyId // public key, needed by Checkout; the secret never leaves the server
    })
  } catch (err) {
    const status = err && err.statusCode
    const description = (err && err.error && err.error.description) || 'Unknown error'
    console.error('Razorpay order creation failed:', status, description)
    if (status === 401) {
      return res.status(401).json({ error: 'Payment gateway authentication failed' })
    }
    if (status === 400) {
      return res.status(400).json({ error: description })
    }
    return res.status(500).json({ error: 'Could not create order, please try again' })
  }
}
