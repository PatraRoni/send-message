// const express = require('express');
// const cors = require('cors');
// const http = require('http');
// const connectDB = require('./config/db.js');
// const authRoutes = require('./routes/auth.routes.js');
// const chatRoutes = require('./routes/chat.routes.js');
// const { initializeSocket } = require('./socket.js');

// const app = express();
// const server = http.createServer(app);

// // Connect to MongoDB
// connectDB();

// // Middleware
// app.use(cors({
//   origin: 'http://localhost:5173',
//   credentials: true
// }));
// app.use(express.json());

// // Routes
// app.use('/api/auth', authRoutes);
// app.use('/api/chat', chatRoutes);

// // Initialize Socket.IO
// initializeSocket(server);

// const PORT = process.env.PORT || 5000;

// server.listen(PORT, () => {
//   console.log(`Server running on port ${PORT}`);
// });

import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import http from "http";

import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import { initializeSocket } from "./socket.js";

const app = express();
const server = http.createServer(app);

// Connect to MongoDB
connectDB();

// CORS - Allow all origins in development
app.use(cors({
  origin: true, // Allow all origins
  credentials: true
}));

app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.json({ message: "Chat API running", timestamp: new Date() });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);

// Initialize Socket.IO
initializeSocket(server);

const PORT = process.env.PORT || 5000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 http://localhost:${PORT}`);
});