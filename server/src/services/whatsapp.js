function getWhatsAppConfig() {
  return {
    twilioSid: process.env.TWILIO_SID || process.env.TWILIO_ACCOUNT_SID || '',
    twilioToken: process.env.TWILIO_AUTH_TOKEN || '',
    twilioFrom: process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886',
    watiApiKey: process.env.WATI_API_KEY || process.env.WP_API_KEY || '',
    watiBaseUrl: (process.env.WATI_BASE_URL || process.env.WP_BASE_URL || '').replace(/\/$/, ''),
    token: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    adminNumber: process.env.ADMIN_WHATSAPP_NUMBER || 'whatsapp:+917377096138'
  };
}

async function sendTwilioWhatsApp(sid, token, from, to, bodyText) {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const cleanFrom = from.startsWith('whatsapp:') ? from : `whatsapp:${from}`;
  const cleanTo = to.startsWith('whatsapp:') ? to : `whatsapp:+${to.replace(/\D/g, '')}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      From: cleanFrom,
      To: cleanTo,
      Body: bodyText
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Twilio API error (${res.status})`);
  }
  return data;
}

async function sendWatiMessage(baseUrl, apiKey, to, bodyText) {
  const url = `${baseUrl}/conversations/messages/text`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      target: to,
      text: bodyText
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `WATI API error (${res.status})`);
  }
  return data;
}

async function sendCloudApiMessage(phoneNumberId, token, payload) {
  const url = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `WhatsApp API error (${res.status})`);
  }
  return data;
}

export function formatAdminOrderMessage(order) {
  const productNames = (order.items || []).map((i) => `${i.title} (x${i.qty})`).join(', ');
  return [
    'NEW ORDER RECEIVED!',
    '',
    `Order ID: ${order.orderId}`,
    `Customer Name: ${order.customerName}`,
    `Mobile: ${order.customerPhone}`,
    `Product: ${productNames}`,
    `Quantity: ${order.quantity}`,
    `Product Price: ₹${order.productPrice}`,
    `Shipping: ₹${order.shippingCharge}`,
    `Total Paid: ₹${order.totalAmount}`,
    `Payment ID: ${order.razorpayPaymentId || order.paymentId || 'N/A'}`,
    `Payment Status: ${String(order.paymentStatus).toUpperCase()}`,
    '',
    'Delivery Address:',
    `${order.shippingAddress}, ${order.city}, ${order.state}, ${order.pinCode}`
  ].join('\n');
}

export async function notifyAdminNewOrder(order) {
  const cfg = getWhatsAppConfig();
  const rawNum = (cfg.adminNumber || '').replace(/\D/g, '');
  const to = rawNum.length === 10 ? `91${rawNum}` : rawNum;

  if (cfg.twilioSid && cfg.twilioToken && cfg.twilioFrom && to) {
    try {
      await sendTwilioWhatsApp(cfg.twilioSid, cfg.twilioToken, cfg.twilioFrom, cfg.adminNumber, formatAdminOrderMessage(order));
      return { sent: true, provider: 'twilio', error: '' };
    } catch (err) {
      console.error('Twilio admin notification failed:', err.message);
      return { sent: false, provider: 'twilio', error: err.message };
    }
  }

  if (cfg.watiApiKey && cfg.watiBaseUrl && to) {
    try {
      await sendWatiMessage(cfg.watiBaseUrl, cfg.watiApiKey, to, formatAdminOrderMessage(order));
      return { sent: true, error: '' };
    } catch (err) {
      console.error('WATI admin notification failed:', err.message);
      return { sent: false, error: err.message };
    }
  }

  if (!cfg.token || !cfg.phoneNumberId || !to) {
    return { sent: false, error: 'WhatsApp (WATI or Meta) credentials not configured.' };
  }

  try {
    await sendCloudApiMessage(cfg.phoneNumberId, cfg.token, {
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: formatAdminOrderMessage(order) }
    });
    return { sent: true, error: '' };
  } catch (err) {
    console.error('WhatsApp admin notification failed:', err.message);
    return { sent: false, error: err.message };
  }
}

export async function notifyCustomerShipping(order) {
  const cfg = getWhatsAppConfig();
  if (!cfg.token || !cfg.phoneNumberId || !order.customerPhone) {
    return { sent: false, error: 'WhatsApp credentials or customer phone missing.' };
  }
  const cleanPhone = order.customerPhone.replace(/\D/g, '');
  const to = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  try {
    await sendCloudApiMessage(cfg.phoneNumberId, cfg.token, {
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: {
        body: `Hi ${order.customerName}, your ChhabiKatha order ${order.orderId} has been shipped via ${order.courierName || 'our courier partner'}! Tracking Number: ${order.trackingNumber || 'Will be updated shortly'}.`
      }
    });
    return { sent: true, error: '' };
  } catch (err) {
    console.error('WhatsApp shipping notification failed:', err.message);
    return { sent: false, error: err.message };
  }
}
