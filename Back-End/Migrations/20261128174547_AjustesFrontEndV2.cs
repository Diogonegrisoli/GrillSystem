using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GrillSystem.Migrations
{
    /// <inheritdoc />
    public partial class AjustesFrontEndV2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_ProdutosOrdensProducao_OrdemProducaoId",
                table: "ProdutosOrdensProducao");

            migrationBuilder.AddColumn<int>(
                name: "Quantidade",
                table: "ProdutosOrdensProducao",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<int>(
                name: "CategoriaFinanceiraId",
                table: "ContasPagar",
                type: "int",
                nullable: true);

            migrationBuilder.Sql("""
                INSERT INTO CategoriasFinanceiras (Nome, Tipo)
                SELECT 'Aquisição de estoque', 1
                WHERE NOT EXISTS (
                    SELECT 1 FROM CategoriasFinanceiras
                    WHERE Nome = 'Aquisição de estoque' AND Tipo = 1);
                UPDATE ContasPagar
                SET CategoriaFinanceiraId = (
                    SELECT Id FROM CategoriasFinanceiras
                    WHERE Nome = 'Aquisição de estoque' AND Tipo = 1
                    ORDER BY Id LIMIT 1)
                WHERE CategoriaFinanceiraId IS NULL;
                """);

            migrationBuilder.AlterColumn<int>(
                name: "CategoriaFinanceiraId",
                table: "ContasPagar",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_ContasPagar_CategoriaFinanceiraId",
                table: "ContasPagar",
                column: "CategoriaFinanceiraId");

            migrationBuilder.AddForeignKey(
                name: "FK_ContasPagar_CategoriasFinanceiras_CategoriaFinanceiraId",
                table: "ContasPagar",
                column: "CategoriaFinanceiraId",
                principalTable: "CategoriasFinanceiras",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ContasPagar_CategoriasFinanceiras_CategoriaFinanceiraId",
                table: "ContasPagar");

            migrationBuilder.DropIndex(
                name: "IX_ContasPagar_CategoriaFinanceiraId",
                table: "ContasPagar");

            migrationBuilder.DropColumn(
                name: "Quantidade",
                table: "ProdutosOrdensProducao");

            migrationBuilder.DropColumn(
                name: "CategoriaFinanceiraId",
                table: "ContasPagar");

            migrationBuilder.CreateIndex(
                name: "IX_ProdutosOrdensProducao_OrdemProducaoId",
                table: "ProdutosOrdensProducao",
                column: "OrdemProducaoId",
                unique: true);
        }
    }
}
