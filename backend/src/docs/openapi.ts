export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Facebook Messenger MVP API',
    version: '1.0.0',
    description:
      'REST API documentation for the Facebook Messenger MVP clone built with strict layered architecture (routes -> controllers -> services -> repositories -> Prisma). Real-time events run over Socket.IO.',
  },
  servers: [
    {
      url: 'http://localhost:4000',
      description: 'Local development server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service availability check' },
    { name: 'Auth', description: 'Registration, login, rotating refresh tokens & logout' },
    { name: 'Users', description: 'User discovery, active presence, profile & blocking' },
    { name: 'Conversations', description: '1-on-1 chats, group chats, themes, nicknames & prefs' },
    { name: 'Messages', description: 'Message history, editing, unsending, reactions & forwarding' },
    { name: 'Uploads', description: 'Secure image, document & voice note uploads (max 10 MB)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ApiErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Validation failed.' },
              details: {
                type: 'object',
                additionalProperties: { type: 'array', items: { type: 'string' } },
              },
            },
            required: ['code', 'message'],
          },
        },
      },
      PublicUserDTO: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          username: { type: 'string', example: 'ali_khan' },
          displayName: { type: 'string', example: 'Ali Khan' },
          avatarUrl: { type: 'string', nullable: true },
          bio: { type: 'string', nullable: true },
          isOnline: { type: 'boolean' },
          lastSeenAt: { type: 'string', format: 'date-time' },
        },
      },
      UserDTO: {
        allOf: [
          { $ref: '#/components/schemas/PublicUserDTO' },
          {
            type: 'object',
            properties: {
              email: { type: 'string', format: 'email', example: 'ali@messenger.demo' },
              showActiveStatus: { type: 'boolean' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
      UploadedFileDTO: {
        type: 'object',
        properties: {
          url: { type: 'string', example: '/uploads/1730000000-abc.webp' },
          fileName: { type: 'string', example: 'photo.webp' },
          mimeType: { type: 'string', example: 'image/webp' },
          sizeBytes: { type: 'integer', example: 24576 },
        },
        required: ['url', 'fileName', 'mimeType', 'sizeBytes'],
      },
      MessageDTO: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          conversationId: { type: 'string' },
          senderId: { type: 'string' },
          sender: { $ref: '#/components/schemas/PublicUserDTO' },
          type: { type: 'string', enum: ['TEXT', 'IMAGE', 'FILE', 'AUDIO', 'SYSTEM'] },
          content: { type: 'string', nullable: true },
          replyToId: { type: 'string', nullable: true },
          isEdited: { type: 'boolean' },
          editedAt: { type: 'string', format: 'date-time', nullable: true },
          isForwarded: { type: 'boolean' },
          deletedForAll: { type: 'boolean' },
          attachments: { type: 'array', items: { $ref: '#/components/schemas/UploadedFileDTO' } },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ConversationDTO: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          type: { type: 'string', enum: ['DIRECT', 'GROUP'] },
          name: { type: 'string', nullable: true },
          avatarUrl: { type: 'string', nullable: true },
          themeId: {
            type: 'string',
            enum: ['classic', 'berry', 'sunset', 'forest', 'ocean', 'lavender'],
          },
          quickEmoji: { type: 'string', example: '👍' },
          unreadCount: { type: 'integer' },
          isBlockedByMe: { type: 'boolean' },
          isBlockingMe: { type: 'boolean' },
          lastMessageAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          '200': {
            description: 'Server is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    service: { type: 'string', example: 'facebook-messenger-mvp' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'username', 'displayName', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  username: { type: 'string', minLength: 3, maxLength: 30 },
                  displayName: { type: 'string', minLength: 2, maxLength: 50 },
                  password: { type: 'string', minLength: 8 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Account created and JWT session issued' },
          '400': { description: 'Validation error' },
          '409': { description: 'Email or username already exists' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in with email or username',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['identifier', 'password'],
                properties: {
                  identifier: { type: 'string', example: 'ali@messenger.demo' },
                  password: { type: 'string', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Authenticated session with accessToken and HttpOnly refresh cookie' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token and issue a new access token',
        responses: {
          '200': { description: 'New access token issued' },
          '401': { description: 'Missing, expired, or revoked refresh token' },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke refresh token and clear cookie',
        responses: { '204': { description: 'Logged out' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Current user profile' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/users/search': {
      get: {
        tags: ['Users'],
        summary: 'Search users by name, username, or email',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'q', in: 'query', schema: { type: 'string' } }],
        responses: { '200': { description: 'Matching users list' } },
      },
    },
    '/api/users/active': {
      get: {
        tags: ['Users'],
        summary: 'List currently active users',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Active users list' } },
      },
    },
    '/api/users/by-username/{username}': {
      get: {
        tags: ['Users'],
        summary: 'Look up a user by exact username (for direct invite links)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'username', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Matched public user profile' },
          '400': { description: 'Cannot target your own username' },
          '404': { description: 'User not found' },
        },
      },
    },
    '/api/users/me': {
      patch: {
        tags: ['Users'],
        summary: 'Update own profile (name, bio, avatarUrl, active status visibility)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  displayName: { type: 'string' },
                  bio: { type: 'string', nullable: true },
                  avatarUrl: { type: 'string', nullable: true },
                  showActiveStatus: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Updated profile' } },
      },
    },
    '/api/users/blocked': {
      get: {
        tags: ['Users'],
        summary: 'List blocked users',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Blocked users list' } },
      },
    },
    '/api/users/{id}/block': {
      post: {
        tags: ['Users'],
        summary: 'Block a user',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '204': { description: 'User blocked' } },
      },
      delete: {
        tags: ['Users'],
        summary: 'Unblock a user',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '204': { description: 'User unblocked' } },
      },
    },
    '/api/conversations': {
      get: {
        tags: ['Conversations'],
        summary: 'List inbox or archived conversations',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'archived', in: 'query', schema: { type: 'boolean', default: false } },
        ],
        responses: { '200': { description: 'List of conversations' } },
      },
    },
    '/api/conversations/direct': {
      post: {
        tags: ['Conversations'],
        summary: 'Get or create a 1-on-1 direct conversation',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['targetUserId'],
                properties: { targetUserId: { type: 'string' } },
              },
            },
          },
        },
        responses: { '200': { description: 'Direct conversation DTO' } },
      },
    },
    '/api/conversations/group': {
      post: {
        tags: ['Conversations'],
        summary: 'Create a new group conversation',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'participantIds'],
                properties: {
                  name: { type: 'string', maxLength: 60 },
                  participantIds: { type: 'array', items: { type: 'string' } },
                  avatarUrl: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Group conversation created' } },
      },
    },
    '/api/conversations/{id}': {
      get: {
        tags: ['Conversations'],
        summary: 'Get conversation details',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Conversation DTO' }, '404': { description: 'Not found' } },
      },
      patch: {
        tags: ['Conversations'],
        summary: 'Update conversation theme, quick emoji, group name, or group photo',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated conversation DTO' } },
      },
    },
    '/api/conversations/{id}/preferences': {
      patch: {
        tags: ['Conversations'],
        summary: 'Update per-user mute, archive, or pin preferences',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated conversation DTO' } },
      },
    },
    '/api/conversations/{id}/nicknames/{targetUserId}': {
      put: {
        tags: ['Conversations'],
        summary: 'Set or clear a participant nickname',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'targetUserId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Updated conversation DTO' } },
      },
    },
    '/api/conversations/{id}/members': {
      post: {
        tags: ['Conversations'],
        summary: 'Add members to a group chat (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated conversation DTO' } },
      },
    },
    '/api/conversations/{id}/members/{targetUserId}': {
      delete: {
        tags: ['Conversations'],
        summary: 'Remove a member (admin) or leave group (self)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'targetUserId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Member removed or left' } },
      },
    },
    '/api/conversations/{id}/messages': {
      get: {
        tags: ['Messages'],
        summary: 'List paginated messages (supports search and mediaOnly filter)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 40 } },
          { name: 'cursor', in: 'query', schema: { type: 'string' } },
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'mediaOnly', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { '200': { description: 'Paginated messages' } },
      },
      post: {
        tags: ['Messages'],
        summary: 'Send a message (TEXT, IMAGE, FILE, or AUDIO)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '201': { description: 'Created message DTO' } },
      },
    },
    '/api/conversations/{id}/read': {
      post: {
        tags: ['Messages'],
        summary: 'Mark all unread messages in a conversation as SEEN',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'IDs of messages marked seen' } },
      },
    },
    '/api/messages/{id}': {
      patch: {
        tags: ['Messages'],
        summary: 'Edit own text message',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated message DTO' } },
      },
      delete: {
        tags: ['Messages'],
        summary: 'Delete for me or unsend for everyone (sender only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { scope: { type: 'string', enum: ['me', 'everyone'] } },
              },
            },
          },
        },
        responses: { '200': { description: 'Message deleted/unsent' } },
      },
    },
    '/api/messages/{id}/reactions': {
      post: {
        tags: ['Messages'],
        summary: 'Toggle or replace an emoji reaction on a message',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated reactions list' } },
      },
    },
    '/api/messages/{id}/forward': {
      post: {
        tags: ['Messages'],
        summary: 'Forward a message to one or more conversations',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['targetConversationIds'],
                properties: {
                  targetConversationIds: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Forwarded messages created' } },
      },
    },
    '/api/uploads': {
      post: {
        tags: ['Uploads'],
        summary: 'Upload an image, document, or voice audio file (max 10 MB)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'File uploaded',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { file: { $ref: '#/components/schemas/UploadedFileDTO' } },
                },
              },
            },
          },
          '400': { description: 'Invalid file type or exceeds 10 MB' },
        },
      },
    },
  },
} as const;
