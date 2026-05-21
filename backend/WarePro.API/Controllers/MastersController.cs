using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WarePro.API.Data;
using WarePro.API.Models.Masters;
using WarePro.API.Services;

namespace WarePro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MastersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly StockService _stock;
    private readonly UserAccessService _access;
    private readonly AuditService _audit;

    public MastersController(AppDbContext db, StockService stock, UserAccessService access, AuditService audit)
    {
        _db = db;
        _stock = stock;
        _access = access;
        _audit = audit;
    }

    [HttpGet("parts")]
    public IActionResult Parts()
    {
        if (!_access.HasScreenAccess(User, "masters"))
            return Forbid();

        var stock = _stock.BuildStock();
        var parts = stock.GroupBy(s => s.PartCode).Select(g => new
        {
            PartCode = g.Key,
            Description = g.First().Description,
            Category = g.First().Category ?? "General",
            PrimarySupplier = g.First().Supplier,
            LinkedCustomer = g.First().Customer ?? "General",
            InStock = g.Sum(x => x.Qty)
        });
        return Ok(parts);
    }

    // ── Suppliers ──
    [HttpGet("suppliers")]
    public IActionResult Suppliers()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.Suppliers.OrderBy(s => s.Name).ToList());
    }

    [HttpPost("suppliers")]
    public IActionResult CreateSupplier([FromBody] Supplier supplier)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.Suppliers.Add(supplier);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create Supplier", supplier.Name);
        return Ok(supplier);
    }

    [HttpPut("suppliers/{id}")]
    public IActionResult UpdateSupplier(int id, [FromBody] Supplier supplier)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Suppliers.Find(id);
        if (existing == null) return NotFound();
        existing.Name = supplier.Name;
        existing.Address = supplier.Address;
        existing.ContactPerson = supplier.ContactPerson;
        existing.Phone = supplier.Phone;
        existing.Email = supplier.Email;
        existing.GSTIN = supplier.GSTIN;
        existing.IsActive = supplier.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update Supplier", existing.Name);
        return Ok(existing);
    }

    [HttpDelete("suppliers/{id}")]
    public IActionResult DeleteSupplier(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Suppliers.Find(id);
        if (existing == null) return NotFound();
        // Check if supplier is referenced by any inward
        if (_db.Inwards.Any(i => i.Supplier == existing.Name))
        {
            existing.IsActive = false;
            _db.SaveChanges();
            _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Deactivate Supplier", existing.Name);
            return Ok(new { message = $"Supplier '{existing.Name}' deactivated (referenced by inward records)" });
        }
        _db.Suppliers.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete Supplier", existing.Name);
        return Ok();
    }

    // ── Customers ──
    [HttpGet("customers")]
    public IActionResult Customers()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.Customers.OrderBy(c => c.Name).ToList());
    }

    [HttpPost("customers")]
    public IActionResult CreateCustomer([FromBody] Customer customer)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.Customers.Add(customer);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create Customer", customer.Name);
        return Ok(customer);
    }

    [HttpPut("customers/{id}")]
    public IActionResult UpdateCustomer(int id, [FromBody] Customer customer)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Customers.Find(id);
        if (existing == null) return NotFound();
        existing.Name = customer.Name;
        existing.Address = customer.Address;
        existing.ContactPerson = customer.ContactPerson;
        existing.Phone = customer.Phone;
        existing.Email = customer.Email;
        existing.GSTIN = customer.GSTIN;
        existing.IsActive = customer.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update Customer", existing.Name);
        return Ok(existing);
    }

    [HttpDelete("customers/{id}")]
    public IActionResult DeleteCustomer(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Customers.Find(id);
        if (existing == null) return NotFound();
        // Check if customer is referenced by any challan or inward
        if (_db.Challans.Any(c => c.Customer == existing.Name) || _db.Inwards.Any(i => i.Customer == existing.Name))
        {
            existing.IsActive = false;
            _db.SaveChanges();
            _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Deactivate Customer", existing.Name);
            return Ok(new { message = $"Customer '{existing.Name}' deactivated (referenced by records)" });
        }
        _db.Customers.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete Customer", existing.Name);
        return Ok();
    }

    // ── Storage Locations ──
    [HttpGet("locations")]
    public IActionResult Locations()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.StorageLocations.OrderBy(l => l.Code).ToList());
    }

    [HttpPost("locations")]
    public IActionResult CreateLocation([FromBody] StorageLocation loc)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.StorageLocations.Add(loc);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create Location", loc.Code);
        return Ok(loc);
    }

    [HttpPut("locations/{id}")]
    public IActionResult UpdateLocation(int id, [FromBody] StorageLocation loc)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.StorageLocations.Find(id);
        if (existing == null) return NotFound();
        existing.Code = loc.Code;
        existing.Description = loc.Description;
        existing.BinCapacity = loc.BinCapacity;
        existing.Warehouse = loc.Warehouse;
        existing.IsActive = loc.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update Location", existing.Code);
        return Ok(existing);
    }

    [HttpDelete("locations/{id}")]
    public IActionResult DeleteLocation(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.StorageLocations.Find(id);
        if (existing == null) return NotFound();
        // Check if location is referenced by any inward lines
        if (_db.InwardLines.Any(l => l.Location == existing.Code))
        {
            existing.IsActive = false;
            _db.SaveChanges();
            _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Deactivate Location", existing.Code);
            return Ok(new { message = $"Location '{existing.Code}' deactivated (referenced by stock records)" });
        }
        _db.StorageLocations.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete Location", existing.Code);
        return Ok();
    }

    // ── Categories ──
    [HttpGet("categories")]
    public IActionResult Categories()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.Categories.OrderBy(c => c.Name).ToList());
    }

    [HttpPost("categories")]
    public IActionResult CreateCategory([FromBody] Category cat)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.Categories.Add(cat);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create Category", cat.Name);
        return Ok(cat);
    }

    [HttpPut("categories/{id}")]
    public IActionResult UpdateCategory(int id, [FromBody] Category cat)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Categories.Find(id);
        if (existing == null) return NotFound();
        existing.Name = cat.Name;
        existing.IsActive = cat.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update Category", existing.Name);
        return Ok(existing);
    }

    [HttpDelete("categories/{id}")]
    public IActionResult DeleteCategory(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Categories.Find(id);
        if (existing == null) return NotFound();
        _db.Categories.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete Category", existing.Name);
        return Ok();
    }

    // ── Carriers ──
    [HttpGet("carriers")]
    public IActionResult Carriers()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.Carriers.OrderBy(c => c.Name).ToList());
    }

    [HttpPost("carriers")]
    public IActionResult CreateCarrier([FromBody] Carrier carrier)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.Carriers.Add(carrier);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create Carrier", carrier.Name);
        return Ok(carrier);
    }

    [HttpPut("carriers/{id}")]
    public IActionResult UpdateCarrier(int id, [FromBody] Carrier carrier)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Carriers.Find(id);
        if (existing == null) return NotFound();
        existing.Name = carrier.Name;
        existing.ContactPerson = carrier.ContactPerson;
        existing.Phone = carrier.Phone;
        existing.IsActive = carrier.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update Carrier", existing.Name);
        return Ok(existing);
    }

    [HttpDelete("carriers/{id}")]
    public IActionResult DeleteCarrier(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Carriers.Find(id);
        if (existing == null) return NotFound();
        _db.Carriers.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete Carrier", existing.Name);
        return Ok();
    }

    // ── Warehouses ──
    [HttpGet("warehouses")]
    public IActionResult Warehouses()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.Warehouses.OrderBy(w => w.Name).ToList());
    }

    [HttpPost("warehouses")]
    public IActionResult CreateWarehouse([FromBody] Warehouse wh)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.Warehouses.Add(wh);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create Warehouse", wh.Name);
        return Ok(wh);
    }

    [HttpPut("warehouses/{id}")]
    public IActionResult UpdateWarehouse(int id, [FromBody] Warehouse wh)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Warehouses.Find(id);
        if (existing == null) return NotFound();
        existing.Name = wh.Name;
        existing.Address = wh.Address;
        existing.IsActive = wh.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update Warehouse", existing.Name);
        return Ok(existing);
    }

    [HttpDelete("warehouses/{id}")]
    public IActionResult DeleteWarehouse(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Warehouses.Find(id);
        if (existing == null) return NotFound();
        _db.Warehouses.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete Warehouse", existing.Name);
        return Ok();
    }

    // ── Pack Types ──
    [HttpGet("packtypes")]
    public IActionResult PackTypes()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.PackTypes.OrderBy(p => p.Name).ToList());
    }

    [HttpPost("packtypes")]
    public IActionResult CreatePackType([FromBody] PackType pt)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.PackTypes.Add(pt);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create PackType", pt.Name);
        return Ok(pt);
    }

    [HttpPut("packtypes/{id}")]
    public IActionResult UpdatePackType(int id, [FromBody] PackType pt)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.PackTypes.Find(id);
        if (existing == null) return NotFound();
        existing.Name = pt.Name;
        existing.IsActive = pt.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update PackType", existing.Name);
        return Ok(existing);
    }

    [HttpDelete("packtypes/{id}")]
    public IActionResult DeletePackType(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.PackTypes.Find(id);
        if (existing == null) return NotFound();
        _db.PackTypes.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete PackType", existing.Name);
        return Ok();
    }

    // ── Units of Measure ──
    [HttpGet("units")]
    public IActionResult Units()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.UnitsOfMeasure.OrderBy(u => u.Name).ToList());
    }

    [HttpPost("units")]
    public IActionResult CreateUnit([FromBody] UnitOfMeasure unit)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.UnitsOfMeasure.Add(unit);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create Unit", unit.Name);
        return Ok(unit);
    }

    [HttpPut("units/{id}")]
    public IActionResult UpdateUnit(int id, [FromBody] UnitOfMeasure unit)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.UnitsOfMeasure.Find(id);
        if (existing == null) return NotFound();
        existing.Name = unit.Name;
        existing.Symbol = unit.Symbol;
        existing.IsActive = unit.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update Unit", existing.Name);
        return Ok(existing);
    }

    [HttpDelete("units/{id}")]
    public IActionResult DeleteUnit(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.UnitsOfMeasure.Find(id);
        if (existing == null) return NotFound();
        _db.UnitsOfMeasure.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete Unit", existing.Name);
        return Ok();
    }

    // ── Products (Parts) ──
    [HttpGet("products")]
    public IActionResult Products()
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        return Ok(_db.Products.Include(p => p.Category).Include(p => p.Unit).OrderBy(p => p.PartCode).ToList());
    }

    [HttpPost("products")]
    public IActionResult CreateProduct([FromBody] Product product)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        _db.Products.Add(product);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Create Product", product.PartCode);
        return Ok(product);
    }

    [HttpPut("products/{id}")]
    public IActionResult UpdateProduct(int id, [FromBody] Product product)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Products.Find(id);
        if (existing == null) return NotFound();
        existing.PartCode = product.PartCode;
        existing.Description = product.Description;
        existing.CategoryId = product.CategoryId;
        existing.UnitId = product.UnitId;
        existing.IsActive = product.IsActive;
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Update Product", existing.PartCode);
        return Ok(existing);
    }

    [HttpDelete("products/{id}")]
    public IActionResult DeleteProduct(int id)
    {
        if (!_access.HasScreenAccess(User, "masters")) return Forbid();
        var existing = _db.Products.Find(id);
        if (existing == null) return NotFound();
        _db.Products.Remove(existing);
        _db.SaveChanges();
        _audit.Log(_access.GetCurrentUser(User)?.Username ?? "", "Delete Product", existing.PartCode);
        return Ok();
    }
}
