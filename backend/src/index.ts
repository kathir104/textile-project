import { createApp } from './app.js';
import { config } from './config/index.js';
import { connectDB } from './config/database.js';

async function startServer() {
  try {
    // Connect to MongoDB
    await connectDB();

    // Create Express app
    const app = createApp();

    // Start server
    const server = app.listen(config.port, () => {
      console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║        🛍️  Textile Backend Server Started 🛍️        ║
║                                                        ║
║  http://${config.port === 80 ? 'localhost' : `localhost:${config.port}`}                                      ║
║                                                        ║
║  Environment: ${config.node_env}                               ║
║  API URL: ${config.api_url}                 ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      console.log('\n🛑 SIGTERM received. Starting graceful shutdown...');
      server.close(async () => {
        console.log('✓ Server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', async () => {
      console.log('\n🛑 SIGINT received. Starting graceful shutdown...');
      server.close(async () => {
        console.log('✓ Server closed');
        process.exit(0);
      });
    });
  } catch (error) {
    console.error('✗ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
