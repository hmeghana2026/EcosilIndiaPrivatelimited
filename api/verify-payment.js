// POST /api/verify-payment
// Verifies the signature Razorpay Checkout returns after a successful payment.
// Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
// Signature = HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)

const crypto = require('crypto')

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keySecret) {
    console.error('Razorpay key secret is not configured')
    return res.status(500).json({ error: 'Payment service is not configured' })
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {}
  if (
    typeof razorpay_order_id !== 'string' || !razorpay_order_id ||
    typeof razorpay_payment_id !== 'string' || !razorpay_payment_id ||
    typeof razorpay_signature !== 'string' || !razorpay_signature
  ) {
    return res.status(400).json({ success: false, error: 'Missing payment details' })
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex')

  const expectedBuf = Buffer.from(expected, 'utf8')
  const receivedBuf = Buffer.from(razorpay_signature, 'utf8')
  const valid = expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf)

  if (!valid) {
    console.warn('Signature mismatch for order', razorpay_order_id)
    return res.status(400).json({ success: false, error: 'Payment verification failed' })
  }

  return res.status(200).json({
    success: true,
    order_id: razorpay_order_id,
    payment_id: razorpay_payment_id
  })
}
