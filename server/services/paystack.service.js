const PAYSTACK_BASE_URL = 'https://api.paystack.co';

export const initializePaystackTransaction = async ({
  email,
  amount,
  reference,
  callback_url,
}) => {
  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      amount: Math.round(amount * 100), // Paystack expects amount in kobo/cents
      reference,
      callback_url,
    }),
  });

  const data = await response.json();

  if (!data.status) {
    throw new Error(data.message || 'Paystack initialization failed');
  }

  return data.data; // { authorization_url, access_code, reference }
};

export const refundPaystackTransaction = async (reference, amount) => {
  const response = await fetch(`${PAYSTACK_BASE_URL}/refund`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      transaction: reference,
      amount: Math.round(amount * 100),
    }),
  });

  const data = await response.json();

  if (!data.status) {
    throw new Error(data.message || 'Refund request failed');
  }

  return data.data;
};
