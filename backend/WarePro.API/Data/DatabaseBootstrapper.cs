namespace WarePro.API.Data;

public static class DatabaseBootstrapper
{
    public static void EnsureSchema(AppDbContext db)
    {
        // ScreenAccess is now part of the User model — no manual patching needed.
    }
}