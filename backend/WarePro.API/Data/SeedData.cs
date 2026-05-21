using Microsoft.EntityFrameworkCore;
using WarePro.API.Models;
using WarePro.API.Models.Masters;
using WarePro.API.Services;

namespace WarePro.API.Data;

public static class SeedData
{
    public static void Initialize(AppDbContext db)
    {
        if (db.Users.Any()) return;

        // Admin user
        db.Users.Add(
            new User { Username = "admin", PasswordHash = "admin", Role = "admin", ScreenAccess = string.Join(',', UserAccessService.GetDefaultPermissions("admin")) }
        );

        // Suppliers
        db.Suppliers.AddRange(
            new Supplier { Name = "ShanghaiTech Co.", Address = "88 Pudong Ave, Shanghai, China", ContactPerson = "Li Wei", Phone = "+86-21-5555-0101", Email = "li.wei@shanghaitech.cn", GSTIN = "CN8801234567", IsActive = true },
            new Supplier { Name = "Korea Parts Ltd", Address = "12 Gangnam-daero, Seoul, South Korea", ContactPerson = "Park Joon", Phone = "+82-2-5555-0202", Email = "joon@koreaparts.kr", GSTIN = "KR1234567890", IsActive = true },
            new Supplier { Name = "MexiParts SA", Address = "Av. Reforma 500, Mexico City, Mexico", ContactPerson = "Carlos Rivera", Phone = "+52-55-5555-0303", Email = "carlos@mexiparts.mx", GSTIN = "MX9876543210", IsActive = true },
            new Supplier { Name = "EuroComp GmbH", Address = "Industriestr. 42, Munich, Germany", ContactPerson = "Hans Mueller", Phone = "+49-89-5555-0404", Email = "hans@eurocomp.de", GSTIN = "DE812345678", IsActive = true },
            new Supplier { Name = "IndiaLogix Pvt", Address = "Plot 7, MIDC Pune, India", ContactPerson = "Rajesh Sharma", Phone = "+91-20-5555-0505", Email = "rajesh@indialogix.in", GSTIN = "27AABCI1234F1Z5", IsActive = true }
        );

        // Customers
        db.Customers.AddRange(
            new Customer { Name = "TechGadgets USA", Address = "1200 Innovation Dr, San Jose, CA", ContactPerson = "John Miller", Phone = "+1-408-555-0601", Email = "john@techgadgets.com", GSTIN = "US-EIN-12-3456789", IsActive = true },
            new Customer { Name = "HomeGoods Inc", Address = "800 Retail Blvd, Dallas, TX", ContactPerson = "Sarah Johnson", Phone = "+1-214-555-0602", Email = "sarah@homegoods.com", GSTIN = "US-EIN-98-7654321", IsActive = true },
            new Customer { Name = "AutoParts Direct", Address = "3500 Motor Ave, Detroit, MI", ContactPerson = "Mike Thompson", Phone = "+1-313-555-0603", Email = "mike@autopartsdirect.com", GSTIN = "US-EIN-45-6789012", IsActive = true },
            new Customer { Name = "MedSupply Corp", Address = "200 Health Way, Boston, MA", ContactPerson = "Dr. Emily Chen", Phone = "+1-617-555-0604", Email = "emily@medsupply.com", GSTIN = "US-EIN-67-8901234", IsActive = true },
            new Customer { Name = "RetailChain LLC", Address = "900 Commerce St, Chicago, IL", ContactPerson = "David Brown", Phone = "+1-312-555-0605", Email = "david@retailchain.com", GSTIN = "US-EIN-23-4567890", IsActive = true }
        );

        // Categories
        db.Categories.AddRange(
            new Category { Name = "Electronics", IsActive = true },
            new Category { Name = "Auto Parts", IsActive = true },
            new Category { Name = "Medical", IsActive = true },
            new Category { Name = "Industrial", IsActive = true },
            new Category { Name = "Home Goods", IsActive = true },
            new Category { Name = "General", IsActive = true }
        );

        // Storage Locations
        db.StorageLocations.AddRange(
            new StorageLocation { Code = "A-01-01", Description = "Aisle A, Rack 01, Shelf 01", BinCapacity = 500, Warehouse = "Chicago-IL-01", IsActive = true },
            new StorageLocation { Code = "A-01-02", Description = "Aisle A, Rack 01, Shelf 02", BinCapacity = 500, Warehouse = "Chicago-IL-01", IsActive = true },
            new StorageLocation { Code = "A-02-01", Description = "Aisle A, Rack 02, Shelf 01", BinCapacity = 800, Warehouse = "Chicago-IL-01", IsActive = true },
            new StorageLocation { Code = "B-01-01", Description = "Aisle B, Rack 01, Shelf 01", BinCapacity = 1000, Warehouse = "Chicago-IL-01", IsActive = true },
            new StorageLocation { Code = "B-02-02", Description = "Aisle B, Rack 02, Shelf 02", BinCapacity = 1000, Warehouse = "Chicago-IL-01", IsActive = true },
            new StorageLocation { Code = "C-01-01", Description = "Aisle C, Rack 01, Shelf 01", BinCapacity = 1500, Warehouse = "Dallas-TX-02", IsActive = true },
            new StorageLocation { Code = "C-03-02", Description = "Aisle C, Rack 03, Shelf 02", BinCapacity = 2000, Warehouse = "Dallas-TX-02", IsActive = true },
            new StorageLocation { Code = "D-01-01", Description = "Aisle D, Rack 01, Shelf 01", BinCapacity = 750, Warehouse = "Dallas-TX-02", IsActive = true }
        );

        // Pack Types
        db.PackTypes.AddRange(
            new PackType { Name = "Carton Box", IsActive = true },
            new PackType { Name = "Wooden Crate", IsActive = true },
            new PackType { Name = "Pallet", IsActive = true },
            new PackType { Name = "Drum", IsActive = true },
            new PackType { Name = "Bundle", IsActive = true },
            new PackType { Name = "Blister Pack", IsActive = true }
        );

        // Carriers
        db.Carriers.AddRange(
            new Carrier { Name = "UPS", ContactPerson = "Regional Dispatch", Phone = "+1-800-742-5877", IsActive = true },
            new Carrier { Name = "FedEx", ContactPerson = "Freight Services", Phone = "+1-800-463-3339", IsActive = true },
            new Carrier { Name = "DHL Express", ContactPerson = "Int'l Logistics", Phone = "+1-800-225-5345", IsActive = true },
            new Carrier { Name = "Maersk Line", ContactPerson = "Ocean Freight Desk", Phone = "+1-800-321-8807", IsActive = true },
            new Carrier { Name = "Local Transport Co.", ContactPerson = "Dispatch Office", Phone = "+1-555-987-6543", IsActive = true }
        );

        // Warehouses
        db.Warehouses.AddRange(
            new Warehouse { Name = "Chicago-IL-01", Address = "4500 Industrial Pkwy, Chicago, IL 60632", IsActive = true },
            new Warehouse { Name = "Dallas-TX-02", Address = "2200 Logistics Dr, Dallas, TX 75201", IsActive = true }
        );

        // Units of Measure
        db.UnitsOfMeasure.AddRange(
            new UnitOfMeasure { Name = "Pieces", Symbol = "pcs", IsActive = true },
            new UnitOfMeasure { Name = "Kilograms", Symbol = "kg", IsActive = true },
            new UnitOfMeasure { Name = "Liters", Symbol = "L", IsActive = true },
            new UnitOfMeasure { Name = "Meters", Symbol = "m", IsActive = true },
            new UnitOfMeasure { Name = "Sets", Symbol = "set", IsActive = true }
        );

        db.SaveChanges();
    }
}
