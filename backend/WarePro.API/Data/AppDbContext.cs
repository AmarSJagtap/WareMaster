using Microsoft.EntityFrameworkCore;
using WarePro.API.Models;
using WarePro.API.Models.Masters;

namespace WarePro.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Inward> Inwards => Set<Inward>();
    public DbSet<InwardLine> InwardLines => Set<InwardLine>();
    public DbSet<Challan> Challans => Set<Challan>();
    public DbSet<ChallanLine> ChallanLines => Set<ChallanLine>();
    public DbSet<BillingInvoice> BillingInvoices => Set<BillingInvoice>();
    public DbSet<BillingLine> BillingLines => Set<BillingLine>();

    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    // Master tables
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<StorageLocation> StorageLocations => Set<StorageLocation>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<UnitOfMeasure> UnitsOfMeasure => Set<UnitOfMeasure>();
    public DbSet<Warehouse> Warehouses => Set<Warehouse>();
    public DbSet<Carrier> Carriers => Set<Carrier>();
    public DbSet<PackType> PackTypes => Set<PackType>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Inward>()
            .HasMany(i => i.Lines)
            .WithOne()
            .HasForeignKey(l => l.InwardId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Challan>()
            .HasMany(c => c.Lines)
            .WithOne()
            .HasForeignKey(l => l.ChallanId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<BillingInvoice>()
            .HasMany(b => b.Lines)
            .WithOne()
            .HasForeignKey(l => l.BillingInvoiceId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
