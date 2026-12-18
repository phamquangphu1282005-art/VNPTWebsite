IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
CREATE TABLE [Customers] (
    [CustomerId] int NOT NULL IDENTITY,
    [CustomerCode] nvarchar(30) NOT NULL,
    [FullName] nvarchar(150) NOT NULL,
    [PhoneNumber] nvarchar(20) NOT NULL,
    [Email] nvarchar(150) NULL,
    [IdentityNumber] nvarchar(30) NULL,
    [Address] nvarchar(300) NULL,
    [Province] nvarchar(100) NULL,
    [District] nvarchar(100) NULL,
    [Ward] nvarchar(100) NULL,
    [IsActive] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    CONSTRAINT [PK_Customers] PRIMARY KEY ([CustomerId])
);

CREATE TABLE [Roles] (
    [RoleId] int NOT NULL IDENTITY,
    [RoleCode] nvarchar(50) NOT NULL,
    [RoleName] nvarchar(100) NOT NULL,
    [Description] nvarchar(500) NULL,
    [IsActive] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Roles] PRIMARY KEY ([RoleId])
);

CREATE TABLE [Services] (
    [ServiceId] int NOT NULL IDENTITY,
    [ServiceCode] nvarchar(50) NOT NULL,
    [ServiceName] nvarchar(200) NOT NULL,
    [Slug] nvarchar(200) NOT NULL,
    [ShortDescription] nvarchar(500) NULL,
    [Description] nvarchar(4000) NULL,
    [ThumbnailUrl] nvarchar(500) NULL,
    [IsActive] bit NOT NULL,
    [DisplayOrder] int NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    CONSTRAINT [PK_Services] PRIMARY KEY ([ServiceId])
);

CREATE TABLE [CustomerAccounts] (
    [CustomerAccountId] int NOT NULL IDENTITY,
    [Username] nvarchar(100) NOT NULL,
    [PasswordHash] nvarchar(500) NOT NULL,
    [CustomerId] int NOT NULL,
    [IsActive] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    [LastLoginAt] datetime2 NULL,
    CONSTRAINT [PK_CustomerAccounts] PRIMARY KEY ([CustomerAccountId]),
    CONSTRAINT [FK_CustomerAccounts_Customers_CustomerId] FOREIGN KEY ([CustomerId]) REFERENCES [Customers] ([CustomerId]) ON DELETE CASCADE
);

