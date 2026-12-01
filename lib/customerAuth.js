import jwt from 'jsonwebtoken';

export const CUSTOMER_COOKIE = 'vf_customer_token';

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is not set. Refusing to sign customer review tokens.');
  }
  return 'dev_secret_change_me';
}

export function normalizePhone10(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.slice(-10);
}

export function signCustomerToken(phone10) {
  return jwt.sign({ phone: phone10, role: 'customer' }, getSecret(), {
    expiresIn: '30d',
    algorithm: 'HS256',
  });
}

export function verifyCustomerToken(token) {
  const secret = getSecret();
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (payload?.role !== 'customer' || !payload?.phone) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getCustomerFromRequest(req) {
  const token = req.cookies.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  return verifyCustomerToken(token);
}

export function setCustomerCookie(res, phone10) {
  const token = signCustomerToken(phone10);
  res.cookies.set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}
