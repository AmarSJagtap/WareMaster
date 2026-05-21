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

        db.Database.ExecuteSqlRaw(@"
IF OBJECT_ID(N'dbo.StorageLocations', N'U') IS NOT NULL AND COL_LENGTH('dbo.StorageLocations', 'Warehouse') IS NULL
BEGIN
    ALTER TABLE dbo.StorageLocations ADD Warehouse NVARCHAR(100) NOT NULL DEFAULT 'Chicago-IL-01';
END");
    }
}