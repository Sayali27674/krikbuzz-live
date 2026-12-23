/**
 * Chat Repository
 * Database access layer for chat messages
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const chatRepository = {
  /**
   * Create a new chat message
   */
  async createMessage(matchId, userId, text) {
    const message = await prisma.chatMessage.create({
      data: {
        matchId,
        userId,
        text,
        status: 'APPROVED',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return {
      id: message.id,
      text: message.text,
      status: message.status,
      user: {
        id: message.user.id,
        username: message.user.name,
      },
      createdAt: message.createdAt,
    };
  },

  /**
   * Get chat history for a match
   */
  async getChatHistory(matchId, limit = 50, before = null) {
    const where = {
      matchId,
      status: 'APPROVED',
    };

    if (before) {
      // Find the message with this ID to get its createdAt
      const beforeMsg = await prisma.chatMessage.findUnique({
        where: { id: before },
      });
      if (beforeMsg) {
        where.createdAt = { lt: beforeMsg.createdAt };
      }
    }

    const messages = await prisma.chatMessage.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit + 1, // Get one extra to check hasMore
    });

    const hasMore = messages.length > limit;
    if (hasMore) {
      messages.pop();
    }

    return {
      messages: messages.reverse().map((msg) => ({
        id: msg.id,
        text: msg.text,
        user: {
          id: msg.user.id,
          username: msg.user.name,
        },
        createdAt: msg.createdAt,
      })),
      hasMore,
    };
  },

  /**
   * Get a specific message by ID
   */
  async getMessageById(messageId) {
    const message = await prisma.chatMessage.findUnique({
      where: { id: messageId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!message) return null;

    return {
      id: message.id,
      text: message.text,
      status: message.status,
      user: {
        id: message.user.id,
        username: message.user.name,
      },
      createdAt: message.createdAt,
    };
  },

  /**
   * Update message status
   */
  async updateMessageStatus(messageId, status) {
    const message = await prisma.chatMessage.update({
      where: { id: messageId },
      data: { status },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return {
      id: message.id,
      text: message.text,
      status: message.status,
      user: {
        id: message.user.id,
        username: message.user.name,
      },
      createdAt: message.createdAt,
    };
  },

  /**
   * Get latest messages for broadcast
   */
  async getLatestMessages(matchId, since) {
    const messages = await prisma.chatMessage.findMany({
      where: {
        matchId,
        status: 'APPROVED',
        createdAt: {
          gt: new Date(since),
        },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
      take: 100, // Safety limit
    });

    return messages.map((msg) => ({
      id: msg.id,
      text: msg.text,
      user: {
        id: msg.user.id,
        username: msg.user.name,
      },
      createdAt: msg.createdAt,
    }));
  },

  /**
   * Clean up old messages (optional maintenance)
   */
  async deleteOldMessages(olderThanDays = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    return prisma.chatMessage.deleteMany({
      where: {
        createdAt: { lt: cutoffDate },
      },
    });
  },
};
