import app from './app.js';
import env from './config/env.js';
import { PrismaClient } from '@prisma/client';
import { simulatorService } from './modules/simulator/index.js';
import { initializeWebSocketServer, getWebSocketServer } from './modules/realtime/index.js';

const prisma = new PrismaClient();

const startServer = async () => {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✓ Database connected');

    // Create HTTP server
    // Listen on 0.0.0.0 for production hosting (Render, etc.)
    const server = app.listen(env.PORT, '0.0.0.0', () => {
      // Success message moved after WebSocket init
    });

    // Initialize WebSocket server on the HTTP server
    // Must happen before we declare startup successful
    try {
      initializeWebSocketServer(server);
    } catch (wsError) {
      console.error('Failed to initialize WebSocket server:', wsError);
      server.close();
      await prisma.$disconnect();
      process.exit(1);
    }

    // Print success messages only after everything is ready
    console.log(`✓ Server running on http://localhost:${env.PORT}`);
    console.log(`✓ WebSocket available at ws://localhost:${env.PORT}/ws`);
    console.log(`✓ Environment: ${env.NODE_ENV}`);

    // Graceful shutdown
    const shutdown = async () => {
      console.log('\nShutting down gracefully...');

      // Stop all simulators
      simulatorService.stopAll();

      // Close WebSocket connections
      const wsServer = getWebSocketServer();
      if (wsServer) {
        wsServer.closeAll();
      }

      // Close server
      server.close(async () => {
        await prisma.$disconnect();
        console.log('✓ Server and database disconnected');
        process.exit(0);
      });

      // Force exit after 10 seconds
      setTimeout(() => {
        console.error('Force exiting...');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    console.error('Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

startServer();
