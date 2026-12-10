function getWhatsAppConfig() {
  return {
    token: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    adminNumber: process.env.ADMIN_WHATSAPP_NUMBER,
    adminTemplate: process.env.WHATSAPP_ADMIN_TEMPLATE || 'new_order_alert',
    customerTemplate: process.env.WHATSAPP_CUSTOMER_TEMPLATE || 'order_confirmation',
    shippingTemplate: process.env.WHATSAPP_SHIPPING_TEMPLATE || 'order_shipped'
  };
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
    `Payment Status: ${String(order.paymentStatus).toUpperCase()}`,
    '',
    'Delivery Address:',
    `${order.shippingAddress}, ${order.city}, ${order.state}, ${order.pinCode}`
  ].join('\n');
}

export async function notifyAdminNewOrder(order) {
  const cfg = getWhatsAppConfig();
  if (!cfg.token || !cfg.phoneNumberId || !cfg.adminNumber) {
    return { sent: false, error: 'WhatsApp Cloud API credentials not configured.' };
  }

  try {
    await sendCloudApiMessage(cfg.phoneNumberId, cfg.token, {
      messaging_product: 'whatsapp',
      to: cfg.adminNumber.replace(/\D/g, ''),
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
