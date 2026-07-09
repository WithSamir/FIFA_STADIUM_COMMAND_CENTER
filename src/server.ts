/**
 * @fileoverview Express Server Entry Point
 *
 * Bootstraps the Antigravity App — FIFA World Cup 2026 Stadium
 * Operations Platform. Wires together all services, middleware,
 * and controllers using dependency injection.
 *
 * **Startup order**:
 * 1. Load and validate environment variables (fail-fast on missing keys).
 * 2. Instantiate services (cache, Gemini, Maps, intelligence, assistant).
 * 3. Create Express app with security middleware.
 * 4. Mount route controllers.
 * 5. Register error handlers.
 * 6. Start listening.
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import path from 'path';

import { loadEnvConfig } from './config/env';
import { GeminiService } from './services/gemini.service';
import { MapsService } from './services/maps.service';
import { CrowdIntelligenceService } from './services/crowd-intelligence.service';
import { FanAssistantService } from './services/fan-assistant.service';
import { CacheService } from './services/cache.service';
import { createCrowdController } from './controllers/crowd.controller';
import { createNavigationController } from './controllers/navigation.controller';
import { createAssistantController } from './controllers/assistant.controller';
import {
  errorHandlerMiddleware,
  notFoundMiddleware,
} from './middleware/error-handler.middleware';
import { CrowdReport } from './types/crowd.types';
import { StadiumRoute } from './types/navigation.types';
import { AssistantResponse } from './types/api.types';

/* ------------------------------------------------------------------ */
/*  Bootstrap                                                          */
/* ------------------------------------------------------------------ */

/**
 * Creates and configures the Express application.
 *
 * Exported as a function (not a side effect) so that integration
 * tests can create isolated app instances without starting the
 * HTTP listener.
 */
export function createApp() {
  /* Step 1: Load environment configuration */
  const config = loadEnvConfig();

  /* Step 2: Instantiate services with dependency injection */
  const crowdCache = new CacheService<CrowdReport>(
    config.cacheMaxEntries,
    config.cacheDefaultTtlSeconds
  );
  const routeCache = new CacheService<StadiumRoute>(
    config.cacheMaxEntries,
    config.cacheDefaultTtlSeconds
  );
  const faqCache = new CacheService<AssistantResponse>(
    config.cacheMaxEntries,
    config.cacheDefaultTtlSeconds
  );

  const geminiService = new GeminiService(config);
  const mapsService = new MapsService(config);
  const crowdService = new CrowdIntelligenceService(geminiService, crowdCache);
  const assistantService = new FanAssistantService(geminiService, faqCache);

  /* Step 3: Create Express app with security middleware */
  const app = express();

  /**
   * Trust the first proxy hop (Cloud Run's Google Frontend).
   * Required for express-rate-limit to read client IPs from
   * the X-Forwarded-For header set by Cloud Run's load balancer.
   * Without this, rate-limit throws ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
   */
  app.set('trust proxy', 1);

  /**
   * Helmet sets security headers (CSP, X-Frame-Options, etc.).
   * Configured to allow Google Maps and Google Fonts resources.
   */
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://maps.googleapis.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'https://maps.googleapis.com', 'https://maps.gstatic.com', 'data:'],
          connectSrc: ["'self'", 'https://routes.googleapis.com', 'https://generativelanguage.googleapis.com'],
        },
      },
    })
  );

  app.use(cors());
  app.use(compression());
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));

  /* Serve static frontend files */
  app.use(express.static(path.join(__dirname, 'public')));

  /* Step 4: Mount API routes */
  app.use('/api/crowd', createCrowdController(crowdService));
  app.use('/api/navigate', createNavigationController(mapsService, routeCache));
  app.use('/api/assistant', createAssistantController(assistantService));

  /**
   * Health check endpoint — used by load balancers and monitoring.
   * Returns minimal data to avoid leaking configuration details.
   */
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'healthy',
      service: 'antigravity-fifa-2026',
      timestamp: new Date().toISOString(),
    });
  });

  /* Step 5: Register error handlers (must be LAST) */
  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return { app, config };
}

/* ------------------------------------------------------------------ */
/*  Start Server                                                       */
/* ------------------------------------------------------------------ */

/**
 * Start the HTTP server only when run directly (not imported by tests).
 *
 * The `require.main === module` check prevents the server from
 * auto-starting when imported by test files.
 */
if (require.main === module) {
  try {
    const { app, config } = createApp();
    app.listen(config.port, () => {
      console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   ⚽  ANTIGRAVITY APP — FIFA World Cup 2026                  ║
║   Stadium Operations Platform                                ║
║                                                              ║
║   Server running on http://localhost:${config.port}                ║
║   Environment: ${config.nodeEnv.padEnd(44)}║
║                                                              ║
║   API Endpoints:                                             ║
║   • POST /api/crowd/analyze                                  ║
║   • GET  /api/crowd/status/:stadiumId                        ║
║   • POST /api/crowd/redistribute                             ║
║   • POST /api/navigate/route                                 ║
║   • GET  /api/navigate/transit/:stadiumId                    ║
║   • POST /api/navigate/avoid-crowd                           ║
║   • POST /api/assistant/query                                ║
║   • GET  /api/assistant/faq                                  ║
║   • GET  /api/health                                         ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', (error as Error).message);
    process.exit(1);
  }
}
