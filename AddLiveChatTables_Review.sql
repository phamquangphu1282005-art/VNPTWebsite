BEGIN TRANSACTION;
CREATE TABLE [ChatConversations] (
    [ConversationId] uniqueidentifier NOT NULL,
    [VisitorTokenHash] nvarchar(64) NOT NULL,
    [Status] nvarchar(20) NOT NULL DEFAULT N'Waiting',
    [AssignedStaffAccountId] int NULL,
    [CreatedAt] datetime2 NOT NULL,
    [LastMessageAt] datetime2 NOT NULL,
    [ClosedAt] datetime2 NULL,
    CONSTRAINT [PK_ChatConversations] PRIMARY KEY ([ConversationId]),
    CONSTRAINT [FK_ChatConversations_StaffAccounts_AssignedStaffAccountId] FOREIGN KEY ([AssignedStaffAccountId]) REFERENCES [StaffAccounts] ([StaffAccountId]) ON DELETE NO ACTION
);

CREATE TABLE [ChatMessages] (
    [ChatMessageId] bigint NOT NULL IDENTITY,
    [ConversationId] uniqueidentifier NOT NULL,
    [SenderType] nvarchar(20) NOT NULL,
    [StaffAccountId] int NULL,
    [Content] nvarchar(4000) NOT NULL,
    [SentAt] datetime2 NOT NULL,
    [IsRead] bit NOT NULL,
    [ReadAt] datetime2 NULL,
    CONSTRAINT [PK_ChatMessages] PRIMARY KEY ([ChatMessageId]),
    CONSTRAINT [FK_ChatMessages_ChatConversations_ConversationId] FOREIGN KEY ([ConversationId]) REFERENCES [ChatConversations] ([ConversationId]) ON DELETE CASCADE,
    CONSTRAINT [FK_ChatMessages_StaffAccounts_StaffAccountId] FOREIGN KEY ([StaffAccountId]) REFERENCES [StaffAccounts] ([StaffAccountId]) ON DELETE NO ACTION
);

CREATE INDEX [IX_ChatConversations_AssignedStaffAccountId] ON [ChatConversations] ([AssignedStaffAccountId]);

CREATE INDEX [IX_ChatConversations_Status_LastMessageAt] ON [ChatConversations] ([Status], [LastMessageAt]);

CREATE INDEX [IX_ChatConversations_VisitorTokenHash] ON [ChatConversations] ([VisitorTokenHash]);

CREATE INDEX [IX_ChatMessages_ConversationId_SentAt] ON [ChatMessages] ([ConversationId], [SentAt]);

CREATE INDEX [IX_ChatMessages_StaffAccountId] ON [ChatMessages] ([StaffAccountId]);

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261206024317_AddLiveChatTables', N'10.0.11');

COMMIT;
GO

