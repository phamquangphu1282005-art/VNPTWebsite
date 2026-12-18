using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VNPT.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddChatConsultationState : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ServiceCategory",
                table: "Services",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "CoverageNotes",
                table: "ServicePackages",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "DataAllowance",
                table: "ServicePackages",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DataAllowancePeriod",
                table: "ServicePackages",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DataAllowanceUnit",
                table: "ServicePackages",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EligibleSubscribers",
                table: "ServicePackages",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "InstallationFee",
                table: "ServicePackages",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OffNetMinutes",
                table: "ServicePackages",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OnNetMinutes",
                table: "ServicePackages",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OtherBenefits",
                table: "ServicePackages",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RegistrationConditions",
                table: "ServicePackages",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "RouterIncluded",
                table: "ServicePackages",
                type: "bit",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SimType",
                table: "ServicePackages",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SmsCount",
                table: "ServicePackages",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TargetCustomer",
                table: "ServicePackages",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "ChatConversations",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Bot",
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldMaxLength: 20,
                oldDefaultValue: "Waiting");

            migrationBuilder.AddColumn<string>(
                name: "ConsultationStage",
                table: "ChatConversations",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "New");

            migrationBuilder.AddColumn<DateTime>(
                name: "LastRecommendedAt",
                table: "ChatConversations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "PhoneProvidedAt",
                table: "ChatConversations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RecommendationCount",
                table: "ChatConversations",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ServiceCategory",
                table: "Services");

            migrationBuilder.DropColumn(
                name: "CoverageNotes",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "DataAllowance",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "DataAllowancePeriod",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "DataAllowanceUnit",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "EligibleSubscribers",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "InstallationFee",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "OffNetMinutes",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "OnNetMinutes",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "OtherBenefits",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "RegistrationConditions",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "RouterIncluded",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "SimType",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "SmsCount",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "TargetCustomer",
                table: "ServicePackages");

            migrationBuilder.DropColumn(
                name: "ConsultationStage",
                table: "ChatConversations");

            migrationBuilder.DropColumn(
                name: "LastRecommendedAt",
                table: "ChatConversations");

            migrationBuilder.DropColumn(
                name: "PhoneProvidedAt",
                table: "ChatConversations");

            migrationBuilder.DropColumn(
                name: "RecommendationCount",
                table: "ChatConversations");

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "ChatConversations",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Waiting",
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldMaxLength: 20,
                oldDefaultValue: "Bot");
        }
    }
}
