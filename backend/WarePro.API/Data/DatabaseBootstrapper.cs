using Microsoft.EntityFrameworkCore;

namespace WarePro.API.Data;

public static class DatabaseBootstrapper
{
    public static void EnsureSchema(AppDbContext db)
    {
        db.Database.ExecuteSqlRaw(@"
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL AND COL_LENGTH('dbo.Users', 'ScreenAccess') IS NULL
BEGIN
    ALTER TABLE dbo.Users ADD ScreenAccess NVARCHAR(400) NULL;
END");
    }
}