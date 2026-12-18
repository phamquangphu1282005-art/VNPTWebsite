using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VNPT.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddServicePackageThumbnail : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ThumbnailUrl",
                table: "ServicePackages",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ThumbnailUrl",
                table: "ServicePackages");
        }
    }
}
