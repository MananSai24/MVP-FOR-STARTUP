// api/models/User.js
const mongoose = require('mongoose');
const z = require('zod');

const locationSchema = new mongoose.Schema({
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  address: { type: String, required: true },
});

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // Hash with bcrypt in production
  phone: { type: String, required: true },
  profilePic: { type: String, default: "" },
  location: { type: locationSchema, required: true },
  ridesDone: { type: Number, default: 0 },
});

const User = mongoose.model('User', userSchema);

// Zod Schema for Validation
const UserZodSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Invalid phone number'),
  profilePic: z.string().optional(),
  location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    address: z.string(),
  }),
  ridesDone: z.number().min(0).default(0),
});

module.exports = { User, UserZodSchema };