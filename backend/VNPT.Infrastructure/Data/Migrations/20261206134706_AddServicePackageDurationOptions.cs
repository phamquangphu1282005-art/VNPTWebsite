using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VNPT.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddServicePackageDurationOptions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "DurationMonths",
                table: "RegistrationRequests",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "PackagePriceSnapshot",
                table: "RegistrationRequests",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ServicePackageDurationOptions",
                columns: table => new
                {
                    ServicePackageDurationOptionId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ServicePackageId = table.Column<int>(type: "int", nullable: false),
                    DurationMonths = table.Column<int>(type: "int", nullable: false),
                    Price = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServicePackageDurationOptions", x => x.ServicePackageDurationOptionId);
                    table.ForeignKey(
                        name: "FK_ServicePackageDurationOptions_ServicePackages_ServicePackageId",
                        column: x => x.ServicePackageId,
                        principalTable: "ServicePackages",
                        principalColumn: "ServicePackageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ServicePackageDurationOptions_ServicePackageId_DurationMonths",
                table: "ServicePackageDurationOptions",
                columns: new[] { "ServicePackageId", "DurationMonths" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ServicePackageDurationOptions");

            migrationBuilder.DropColumn(
                name: "DurationMonths",
                table: "RegistrationRequests");

            migrationBuilder.DropColumn(
                name: "PackagePriceSnapshot",
                table: "RegistrationRequests");
        }
    }
}
