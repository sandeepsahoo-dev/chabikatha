import twilio from 'twilio';

function ensureWhatsAppPrefix(num) {
  const trimmed = String(num || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('whatsapp:')) return trimmed;
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `whatsapp:+91${digits}` : `whatsapp:+${digits}`;
}

export function formatTwilioOrderMessage(order) {
  const productNames = (order.items || []).map((i) => `${i.title} (x${i.qty})`).join(', ');
  const fullAddress = [order.shippingAddress, order.city, order.district, order.state, order.pinCode]
    .filter(Boolean)
    .join(', ');
  return [
    'NEW ORDER RECEIVED!',
    '',
    `Order ID: ${order.orderId}`,
    `Customer Name: ${order.customerName}`,
    `Customer Mobile: ${order.customerPhone || order.phone || 'N/A'}`,
    `Customer Email: ${order.customerEmail || 'N/A'}`,
    `Product Name: ${productNames}`,
    `Quantity: ${order.quantity}`,
    `Product Price: ₹${order.productPrice}`,
    `Shipping Charge: ₹${order.shippingCharge}`,
    `Total Amount: ₹${order.totalAmount}`,
    `Payment Status: ${String(order.paymentStatus).toUpperCase()}`,
    `Razorpay Payment ID: ${order.razorpayPaymentId || order.paymentId || 'N/A'}`,
    `Address: ${fullAddress || 'N/A'}`
  ].join('\n');
}

export async function sendOrderNotification(order) {
  const sid = process.env.TWILIO_SID || process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = ensureWhatsAppPrefix(process.env.TWILIO_WHATSAPP_NUMBER);
  const to = ensureWhatsAppPrefix(process.env.ADMIN_WHATSAPP_NUMBER);

  if (!sid || !authToken || !from || !to) {
    return {
      sent: false,
      sid: '',
      error: 'Twilio WhatsApp environment variables are not fully configured.'
    };
  }

  try {
    const client = twilio(sid, authToken);
    const message = await client.messages.create({
      from,
      to,
      body: formatTwilioOrderMessage(order)
    });
    return { sent: true, sid: message.sid, error: '' };
  } catch (err) {
    console.error('Twilio WhatsApp notification error:', err.message);
    return { sent: false, sid: '', error: err.message };
  }
}
