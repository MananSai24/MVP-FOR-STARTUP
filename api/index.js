// api/index.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const { User, UserZodSchema } = require('./models/user');
const {Ride} = require("./models/ride")
const jwt = require('jsonwebtoken');

const app = express();
app.use(bodyParser.json());

// MongoDB Connection
const uri = 'mongodb+srv://manan:manan@cluster0.fxrxlg6.mongodb.net/';
mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// JWT Secret
const JWT_SECRET = 'uX5pV7zq0mW8R2tJ9yL4nE1bK6cO3dP8gH7aF5sQ2vT1rU4xM9wB0eZ6yJ3lN8k';

// const JWT_SECRET = 'uX5pV7zq0mW8R2tJ9yL4nE1bK6cO3dP8gH7aF5sQ2vT1rU4xM9wB0eZ6yJ3lN8k';


app.use(cors({
  origin: ['http://localhost:19006', 'http://localhost:3000', 'http://localhost:3001'], // Allow rider backend
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json())

// Log all incoming requests
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} ${JSON.stringify(req.body)}`);
  next();
});


const authenticateToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'Invalid token' });
    req.user = user;
    next();
  } catch (error) {
    console.error('Token validation error:', error);
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Validate Token Endpoint
app.get('/api/validate-token', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'Invalid token' });

    res.json({
      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        location: user.location,
        ridesDone: user.ridesDone,
      },
    });
  } catch (error) {
    console.error('Token validation error:', error);
    res.status(401).json({ message: 'Invalid token' });
  }
});

// Register Endpoint
app.post('/api/register', async (req, res) => {
  try {
    const validatedData = UserZodSchema.parse(req.body);
    console.log("validated", validatedData);
    const { email, password, phone, location } = validatedData;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const newUser = new User({
      email,
      password, // Hash with bcrypt in production
      phone,
      profilePic: validatedData.profilePic || '',
      location,
      ridesDone: validatedData.ridesDone,
    });

    await newUser.save();
    const token = jwt.sign({ id: newUser._id, email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({
      message: 'User registered successfully',
      token,
      userId: newUser._id,
      user: {
        id: newUser._id,
        email: newUser.email,
        phone: newUser.phone,
        location: newUser.location,
        ridesDone: newUser.ridesDone,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(400).json({ message: error.errors ? error.errors[0].message : 'Registration failed' });
  }
});

// Login Endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || user.password !== password) { // Compare hashed password in production
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user._id, email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      message: 'Login successful',
      token,
      userId: user._id,
      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        location: user.location,
        ridesDone: user.ridesDone,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

app.post('/api/rides', authenticateToken, async (req, res) => {
  try {
    const { pickupLocation, dropLocation, rideType } = req.body;
    const ride = new Ride({
      userId: req.user._id,
      pickupLocation,
      dropLocation,
      status: 'pending',
    });
    await ride.save();
    res.status(201).json({ message: 'Ride created', ride });
  } catch (error) {
    console.error('Error creating ride:', error);
    res.status(400).json({ message: error.message });
  }
});

// Get Pending Rides for Driver
app.get('/api/rides/pending', async (req, res) => {
  try {
    // For now, return all pending rides since we have only one driver
    const rides = await Ride.find({ status: 'pending' }).populate('userId', 'name phone');
    res.json(rides);
  } catch (error) {
    console.error('Error fetching pending rides:', error);
    res.status(500).json({ message: 'Failed to fetch rides' });
  }
});

// Accept Ride Endpoint
app.post('/api/rides/:rideId/accept', async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.rideId);
    console.log("data",ride);
    if (!ride || ride.status !== 'pending') {
      return res.status(400).json({ message: 'Ride not available' });
    }
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || user.role !== 'rider') {
      return res.status(403).json({ message: 'Only riders can accept rides' });
    }

    ride.driverId = user._id;
    ride.status = 'accepted';
    await ride.save();
    res.json({ message: 'Ride accepted', ride });
  } catch (error) {
    console.error('Error accepting ride:', error);
    res.status(500).json({ message: 'Failed to accept ride' });
  }
});

// Get Ride Status for User
app.get('/api/rides/:rideId/status', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'user') {
      return res.status(403).json({ message: 'Only users can check ride status' });
    }
    const ride = await Ride.findById(req.params.rideId).populate('driverId', 'name phone vehicle vehicleNumber');
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }
    res.json(ride);
  } catch (error) {
    console.error('Error fetching ride status:', error);
    res.status(500).json({ message: 'Failed to fetch ride status' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));