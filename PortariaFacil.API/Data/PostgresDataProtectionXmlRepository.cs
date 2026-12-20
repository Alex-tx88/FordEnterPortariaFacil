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
            "SELECT key_id, key_xml FROM public.data_protection_keys ORDER BY created_at, key_id;",
            connection);
        using var reader = command.ExecuteReader();

        var elements = new List<XElement>();
        while (reader.Read())
        {
            var rowKeyId = reader.GetGuid(0);
            var element = ParseKeyXml(reader.GetString(1));
            if (GetKeyId(element) != rowKeyId)
            {
                throw new InvalidOperationException(
                    "A Data Protection key ID does not match its PostgreSQL row ID.");
            }

            elements.Add(element);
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
            ON CONFLICT (key_id) DO UPDATE
            SET key_xml = EXCLUDED.key_xml
            WHERE public.data_protection_keys.key_xml = EXCLUDED.key_xml
            RETURNING key_id;
            """,
            connection);
        command.Parameters.AddWithValue("KeyId", keyId);
        command.Parameters.AddWithValue("FriendlyName", (object?)friendlyName ?? DBNull.Value);
        command.Parameters.AddWithValue("KeyXml", element.ToString(SaveOptions.DisableFormatting));
        if (command.ExecuteScalar() is null)
        {
            throw new InvalidOperationException(
                "A different Data Protection key with this key ID already exists in PostgreSQL.");
        }
    }

    /// <summary>Imports the Railway key idempotently and rejects conflicting key material.</summary>
    public void ImportLegacyKeyIfConfigured(string? encodedXml)
    {
        if (string.IsNullOrWhiteSpace(encodedXml))
        {
            return;
        }

        string legacyXml;
        XElement legacyElement;
        (legacyXml, legacyElement) = DecodeLegacyKeyXml(encodedXml);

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
        // Keep the decoded XML text exactly as supplied, including an optional BOM.
        insert.Parameters.AddWithValue("KeyXml", legacyXml);
        insert.ExecuteNonQuery();

        using var verify = new NpgsqlCommand(
            "SELECT key_xml FROM public.data_protection_keys WHERE key_id = @KeyId;",
            connection);
        verify.Parameters.AddWithValue("KeyId", keyId);
        var storedXml = verify.ExecuteScalar() as string;
        if (storedXml is null || !XNode.DeepEquals(ParseKeyXml(storedXml), legacyElement))
        {
            throw new InvalidOperationException(
                "A different Data Protection key with the legacy key ID already exists in PostgreSQL.");
        }
    }

    private static XElement ParseKeyXml(string xml)
    {
        // UTF-8 BOM is an encoding signature; XmlReader given a .NET string sees it
        // as a character, so remove only that leading signature before parsing.
        var xmlForParsing = xml.Length > 0 && xml[0] == '\uFEFF' ? xml[1..] : xml;
        var settings = new XmlReaderSettings
        {
            DtdProcessing = DtdProcessing.Prohibit,
            XmlResolver = null,
            MaxCharactersInDocument = 1_048_576,
            IgnoreWhitespace = true
        };

        using var textReader = new StringReader(xmlForParsing);
        using var xmlReader = XmlReader.Create(textReader, settings);
        var element = XElement.Load(xmlReader, LoadOptions.None);
        _ = GetKeyId(element);
        return element;
    }

    private static (string OriginalXml, XElement Element) DecodeLegacyKeyXml(string encodedXml)
    {
        string xml;
        try
        {
            var bytes = Convert.FromBase64String(encodedXml);
            xml = new UTF8Encoding(false, true).GetString(bytes);
        }
        catch (FormatException)
        {
            throw new InvalidOperationException(
                "DataProtection:LegacyKeyXmlBase64 is not valid Base64.");
        }
        catch (DecoderFallbackException)
        {
            throw new InvalidOperationException(
                "DataProtection:LegacyKeyXmlBase64 does not decode to valid UTF-8.");
        }

        try
        {
            return (xml, ParseKeyXml(xml));
        }
        catch (XmlException)
        {
            throw new InvalidOperationException(
                "The decoded legacy Data Protection key is not valid XML.");
        }
        catch (InvalidOperationException)
        {
            throw new InvalidOperationException(
                "The decoded XML is not a Data Protection key with a valid key ID.");
        }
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
