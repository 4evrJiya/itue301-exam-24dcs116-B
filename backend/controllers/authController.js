const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

// Builds a safe customer object (never includes the password hash)
function toPublicCustomer(c) {
  return { id: c._id, name: c.name, email: c.email, phone: c.phone, role: c.role };
}

// POST /api/v1/auth/register  (public) - role is ALWAYS "customer"
async function register(req, res) {
  const { name, email, password, phone } = req.body || {};

  if (!password || typeof password !== 'string') {
    return res.status(400).json({ success: false, message: 'Password is required' });
  }

  const existing = await Customer.findOne({ email: String(email || '').toLowerCase().trim() });
  if (existing) {
    return res.status(409).json({ success: false, message: 'Email is already registered' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const customer = await Customer.create({
    name,
    email,
    password: hashedPassword,
    phone,
    role: 'customer', // ignore any role sent by the client
  });

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    customer: toPublicCustomer(customer),
  });
}

// POST /api/v1/auth/login  (public) - returns a JWT { id, role } valid for 1 hour
async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const customer = await Customer.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!customer) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const isMatch = await bcrypt.compare(password, customer.password);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: customer._id, role: customer.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    customer: toPublicCustomer(customer),
  });
}

module.exports = { register, login };
