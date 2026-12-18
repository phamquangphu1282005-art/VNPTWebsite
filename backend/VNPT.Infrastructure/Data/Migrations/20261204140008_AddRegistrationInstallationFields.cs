using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VNPT.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddRegistrationInstallationFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AssignedEmployeeId",
                table: "RegistrationRequests",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "AssignedTechnicianId",
                table: "RegistrationRequests",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FailureReason",
                table: "RegistrationRequests",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "InstallationResult",
                table: "RegistrationRequests",
                type: "nvarchar(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "InstallationStatus",
                table: "RegistrationRequests",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "NotScheduled");

            migrationBuilder.AddColumn<DateTime>(
                name: "ScheduledAt",
                table: "RegistrationRequests",
                type: "datetime2",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_RegistrationRequests_AssignedEmployeeId",
                table: "RegistrationRequests",
                column: "AssignedEmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_RegistrationRequests_AssignedTechnicianId",
                table: "RegistrationRequests",
                column: "AssignedTechnicianId");

            migrationBuilder.AddForeignKey(
                name: "FK_RegistrationRequests_Employees_AssignedEmployeeId",
                table: "RegistrationRequests",
                column: "AssignedEmployeeId",
                principalTable: "Employees",
                principalColumn: "EmployeeId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_RegistrationRequests_Employees_AssignedTechnicianId",
                table: "RegistrationRequests",
                column: "AssignedTechnicianId",
                principalTable: "Employees",
                principalColumn: "EmployeeId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_RegistrationRequests_Employees_AssignedEmployeeId",
                table: "RegistrationRequests");

            migrationBuilder.DropForeignKey(
                name: "FK_RegistrationRequests_Employees_AssignedTechnicianId",
                table: "RegistrationRequests");

            migrationBuilder.DropIndex(
                name: "IX_RegistrationRequests_AssignedEmployeeId",
                table: "RegistrationRequests");

            migrationBuilder.DropIndex(
                name: "IX_RegistrationRequests_AssignedTechnicianId",
                table: "RegistrationRequests");

            migrationBuilder.DropColumn(
                name: "AssignedEmployeeId",
                table: "RegistrationRequests");

            migrationBuilder.DropColumn(
                name: "AssignedTechnicianId",
                table: "RegistrationRequests");

            migrationBuilder.DropColumn(
                name: "FailureReason",
                table: "RegistrationRequests");

            migrationBuilder.DropColumn(
                name: "InstallationResult",
                table: "RegistrationRequests");

            migrationBuilder.DropColumn(
                name: "InstallationStatus",
                table: "RegistrationRequests");

            migrationBuilder.DropColumn(
                name: "ScheduledAt",
                table: "RegistrationRequests");
        }
    }
}
