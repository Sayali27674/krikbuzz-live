/**
 * Match Simulator Service
 * Manages simulator instances and handles match simulation
 */

import { SimulatorEngine } from './simulatorEngine.js';
import { scoringService } from '../scoring/index.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class SimulatorService {
  constructor() {
    this.simulators = new Map(); // matchId -> { timer, engine }
    this.deliveryInterval = 3000; // 3 seconds between deliveries
  }

  /**
   * Create or get demo match
   */
  async getOrCreateDemoMatch() {
    let match = await prisma.match.findUnique({
      where: { id: 'demo' },
    });

    if (!match) {
      match = await prisma.match.create({
        data: {
          id: 'demo',
          title: 'Live Demo Match - India vs Australia',
          teamA: 'India',
          teamB: 'Australia',
          venue: 'Melbourne Cricket Ground',
          matchType: 'T20',
          status: 'LIVE',
          currentInnings: 1,
        },
      });

      // Create first innings
      await prisma.innings.create({
        data: {
          matchId: 'demo',
          inningsNumber: 1,
          battingTeam: 'India',
          bowlingTeam: 'Australia',
        },
      });
    }

    return match;
  }

  /**
   * Start simulator for a match
   */
  async startSimulator(matchId) {
    // Prevent duplicate simulators
    if (this.simulators.has(matchId)) {
      throw new Error(`Simulator already running for match ${matchId}`);
    }

    // Get or create match
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new Error(`Match ${matchId} not found`);
    }

    // Create simulator engine with deterministic seed
    const engine = new SimulatorEngine(42);

    // Set up delivery generation loop
    const timer = setInterval(async () => {
      try {
        await this.generateDelivery(matchId, engine);
      } catch (error) {
        console.error(`Error generating delivery for match ${matchId}:`, error.message);
      }
    }, this.deliveryInterval);

    // Store simulator
    this.simulators.set(matchId, { timer, engine });

    console.log(`Simulator started for match ${matchId}`);
  }

  /**
   * Stop simulator for a match
   */
  stopSimulator(matchId) {
    const simulator = this.simulators.get(matchId);
    if (simulator) {
      clearInterval(simulator.timer);
      this.simulators.delete(matchId);
      console.log(`Simulator stopped for match ${matchId}`);
    }
  }

  /**
   * Generate a single delivery
   */
  async generateDelivery(matchId, engine) {
    // Get current match state
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        innings: {
          where: { inningsNumber: 1 },
          select: {
            id: true,
            legalBalls: true,
            wickets: true,
          },
        },
      },
    });

    if (!match) return;
    if (match.status === 'COMPLETED') {
      this.stopSimulator(matchId);
      return;
    }

    const innings = match.innings[0];
    if (!innings) return;

    // Check if innings completed
    if (innings.wickets >= 10) {
      await this.completeInnings(matchId);
      return;
    }

    // Generate delivery using engine
    const delivery = engine.generateDelivery({
      inningsNumber: 1,
      legalBalls: innings.legalBalls,
      wickets: innings.wickets,
      teamA: match.teamA,
      teamB: match.teamB,
      currentInnings: match.currentInnings,
    });

    // Record delivery
    try {
      await scoringService.recordDelivery(matchId, delivery);
    } catch (error) {
      console.error(`Failed to record delivery for match ${matchId}:`, error.message);
    }
  }

  /**
   * Complete current innings and start next
   */
  async completeInnings(matchId) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        innings: {
          orderBy: { inningsNumber: 'asc' },
        },
      },
    });

    if (!match) return;

    // Complete current innings
    await prisma.innings.update({
      where: { id: match.innings[match.currentInnings - 1].id },
      data: { status: 'COMPLETED' },
    });

    if (match.currentInnings >= 2) {
      // Match completed
      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'COMPLETED' },
      });

      this.stopSimulator(matchId);
    } else {
      // Start second innings
      await prisma.match.update({
        where: { id: matchId },
        data: { currentInnings: 2 },
      });

      // Create second innings
      await prisma.innings.create({
        data: {
          matchId,
          inningsNumber: 2,
          battingTeam: match.teamB,
          bowlingTeam: match.teamA,
        },
      });
    }
  }

  /**
   * Stop all simulators (for graceful shutdown)
   */
  stopAll() {
    for (const [matchId] of this.simulators) {
      this.stopSimulator(matchId);
    }
  }

  /**
   * Get simulator status
   */
  isRunning(matchId) {
    return this.simulators.has(matchId);
  }
}

export const simulatorService = new SimulatorService();
