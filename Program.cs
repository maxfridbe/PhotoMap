using Microsoft.Data.Sqlite;
using Microsoft.AspNetCore.Mvc;
using System.Reflection;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var provider = new Microsoft.AspNetCore.StaticFiles.FileExtensionContentTypeProvider();
provider.Mappings[".mbtiles"] = "application/vnd.mapbox-vector-tile";
provider.Mappings[".pbf"] = "application/x-protobuf";

app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    ContentTypeProvider = provider
});

string mbtilesPath = Path.Combine(app.Environment.ContentRootPath, "map.mbtiles");

// Ensure map file exists (extract from embedded resource if needed)
if (!File.Exists(mbtilesPath))
{
    Console.WriteLine("Extracting embedded map...");
    var assembly = Assembly.GetExecutingAssembly();
    using var resource = assembly.GetManifestResourceStream("PhotoMap.map.mbtiles");
    if (resource != null)
    {
        using var file = new FileStream(mbtilesPath, FileMode.Create, FileAccess.Write);
        resource.CopyTo(file);
    }
}

// Endpoint to serve tiles from MBTiles
app.MapGet("/tiles/{z}/{x}/{y}.pbf", ServeTile);

async Task<IResult> ServeTile(int z, int x, int y, HttpContext context)
{
    if (!File.Exists(mbtilesPath)) return Results.NotFound();

    using var connection = new SqliteConnection($"Data Source={mbtilesPath};Mode=ReadOnly");
    await connection.OpenAsync();

    // MBTiles uses TMS (y-axis is flipped)
    int tmsY = (1 << z) - 1 - y;

    var command = connection.CreateCommand();
    command.CommandText = "SELECT tile_data FROM tiles WHERE zoom_level = @z AND tile_column = @x AND tile_row = @y";
    command.Parameters.AddWithValue("@z", z);
    command.Parameters.AddWithValue("@x", x);
    command.Parameters.AddWithValue("@y", tmsY);

    using var reader = await command.ExecuteReaderAsync();
    if (await reader.ReadAsync())
    {
        var data = reader.GetStream(0);
        var bytes = new byte[data.Length];
        await data.ReadExactlyAsync(bytes);
        
        context.Response.Headers.ContentEncoding = "gzip";
        return Results.File(bytes, "application/x-protobuf");
    }

    return Results.NotFound();
}

app.Run();
