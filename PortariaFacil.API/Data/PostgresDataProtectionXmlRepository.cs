using System.Text;
using System.Xml;
using System.Xml.Linq;
using Microsoft.AspNetCore.DataProtection.Repositories;
using Npgsql;

namespace PortariaFacil.API.Data;

/// <summary>Stores ASP.NET Core Data Protection key-ring XML in PostgreSQL.</summary>
public sealed class PostgresDataProtectionXmlRepository : IXmlRepository
{
    private readonly string _connectionString;

    public PostgresDataProtectionXmlRepository(IConfiguration configuration)
    {
        var configuredConnectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(configuredConnectionString))
        {
            throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection is required for Data Protection key storage.");
        }

        var connectionString = new NpgsqlConnectionStringBuilder(configuredConnectionString)
        {
            SslMode = SslMode.Require,
            Timezone = "UTC"
        };
        _connectionString = connectionString.ConnectionString;
    }

    public IReadOnlyCollection<XElement> GetAllElements()
    {
        using var connection = new NpgsqlConnection(_connectionString);
        connection.Open();
        using var command = new NpgsqlCommand(
            "SELECT key_xml FROM public.data_protection_keys ORDER BY created_at, key_id;",
            connection);
        using var reader = command.ExecuteReader();

        var elements = new List<XElement>();
        while (reader.Read())
        {
            elements.Add(ParseKeyXml(reader.GetString(0)));
        }

        return elements;
    }

    public void StoreElement(XElement element, string? friendlyName)
    {
        ArgumentNullException.ThrowIfNull(element);
        var keyId = GetKeyId(element);
        using var connection = new NpgsqlConnection(_connectionString);
        connection.Open();
        using var command = new NpgsqlCommand(
            """
            INSERT INTO public.data_protection_keys (key_id, friendly_name, key_xml)
            VALUES (@KeyId, @FriendlyName, @KeyXml)
            ON CONFLICT (key_id) DO NOTHING;
            """,
            connection);
        command.Parameters.AddWithValue("KeyId", keyId);
        command.Parameters.AddWithValue("FriendlyName", (object?)friendlyName ?? DBNull.Value);
        command.Parameters.AddWithValue("KeyXml", element.ToString(SaveOptions.DisableFormatting));
        command.ExecuteNonQuery();
    }

    /// <summary>Imports the Railway key idempotently and rejects conflicting key material.</summary>
    public void ImportLegacyKeyIfConfigured(string? encodedXml)
    {
        if (string.IsNullOrWhiteSpace(encodedXml))
        {
            return;
        }

        XElement legacyElement;
        try
        {
            var bytes = Convert.FromBase64String(encodedXml);
            var xml = new UTF8Encoding(false, true).GetString(bytes);
            legacyElement = ParseKeyXml(xml);
        }
        catch (Exception exception) when (
            exception is FormatException or DecoderFallbackException or XmlException or InvalidOperationException)
        {
            throw new InvalidOperationException(
                "DataProtection:LegacyKeyXmlBase64 is not a valid Data Protection key XML value.");
        }

        var keyId = GetKeyId(legacyElement);
        using var connection = new NpgsqlConnection(_connectionString);
        connection.Open();
        using (var read = new NpgsqlCommand(
                   "SELECT key_xml FROM public.data_protection_keys WHERE key_id = @KeyId;",
                   connection))
        {
            read.Parameters.AddWithValue("KeyId", keyId);
            var existing = read.ExecuteScalar() as string;
            if (existing is not null)
            {
                if (!XNode.DeepEquals(ParseKeyXml(existing), legacyElement))
                {
                    throw new InvalidOperationException(
                        "A different Data Protection key with the legacy key ID already exists in PostgreSQL.");
                }

                return;
            }
        }

        using var insert = new NpgsqlCommand(
            """
            INSERT INTO public.data_protection_keys (key_id, friendly_name, key_xml)
            VALUES (@KeyId, @FriendlyName, @KeyXml)
            ON CONFLICT (key_id) DO NOTHING;
            """,
            connection);
        insert.Parameters.AddWithValue("KeyId", keyId);
        insert.Parameters.AddWithValue("FriendlyName", $"railway-legacy-{keyId:D}");
        insert.Parameters.AddWithValue("KeyXml", legacyElement.ToString(SaveOptions.DisableFormatting));
        insert.ExecuteNonQuery();
    }

    private static XElement ParseKeyXml(string xml)
    {
        var element = XElement.Parse(xml, LoadOptions.None);
        _ = GetKeyId(element);
        return element;
    }

    private static Guid GetKeyId(XElement element)
    {
        if (element.Name.LocalName != "key" ||
            !Guid.TryParse((string?)element.Attribute("id"), out var keyId))
        {
            throw new InvalidOperationException("Data Protection XML does not contain a valid key identifier.");
        }

        return keyId;
    }
}