CREATE TABLE [StaffAccounts] (
    [StaffAccountId] int NOT NULL IDENTITY,
    [Username] nvarchar(100) NOT NULL,
    [PasswordHash] nvarchar(500) NOT NULL,
    [FullName] nvarchar(150) NOT NULL,
    [Email] nvarchar(150) NOT NULL,
    [PhoneNumber] nvarchar(20) NOT NULL,
    [RoleId] int NOT NULL,
    [IsActive] bit NOT NULL,
    [MustChangePassword] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    [LastLoginAt] datetime2 NULL,
    CONSTRAINT [PK_StaffAccounts] PRIMARY KEY ([StaffAccountId]),
    CONSTRAINT [FK_StaffAccounts_Roles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [Roles] ([RoleId]) ON DELETE NO ACTION
);

CREATE TABLE [ServicePackages] (
    [ServicePackageId] int NOT NULL IDENTITY,
    [ServiceId] int NOT NULL,
    [PackageCode] nvarchar(50) NOT NULL,
    [PackageName] nvarchar(200) NOT NULL,
    [Description] nvarchar(2000) NULL,
    [Price] decimal(18,2) NOT NULL,
    [BillingCycle] nvarchar(30) NOT NULL,
    [SpeedDescription] nvarchar(200) NULL,
    [ContractDurationMonths] int NULL,
    [IsActive] bit NOT NULL,
    [DisplayOrder] int NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    CONSTRAINT [PK_ServicePackages] PRIMARY KEY ([ServicePackageId]),
    CONSTRAINT [FK_ServicePackages_Services_ServiceId] FOREIGN KEY ([ServiceId]) REFERENCES [Services] ([ServiceId]) ON DELETE NO ACTION
);

CREATE TABLE [Employees] (
    [EmployeeId] int NOT NULL IDENTITY,
    [EmployeeCode] nvarchar(30) NOT NULL,
    [FullName] nvarchar(150) NOT NULL,
    [Email] nvarchar(150) NULL,
    [PhoneNumber] nvarchar(20) NULL,
    [Address] nvarchar(300) NULL,
    [HireDate] datetime2 NOT NULL,
    [IsActive] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    [StaffAccountId] int NOT NULL,
    CONSTRAINT [PK_Employees] PRIMARY KEY ([EmployeeId]),
    CONSTRAINT [FK_Employees_StaffAccounts_StaffAccountId] FOREIGN KEY ([StaffAccountId]) REFERENCES [StaffAccounts] ([StaffAccountId]) ON DELETE CASCADE
);

CREATE TABLE [RegistrationRequests] (
    [RegistrationRequestId] int NOT NULL IDENTITY,
    [RequestCode] nvarchar(30) NOT NULL,
    [CustomerId] int NOT NULL,
    [ServiceId] int NOT NULL,
    [ServicePackageId] int NULL,
    [InstallationAddress] nvarchar(500) NULL,
    [CustomerNote] nvarchar(2000) NULL,
    [Status] nvarchar(30) NOT NULL,
    [SubmittedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    CONSTRAINT [PK_RegistrationRequests] PRIMARY KEY ([RegistrationRequestId]),
    CONSTRAINT [FK_RegistrationRequests_Customers_CustomerId] FOREIGN KEY ([CustomerId]) REFERENCES [Customers] ([CustomerId]) ON DELETE NO ACTION,
    CONSTRAINT [FK_RegistrationRequests_ServicePackages_ServicePackageId] FOREIGN KEY ([ServicePackageId]) REFERENCES [ServicePackages] ([ServicePackageId]) ON DELETE NO ACTION,
    CONSTRAINT [FK_RegistrationRequests_Services_ServiceId] FOREIGN KEY ([ServiceId]) REFERENCES [Services] ([ServiceId]) ON DELETE NO ACTION
);

CREATE TABLE [RegistrationHistories] (
    [RegistrationHistoryId] int NOT NULL IDENTITY,
    [RegistrationRequestId] int NOT NULL,
    [PreviousStatus] nvarchar(30) NULL,
    [NewStatus] nvarchar(30) NOT NULL,
    [Note] nvarchar(1000) NULL,
    [ChangedByName] nvarchar(150) NULL,
    [ChangedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_RegistrationHistories] PRIMARY KEY ([RegistrationHistoryId]),
    CONSTRAINT [FK_RegistrationHistories_RegistrationRequests_RegistrationRequestId] FOREIGN KEY ([RegistrationRequestId]) REFERENCES [RegistrationRequests] ([RegistrationRequestId]) ON DELETE CASCADE
);

CREATE UNIQUE INDEX [IX_CustomerAccounts_CustomerId] ON [CustomerAccounts] ([CustomerId]);

CREATE UNIQUE INDEX [IX_CustomerAccounts_Username] ON [CustomerAccounts] ([Username]);

CREATE UNIQUE INDEX [IX_Customers_CustomerCode] ON [Customers] ([CustomerCode]);

CREATE INDEX [IX_Customers_PhoneNumber] ON [Customers] ([PhoneNumber]);

CREATE UNIQUE INDEX [IX_Employees_EmployeeCode] ON [Employees] ([EmployeeCode]);

CREATE UNIQUE INDEX [IX_Employees_StaffAccountId] ON [Employees] ([StaffAccountId]);

CREATE INDEX [IX_RegistrationHistories_RegistrationRequestId] ON [RegistrationHistories] ([RegistrationRequestId]);

CREATE INDEX [IX_RegistrationRequests_CustomerId] ON [RegistrationRequests] ([CustomerId]);

CREATE UNIQUE INDEX [IX_RegistrationRequests_RequestCode] ON [RegistrationRequests] ([RequestCode]);

CREATE INDEX [IX_RegistrationRequests_ServiceId] ON [RegistrationRequests] ([ServiceId]);

CREATE INDEX [IX_RegistrationRequests_ServicePackageId] ON [RegistrationRequests] ([ServicePackageId]);

CREATE UNIQUE INDEX [IX_Roles_RoleCode] ON [Roles] ([RoleCode]);

CREATE UNIQUE INDEX [IX_ServicePackages_PackageCode] ON [ServicePackages] ([PackageCode]);

CREATE INDEX [IX_ServicePackages_ServiceId] ON [ServicePackages] ([ServiceId]);

CREATE UNIQUE INDEX [IX_Services_ServiceCode] ON [Services] ([ServiceCode]);

CREATE UNIQUE INDEX [IX_Services_Slug] ON [Services] ([Slug]);

CREATE INDEX [IX_StaffAccounts_RoleId] ON [StaffAccounts] ([RoleId]);

CREATE UNIQUE INDEX [IX_StaffAccounts_Username] ON [StaffAccounts] ([Username]);

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261201063047_InitialCreate', N'10.0.11');

COMMIT;
GO

BEGIN TRANSACTION;
CREATE TABLE [Locations] (
    [LocationId] int NOT NULL IDENTITY,
    [LocationCode] nvarchar(30) NOT NULL,
    [LocationName] nvarchar(200) NOT NULL,
    [Province] nvarchar(100) NOT NULL,
    [District] nvarchar(100) NULL,
    [Ward] nvarchar(100) NULL,
    [Address] nvarchar(500) NOT NULL,
    [PhoneNumber] nvarchar(20) NULL,
    [Email] nvarchar(150) NULL,
    [OpeningHours] nvarchar(200) NULL,
    [Latitude] decimal(10,7) NULL,
    [Longitude] decimal(10,7) NULL,
    [IsActive] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    CONSTRAINT [PK_Locations] PRIMARY KEY ([LocationId])
);

CREATE UNIQUE INDEX [IX_Locations_LocationCode] ON [Locations] ([LocationCode]);

CREATE INDEX [IX_Locations_Province] ON [Locations] ([Province]);

CREATE INDEX [IX_Locations_Province_District_Ward] ON [Locations] ([Province], [District], [Ward]);

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261202024745_AddLocations', N'10.0.11');

COMMIT;
GO

BEGIN TRANSACTION;
CREATE TABLE [Posts] (
    [PostId] int NOT NULL IDENTITY,
    [Category] nvarchar(20) NOT NULL,
    [Title] nvarchar(250) NOT NULL,
    [Slug] nvarchar(300) NOT NULL,
    [ShortDescription] nvarchar(1000) NULL,
    [Content] nvarchar(max) NOT NULL,
    [ThumbnailUrl] nvarchar(1000) NULL,
    [IsFeatured] bit NOT NULL,
    [IsPublished] bit NOT NULL,
    [IsDeleted] bit NOT NULL,
    [PublishedAt] datetime2 NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    [AuthorStaffAccountId] int NOT NULL,
    CONSTRAINT [PK_Posts] PRIMARY KEY ([PostId]),
    CONSTRAINT [FK_Posts_StaffAccounts_AuthorStaffAccountId] FOREIGN KEY ([AuthorStaffAccountId]) REFERENCES [StaffAccounts] ([StaffAccountId]) ON DELETE NO ACTION
);

CREATE INDEX [IX_Posts_AuthorStaffAccountId] ON [Posts] ([AuthorStaffAccountId]);

CREATE INDEX [IX_Posts_Category_IsPublished_IsDeleted_PublishedAt] ON [Posts] ([Category], [IsPublished], [IsDeleted], [PublishedAt]);

CREATE UNIQUE INDEX [IX_Posts_Slug] ON [Posts] ([Slug]);

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261203170544_AddPosts', N'10.0.11');

COMMIT;
GO

BEGIN TRANSACTION;
ALTER TABLE [RegistrationRequests] ADD [AssignedEmployeeId] int NULL;

ALTER TABLE [RegistrationRequests] ADD [AssignedTechnicianId] int NULL;

ALTER TABLE [RegistrationRequests] ADD [FailureReason] nvarchar(1000) NULL;

ALTER TABLE [RegistrationRequests] ADD [InstallationResult] nvarchar(2000) NULL;

ALTER TABLE [RegistrationRequests] ADD [InstallationStatus] nvarchar(30) NOT NULL DEFAULT N'NotScheduled';

ALTER TABLE [RegistrationRequests] ADD [ScheduledAt] datetime2 NULL;

CREATE INDEX [IX_RegistrationRequests_AssignedEmployeeId] ON [RegistrationRequests] ([AssignedEmployeeId]);

CREATE INDEX [IX_RegistrationRequests_AssignedTechnicianId] ON [RegistrationRequests] ([AssignedTechnicianId]);

ALTER TABLE [RegistrationRequests] ADD CONSTRAINT [FK_RegistrationRequests_Employees_AssignedEmployeeId] FOREIGN KEY ([AssignedEmployeeId]) REFERENCES [Employees] ([EmployeeId]) ON DELETE NO ACTION;

ALTER TABLE [RegistrationRequests] ADD CONSTRAINT [FK_RegistrationRequests_Employees_AssignedTechnicianId] FOREIGN KEY ([AssignedTechnicianId]) REFERENCES [Employees] ([EmployeeId]) ON DELETE NO ACTION;

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261204140008_AddRegistrationInstallationFields', N'10.0.11');

COMMIT;
GO

BEGIN TRANSACTION;
CREATE TABLE [ConsultationRequests] (
    [ConsultationRequestId] int NOT NULL IDENTITY,
    [RequestCode] nvarchar(30) NOT NULL,
    [FullName] nvarchar(150) NOT NULL,
    [PhoneNumber] nvarchar(20) NOT NULL,
    [ServiceId] int NULL,
    [ServicePackageId] int NULL,
    [Status] nvarchar(20) NOT NULL DEFAULT N'New',
    [AdminNote] nvarchar(1000) NULL,
    [SubmittedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    CONSTRAINT [PK_ConsultationRequests] PRIMARY KEY ([ConsultationRequestId])
);

CREATE INDEX [IX_ConsultationRequests_PhoneNumber] ON [ConsultationRequests] ([PhoneNumber]);

CREATE UNIQUE INDEX [IX_ConsultationRequests_RequestCode] ON [ConsultationRequests] ([RequestCode]);

CREATE INDEX [IX_ConsultationRequests_Status_SubmittedAt] ON [ConsultationRequests] ([Status], [SubmittedAt]);

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261204152843_AddConsultationRequests', N'10.0.11');

COMMIT;
GO

BEGIN TRANSACTION;
ALTER TABLE [Posts] ADD [ApprovalStatus] nvarchar(30) NOT NULL DEFAULT N'Draft';

ALTER TABLE [Posts] ADD [LastEditedByStaffAccountId] int NULL;

UPDATE Posts
SET ApprovalStatus = CASE
    WHEN IsPublished = 1 THEN N'Published'
    ELSE N'Draft'
END;

ALTER TABLE [Posts] ADD [PublishedByStaffAccountId] int NULL;

ALTER TABLE [Posts] ADD [ReviewNote] nvarchar(2000) NULL;

ALTER TABLE [Posts] ADD [ReviewedAt] datetime2 NULL;

ALTER TABLE [Posts] ADD [ReviewedByStaffAccountId] int NULL;

ALTER TABLE [Posts] ADD [SubmittedAt] datetime2 NULL;

CREATE TABLE [PostHistories] (
    [PostHistoryId] int NOT NULL IDENTITY,
    [PostId] int NOT NULL,
    [StaffAccountId] int NOT NULL,
    [Action] nvarchar(50) NOT NULL,
    [Description] nvarchar(2000) NULL,
    [OldStatus] nvarchar(30) NULL,
    [NewStatus] nvarchar(30) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_PostHistories] PRIMARY KEY ([PostHistoryId]),
    CONSTRAINT [FK_PostHistories_Posts_PostId] FOREIGN KEY ([PostId]) REFERENCES [Posts] ([PostId]) ON DELETE CASCADE,
    CONSTRAINT [FK_PostHistories_StaffAccounts_StaffAccountId] FOREIGN KEY ([StaffAccountId]) REFERENCES [StaffAccounts] ([StaffAccountId]) ON DELETE NO ACTION
);

CREATE INDEX [IX_Posts_ApprovalStatus] ON [Posts] ([ApprovalStatus]);

CREATE INDEX [IX_Posts_LastEditedByStaffAccountId] ON [Posts] ([LastEditedByStaffAccountId]);

CREATE INDEX [IX_Posts_PublishedByStaffAccountId] ON [Posts] ([PublishedByStaffAccountId]);

CREATE INDEX [IX_Posts_ReviewedByStaffAccountId] ON [Posts] ([ReviewedByStaffAccountId]);

CREATE INDEX [IX_PostHistories_PostId_CreatedAt] ON [PostHistories] ([PostId], [CreatedAt]);

CREATE INDEX [IX_PostHistories_StaffAccountId] ON [PostHistories] ([StaffAccountId]);

ALTER TABLE [Posts] ADD CONSTRAINT [FK_Posts_StaffAccounts_LastEditedByStaffAccountId] FOREIGN KEY ([LastEditedByStaffAccountId]) REFERENCES [StaffAccounts] ([StaffAccountId]) ON DELETE NO ACTION;

ALTER TABLE [Posts] ADD CONSTRAINT [FK_Posts_StaffAccounts_PublishedByStaffAccountId] FOREIGN KEY ([PublishedByStaffAccountId]) REFERENCES [StaffAccounts] ([StaffAccountId]) ON DELETE NO ACTION;

ALTER TABLE [Posts] ADD CONSTRAINT [FK_Posts_StaffAccounts_ReviewedByStaffAccountId] FOREIGN KEY ([ReviewedByStaffAccountId]) REFERENCES [StaffAccounts] ([StaffAccountId]) ON DELETE NO ACTION;

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261205033644_AddPostApprovalWorkflow', N'10.0.11');

COMMIT;
GO

