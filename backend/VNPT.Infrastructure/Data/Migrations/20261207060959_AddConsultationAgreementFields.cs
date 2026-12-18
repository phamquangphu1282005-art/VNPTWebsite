using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VNPT.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddConsultationAgreementFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "AgreedAt",
                table: "ConsultationRequests",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "AgreedByName",
                table: "ConsultationRequests",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "FinalDurationMonths",
                table: "ConsultationRequests",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "FinalServicePackageId",
                table: "ConsultationRequests",
                type: "int",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AgreedAt",
                table: "ConsultationRequests");

            migrationBuilder.DropColumn(
                name: "AgreedByName",
                table: "ConsultationRequests");

            migrationBuilder.DropColumn(
                name: "FinalDurationMonths",
                table: "ConsultationRequests");

            migrationBuilder.DropColumn(
                name: "FinalServicePackageId",
                table: "ConsultationRequests");
        }
    }
}
