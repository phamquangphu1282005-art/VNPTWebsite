using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VNPT.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddPostApprovalWorkflow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ApprovalStatus",
                table: "Posts",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "Draft");

            migrationBuilder.AddColumn<int>(
                name: "LastEditedByStaffAccountId",
                table: "Posts",
                type: "int",
                nullable: true);
            // Giữ nguyên trạng thái các bài viết đã xuất bản trước đây.
            migrationBuilder.Sql("""
    UPDATE Posts
    SET ApprovalStatus = CASE
        WHEN IsPublished = 1 THEN N'Published'
        ELSE N'Draft'
    END;
    """);
            migrationBuilder.AddColumn<int>(
                name: "PublishedByStaffAccountId",
                table: "Posts",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewNote",
                table: "Posts",
                type: "nvarchar(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ReviewedAt",
                table: "Posts",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ReviewedByStaffAccountId",
                table: "Posts",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SubmittedAt",
                table: "Posts",
                type: "datetime2",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "PostHistories",
                columns: table => new
                {
                    PostHistoryId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PostId = table.Column<int>(type: "int", nullable: false),
                    StaffAccountId = table.Column<int>(type: "int", nullable: false),
                    Action = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    OldStatus = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    NewStatus = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PostHistories", x => x.PostHistoryId);
                    table.ForeignKey(
                        name: "FK_PostHistories_Posts_PostId",
                        column: x => x.PostId,
                        principalTable: "Posts",
                        principalColumn: "PostId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_PostHistories_StaffAccounts_StaffAccountId",
                        column: x => x.StaffAccountId,
                        principalTable: "StaffAccounts",
                        principalColumn: "StaffAccountId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Posts_ApprovalStatus",
                table: "Posts",
                column: "ApprovalStatus");

            migrationBuilder.CreateIndex(
                name: "IX_Posts_LastEditedByStaffAccountId",
                table: "Posts",
                column: "LastEditedByStaffAccountId");

            migrationBuilder.CreateIndex(
                name: "IX_Posts_PublishedByStaffAccountId",
                table: "Posts",
                column: "PublishedByStaffAccountId");

            migrationBuilder.CreateIndex(
                name: "IX_Posts_ReviewedByStaffAccountId",
                table: "Posts",
                column: "ReviewedByStaffAccountId");

            migrationBuilder.CreateIndex(
                name: "IX_PostHistories_PostId_CreatedAt",
                table: "PostHistories",
                columns: new[] { "PostId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_PostHistories_StaffAccountId",
                table: "PostHistories",
                column: "StaffAccountId");

            migrationBuilder.AddForeignKey(
                name: "FK_Posts_StaffAccounts_LastEditedByStaffAccountId",
                table: "Posts",
                column: "LastEditedByStaffAccountId",
                principalTable: "StaffAccounts",
                principalColumn: "StaffAccountId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Posts_StaffAccounts_PublishedByStaffAccountId",
                table: "Posts",
                column: "PublishedByStaffAccountId",
                principalTable: "StaffAccounts",
                principalColumn: "StaffAccountId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Posts_StaffAccounts_ReviewedByStaffAccountId",
                table: "Posts",
                column: "ReviewedByStaffAccountId",
                principalTable: "StaffAccounts",
                principalColumn: "StaffAccountId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Posts_StaffAccounts_LastEditedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropForeignKey(
                name: "FK_Posts_StaffAccounts_PublishedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropForeignKey(
                name: "FK_Posts_StaffAccounts_ReviewedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropTable(
                name: "PostHistories");

            migrationBuilder.DropIndex(
                name: "IX_Posts_ApprovalStatus",
                table: "Posts");

            migrationBuilder.DropIndex(
                name: "IX_Posts_LastEditedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropIndex(
                name: "IX_Posts_PublishedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropIndex(
                name: "IX_Posts_ReviewedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "ApprovalStatus",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "LastEditedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "PublishedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "ReviewNote",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "ReviewedAt",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "ReviewedByStaffAccountId",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "SubmittedAt",
                table: "Posts");
        }
    }
}
