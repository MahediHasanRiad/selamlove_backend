import { requireAuth } from '@config/passport';
import type { Router } from 'express';
import express from 'express';
import { GetConversationsController } from './controllers/get-conversations.controller';
import { GetConversationController } from './controllers/get-conversation.controller';
import { GetMessagesController } from './controllers/get-messages.controller';
import { MarkConversationReadController } from './controllers/mark-conversation-read.controller';
import { DeleteMessageController } from './controllers/delete-message.controller';
import { UnmatchController } from './controllers/unmatch.controller';
import { GetOnlineStatusController } from './controllers/get-online-status.controller';

class ChatRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public routes(): Router {
    // Online status of match partners
    this.router.get('/online-status', requireAuth, GetOnlineStatusController.prototype.execute);

    // Conversation list
    this.router.get('/conversations', requireAuth, GetConversationsController.prototype.execute);

    // Single conversation detail
    this.router.get(
      '/conversations/:matchId',
      requireAuth,
      GetConversationController.prototype.execute,
    );

    // Messages in a conversation
    this.router.get(
      '/conversations/:matchId/messages',
      requireAuth,
      GetMessagesController.prototype.execute,
    );

    // Mark entire conversation as read (REST fallback for socket mark-read)
    this.router.patch(
      '/conversations/:matchId/read',
      requireAuth,
      MarkConversationReadController.prototype.execute,
    );

    // Delete a single message
    this.router.delete(
      '/conversations/:matchId/messages/:messageId',
      requireAuth,
      DeleteMessageController.prototype.execute,
    );

    // Unmatch / delete conversation
    this.router.delete('/conversations/:matchId', requireAuth, UnmatchController.prototype.execute);

    return this.router;
  }
}

export const chatRoutes = new ChatRoutes();
