export type Field =
  | {
      kind: "text"
      key: string
      label: string
      required?: boolean | ((form: any) => boolean)
      placeholder?: string
      help?: string
      showIf?: (form: any) => boolean
    }
  | {
      kind: "password"
      key: string
      label: string
      required?: boolean | ((form: any) => boolean)
      help?: string
      showIf?: (form: any) => boolean
    }
  | {
      kind: "number"
      key: string
      label: string
      required?: boolean | ((form: any) => boolean)
      min?: number
      max?: number
      help?: string
    }
  | {
      kind: "select"
      key: string
      label: string
      required?: boolean | ((form: any) => boolean)
      options: Array<{ label: string; value: string }> | ((form: any) => Array<{ label: string; value: string }>)
      help?: string
      showIf?: (form: any) => boolean
    }
  | {
      kind: "checkbox"
      key: string
      label: string
      help?: string
      showIf?: (form: any) => boolean
      defaultChecked?: boolean
    }
  | { kind: "kvlist"; key: string; label: string; help?: string }
  | { kind: "brokerlist"; key: string; label: string; help?: string; required?: boolean }
  | { kind: "timestamp"; key: string; label: string; help?: string; showIf?: (form: any) => boolean }

export type Step = {
  title: string
  fields: Field[]
  note?: string
}

export type GeneratorResult = {
  sqlTabs: Array<{ id: string; label: string; sql: string }>
  errors?: Record<string, string>
}

export type ConnectorPlugin = {
  id: string
  kind: "source" | "sink" | "table" // Added "table" kind
  label: string
  description: string
  steps: Step[]
  generate: (form: any) => GeneratorResult
}

// Kafka Source Plugin
const kafkaSourcePlugin: ConnectorPlugin = {
  id: "kafka",
  kind: "source",
  label: "Kafka Source",
  description: "Generate CREATE SOURCE and CREATE TABLE for Kafka topics",
  steps: [
    {
      title: "Connection",
      fields: [
        {
          kind: "brokerlist",
          key: "brokers",
          label: "Brokers",
          required: true,
          help: "List of Kafka broker addresses (host:port).",
        },
        {
          kind: "text",
          key: "topic",
          label: "Topic",
          required: true,
          help: "One topic per source.",
        },
        {
          kind: "select",
          key: "startup_mode",
          label: "Startup Mode",
          options: [
            { label: "Earliest (default)", value: "earliest" },
            { label: "Latest", value: "latest" },
            { label: "By Timestamp", value: "timestamp" },
          ],
          help: "Where to start consuming messages.",
        },
        {
          kind: "timestamp",
          key: "startup_timestamp",
          label: "Timestamp",
          help: "Select date and time or enter milliseconds directly.",
          showIf: (form) => form.startup_mode === "timestamp",
        },
      ],
      note: "Specify Kafka cluster connection details and message consumption starting point.",
    },
    {
      title: "Authentication",
      fields: [
        {
          kind: "select",
          key: "auth_mode",
          label: "Authentication Mode",
          options: [
            { label: "None", value: "none" },
            { label: "TLS/SSL (without SASL)", value: "tls" },
            { label: "SASL/PLAIN", value: "sasl-plain" },
            { label: "SASL/SCRAM-SHA-256", value: "sasl-scram-256" },
            { label: "SASL/SCRAM-SHA-512", value: "sasl-scram-512" },
            { label: "SASL/GSSAPI (Kerberos)", value: "sasl-gssapi" },
            { label: "SASL/OAUTHBEARER", value: "sasl-oauth" },
          ],
          help: "Select authentication method for Kafka connection.",
        },
        {
          kind: "select",
          key: "security_protocol",
          label: "Security Protocol",
          required: (form) => form.auth_mode?.startsWith("sasl"),
          options: [
            { label: "SASL_SSL", value: "sasl_ssl" },
            { label: "SASL_PLAINTEXT", value: "sasl_plaintext" },
          ],
          help: "Use SASL_SSL for production, SASL_PLAINTEXT for testing only.",
          showIf: (form) => form.auth_mode?.startsWith("sasl"),
        },
        {
          kind: "text",
          key: "sasl_username",
          label: "SASL Username",
          required: (form) =>
            form.auth_mode === "sasl-plain" ||
            form.auth_mode === "sasl-scram-256" ||
            form.auth_mode === "sasl-scram-512",
          showIf: (form) =>
            form.auth_mode === "sasl-plain" ||
            form.auth_mode === "sasl-scram-256" ||
            form.auth_mode === "sasl-scram-512",
        },
        {
          kind: "password",
          key: "sasl_password",
          label: "SASL Password",
          required: (form) =>
            form.auth_mode === "sasl-plain" ||
            form.auth_mode === "sasl-scram-256" ||
            form.auth_mode === "sasl-scram-512",
          showIf: (form) =>
            form.auth_mode === "sasl-plain" ||
            form.auth_mode === "sasl-scram-256" ||
            form.auth_mode === "sasl-scram-512",
        },
        {
          kind: "text",
          key: "kerberos_service_name",
          label: "Kerberos Service Name",
          placeholder: "kafka",
          required: (form) => form.auth_mode === "sasl-gssapi",
          showIf: (form) => form.auth_mode === "sasl-gssapi",
        },
        {
          kind: "text",
          key: "kerberos_keytab",
          label: "Kerberos Keytab Path",
          placeholder: "/path/to/keytab",
          required: (form) => form.auth_mode === "sasl-gssapi",
          showIf: (form) => form.auth_mode === "sasl-gssapi",
        },
        {
          kind: "text",
          key: "kerberos_principal",
          label: "Kerberos Principal",
          placeholder: "user@REALM",
          required: (form) => form.auth_mode === "sasl-gssapi",
          showIf: (form) => form.auth_mode === "sasl-gssapi",
        },
        {
          kind: "text",
          key: "kerberos_kinit_cmd",
          label: "Kinit Command",
          placeholder: "kinit -kt /path/to/keytab user@REALM",
          showIf: (form) => form.auth_mode === "sasl-gssapi",
        },
        {
          kind: "number",
          key: "kerberos_min_time_relogin",
          label: "Min Time Before Relogin (ms)",
          placeholder: "60000",
          showIf: (form) => form.auth_mode === "sasl-gssapi",
        },
        {
          kind: "text",
          key: "oauth_config",
          label: "OAuth Configuration",
          placeholder: "OAuth configuration string",
          help: "RisingWave supports client-side token mode.",
          required: (form) => form.auth_mode === "sasl-oauth",
          showIf: (form) => form.auth_mode === "sasl-oauth",
        },
        {
          kind: "text",
          key: "ssl_ca_location",
          label: "SSL CA Certificate Location",
          placeholder: "/path/to/ca-cert",
          help: "Path to CA certificate for SSL encryption.",
          required: (form) =>
            form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl"),
          showIf: (form) =>
            form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl"),
        },
        {
          kind: "checkbox",
          key: "enable_mtls",
          label: "Enable Mutual TLS (mTLS)",
          help: "Requires client certificate and private key.",
          showIf: (form) =>
            form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl"),
        },
        {
          kind: "text",
          key: "ssl_cert_location",
          label: "SSL Certificate Location",
          placeholder: "/path/to/client-cert",
          help: "Path to client certificate for mutual authentication.",
          required: (form) =>
            form.enable_mtls &&
            (form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl")),
          showIf: (form) =>
            form.enable_mtls &&
            (form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl")),
        },
        {
          kind: "text",
          key: "ssl_key_location",
          label: "SSL Private Key Location",
          placeholder: "/path/to/private-key",
          help: "Path to private key for mutual authentication.",
          required: (form) =>
            form.enable_mtls &&
            (form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl")),
          showIf: (form) =>
            form.enable_mtls &&
            (form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl")),
        },
        {
          kind: "password",
          key: "ssl_key_password",
          label: "SSL Private Key Password",
          help: "Password for the private key (if encrypted).",
          showIf: (form) =>
            form.enable_mtls &&
            (form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl")),
        },
        {
          kind: "select",
          key: "ssl_endpoint_identification",
          label: "SSL Endpoint Identification Algorithm",
          options: [
            { label: "Default (https)", value: "https" },
            { label: "None (testing only)", value: "none" },
          ],
          help: "Disable hostname verification only for testing.",
          showIf: (form) =>
            form.auth_mode === "tls" || (form.auth_mode?.startsWith("sasl") && form.security_protocol === "sasl_ssl"),
        },
      ],
      note: "Configure authentication based on your Kafka cluster's security settings.",
    },
    {
      title: "Format & Schema",
      fields: [
        {
          kind: "select",
          key: "format",
          label: "Format",
          required: true,
          options: (form) => {
            const allOptions = [
              { label: "PLAIN", value: "plain" },
              { label: "UPSERT", value: "upsert" },
              { label: "DEBEZIUM", value: "debezium" },
              { label: "DEBEZIUM_MONGO", value: "debezium_mongo" },
              { label: "MAXWELL", value: "maxwell" },
              { label: "CANAL", value: "canal" },
            ]

            // Remove UPSERT if CREATE SOURCE is selected
            if (form.output_type === "source") {
              return allOptions.filter((opt) => opt.value !== "upsert")
            }

            return allOptions
          },
          help: "Format describes the structure of the data (PLAIN for append-only, UPSERT for updates/deletes, DEBEZIUM for CDC). Note: UPSERT is only applicable to CREATE TABLE.",
        },
        {
          kind: "checkbox",
          key: "include_key",
          label: "Include Message Key",
          help: "Extract Kafka message key as a column. Required for UPSERT format.",
          showIf: (form) => form.format !== "upsert",
        },
        {
          kind: "text",
          key: "key_column_name",
          label: "Key Column Name",
          required: (form) => form.format === "upsert" || form.include_key === true,
          placeholder: "message_key",
          help: "UPSERT format requires INCLUDE KEY. This becomes the primary key column for UPSERT.",
          showIf: (form) => form.format === "upsert" || form.include_key === true,
        },
        {
          kind: "checkbox",
          key: "include_timestamp",
          label: "Include Timestamp",
          help: "Extract Kafka message timestamp as a TIMESTAMPTZ column.",
        },
        {
          kind: "text",
          key: "timestamp_column_name",
          label: "Timestamp Column Name",
          placeholder: "message_timestamp",
          showIf: (form) => form.include_timestamp === true,
        },
        {
          kind: "checkbox",
          key: "include_partition",
          label: "Include Partition",
          help: "Extract Kafka partition number as a VARCHAR column.",
        },
        {
          kind: "text",
          key: "partition_column_name",
          label: "Partition Column Name",
          placeholder: "partition",
          showIf: (form) => form.include_partition === true,
        },
        {
          kind: "checkbox",
          key: "include_offset",
          label: "Include Offset",
          help: "Extract Kafka message offset as a VARCHAR column.",
        },
        {
          kind: "text",
          key: "offset_column_name",
          label: "Offset Column Name",
          placeholder: "offset",
          showIf: (form) => form.include_offset === true,
        },
        {
          kind: "checkbox",
          key: "include_header",
          label: "Include Headers",
          help: "Extract Kafka message headers as columns (requires specifying header names).",
        },
        {
          kind: "text",
          key: "header_columns",
          label: "Header Column Mappings",
          placeholder: "header_key1 AS col1, header_key2 AS col2",
          help: "Comma-separated list: header_name AS column_name",
          showIf: (form) => form.include_header === true,
        },
        {
          kind: "checkbox",
          key: "include_payload",
          label: "Include Payload (Bytea)",
          help: "Include the raw message payload as a BYTEA column when upstream schema is unknown.",
        },
        {
          kind: "text",
          key: "payload_column_name",
          label: "Payload Column Name",
          placeholder: "raw_payload",
          showIf: (form) => form.include_payload === true,
        },
        {
          kind: "select",
          key: "encode",
          label: "Encode",
          required: true,
          options: [
            { label: "JSON", value: "json" },
            { label: "AVRO", value: "avro" },
            { label: "PROTOBUF", value: "protobuf" },
            { label: "CSV", value: "csv" },
            { label: "BYTES", value: "bytes" },
          ],
          help: "Encode specifies how data is serialized.",
        },
        {
          kind: "text",
          key: "message_name",
          label: "Message Name",
          required: (form) => form.encode === "protobuf",
          placeholder: "package.MessageName",
          help: "Required for Protobuf. The fully-qualified message name.",
          showIf: (form) => form.encode === "protobuf",
        },
        {
          kind: "text",
          key: "schema_registry",
          label: "Schema Registry URL",
          required: (form) => ["avro", "protobuf"].includes(form.encode),
          placeholder: "http://schema-registry:8081",
          help: "Required for Avro and Protobuf encoding.",
          showIf: (form) => ["avro", "protobuf"].includes(form.encode),
        },
        {
          kind: "text",
          key: "schema_registry_username",
          label: "Schema Registry Username",
          help: "Optional authentication for Schema Registry.",
          showIf: (form) => ["avro", "protobuf"].includes(form.encode),
        },
        {
          kind: "password",
          key: "schema_registry_password",
          label: "Schema Registry Password",
          help: "Optional authentication for Schema Registry.",
          showIf: (form) => ["avro", "protobuf"].includes(form.encode),
        },
        {
          kind: "checkbox",
          key: "use_aws_glue",
          label: "Use AWS Glue Schema Registry",
          help: "Check to use AWS Glue instead of Confluent Schema Registry.",
          showIf: (form) => ["avro"].includes(form.encode),
        },
        {
          kind: "text",
          key: "aws_glue_schema_arn",
          label: "AWS Glue Schema ARN",
          placeholder: "arn:aws:glue:region:account:schema/registry/schema",
          required: (form) => form.use_aws_glue === true,
          help: "ARN of the schema in AWS Glue Schema Registry.",
          showIf: (form) => form.use_aws_glue === true,
        },
        {
          kind: "select",
          key: "csv_delimiter",
          label: "CSV Delimiter",
          options: [
            { label: "Comma (,)", value: "," },
            { label: "Semicolon (;)", value: ";" },
            { label: "Tab (\\t)", value: "E'\\t'" },
          ],
          help: "Delimiter character for CSV data.",
          showIf: (form) => form.encode === "csv",
        },
        {
          kind: "checkbox",
          key: "csv_without_header",
          label: "CSV Without Header",
          help: "Required when creating a TABLE with Kafka connector. CSV header is not supported for tables.",
          showIf: (form) => form.encode === "csv",
        },
        {
          kind: "checkbox",
          key: "json_ignore_unknown_field",
          label: "Ignore Unknown Fields",
          help: "Ignore JSON fields not in schema (default: false).",
          showIf: (form) => form.encode === "json",
        },
        {
          kind: "checkbox",
          key: "json_use_schema_registry",
          label: "Use JSON Schema Registry",
          help: "Validate JSON against a schema in Schema Registry.",
          showIf: (form) => form.encode === "json",
        },
        {
          kind: "text",
          key: "json_schema_registry_url",
          label: "JSON Schema Registry URL",
          placeholder: "http://schema-registry:8081",
          required: (form) => form.json_use_schema_registry === true,
          showIf: (form) => form.json_use_schema_registry === true,
        },
      ],
      note: "FORMAT and ENCODE are independent options. Use INCLUDE to extract Kafka metadata like keys, timestamps, partitions, and offsets.",
    },
    {
      title: "SQL Statement",
      fields: [
        {
          kind: "select",
          key: "output_type",
          label: "SQL Statement",
          required: true,
          options: [
            { label: "CREATE SOURCE", value: "source" },
            { label: "CREATE TABLE", value: "table" },
          ],
        },
        {
          kind: "text",
          key: "primary_key",
          label: "Primary Key",
          help: "Comma-separated column names for TABLE. (Not needed for UPSERT - the included key becomes primary key)",
          showIf: (form) => form.output_type === "table" && form.format !== "upsert",
        },
      ],
      note: "Choose CREATE SOURCE for external data access or CREATE TABLE to materialize and persist data in RisingWave.",
    },
  ],
  generate: (form) => {
    const tabs: Array<{ id: string; label: string; sql: string }> = []

    const brokersArray = form.brokers || ["kafka-1.example.com:9092"]
    const brokers = Array.isArray(brokersArray) ? brokersArray.join(",") : brokersArray
    const topic = form.topic || "orders"
    let format = form.format || "plain"
    if (form.output_type === "source" && format === "upsert") {
      format = "plain"
    }
    const encode = form.encode || "json"
    const outputType = form.output_type || "source"

    const withClauses = [
      `  connector = 'kafka'`,
      `  topic = '${topic}'`,
      `  properties.bootstrap.server = '${brokers}'`,
    ]

    if (form.startup_mode === "timestamp" && form.startup_timestamp) {
      withClauses.push(`  scan.startup.timestamp.millis = '${form.startup_timestamp}'`)
    } else {
      withClauses.push(`  scan.startup.mode = '${form.startup_mode || "earliest"}'`)
    }

    if (form.auth_mode === "tls") {
      withClauses.push(`  properties.security.protocol = 'SSL'`)
      if (form.ssl_ca_location) {
        withClauses.push(`  properties.ssl.ca.location = '${form.ssl_ca_location}'`)
      }
      if (form.enable_mtls) {
        if (form.ssl_cert_location) {
          withClauses.push(`  properties.ssl.certificate.location = '${form.ssl_cert_location}'`)
        }
        if (form.ssl_key_location) {
          withClauses.push(`  properties.ssl.key.location = '${form.ssl_key_location}'`)
        }
        if (form.ssl_key_password) {
          withClauses.push(`  properties.ssl.key.password = '${form.ssl_key_password}'`)
        }
      }
      if (form.ssl_endpoint_identification === "none") {
        withClauses.push(`  properties.ssl.endpoint.identification.algorithm = 'none'`)
      }
    } else if (form.auth_mode?.startsWith("sasl")) {
      const protocol = form.security_protocol || "sasl_ssl"
      withClauses.push(`  properties.security.protocol = '${protocol}'`)

      if (form.auth_mode === "sasl-plain") {
        withClauses.push(`  properties.sasl.mechanism = 'PLAIN'`)
        if (form.sasl_username) {
          withClauses.push(`  properties.sasl.username = '${form.sasl_username}'`)
        }
        if (form.sasl_password) {
          withClauses.push(`  properties.sasl.password = '${form.sasl_password}'`)
        }
      } else if (form.auth_mode === "sasl-scram-256") {
        withClauses.push(`  properties.sasl.mechanism = 'SCRAM-SHA-256'`)
        if (form.sasl_username) {
          withClauses.push(`  properties.sasl.username = '${form.sasl_username}'`)
        }
        if (form.sasl_password) {
          withClauses.push(`  properties.sasl.password = '${form.sasl_password}'`)
        }
      } else if (form.auth_mode === "sasl-scram-512") {
        withClauses.push(`  properties.sasl.mechanism = 'SCRAM-SHA-512'`)
        if (form.sasl_username) {
          withClauses.push(`  properties.sasl.username = '${form.sasl_username}'`)
        }
        if (form.sasl_password) {
          withClauses.push(`  properties.sasl.password = '${form.sasl_password}'`)
        }
      } else if (form.auth_mode === "sasl-gssapi") {
        withClauses.push(`  properties.sasl.mechanism = 'GSSAPI'`)
        if (form.kerberos_service_name) {
          withClauses.push(`  properties.sasl.kerberos.service.name = '${form.kerberos_service_name}'`)
        }
        if (form.kerberos_keytab) {
          withClauses.push(`  properties.sasl.kerberos.keytab = '${form.kerberos_keytab}'`)
        }
        if (form.kerberos_principal) {
          withClauses.push(`  properties.sasl.kerberos.principal = '${form.kerberos_principal}'`)
        }
        if (form.kerberos_kinit_cmd) {
          withClauses.push(`  properties.sasl.kerberos.kinit.cmd = '${form.kerberos_kinit_cmd}'`)
        }
        if (form.kerberos_min_time_relogin) {
          withClauses.push(`  properties.sasl.kerberos.min.time.before.relogin = '${form.kerberos_min_time_relogin}'`)
        }
      } else if (form.auth_mode === "sasl-oauth") {
        withClauses.push(`  properties.sasl.mechanism = 'OAUTHBEARER'`)
        if (form.oauth_config) {
          withClauses.push(`  properties.sasl.oauthbearer.config = '${form.oauth_config}'`)
        }
      }

      if (form.security_protocol === "sasl_ssl") {
        if (form.ssl_ca_location) {
          withClauses.push(`  properties.ssl.ca.location = '${form.ssl_ca_location}'`)
        }
        if (form.enable_mtls) {
          if (form.ssl_cert_location) {
            withClauses.push(`  properties.ssl.certificate.location = '${form.ssl_cert_location}'`)
          }
          if (form.ssl_key_location) {
            withClauses.push(`  properties.ssl.key.location = '${form.ssl_key_location}'`)
          }
          if (form.ssl_key_password) {
            withClauses.push(`  properties.ssl.key.password = '${form.ssl_key_password}'`)
          }
        }
        if (form.ssl_endpoint_identification === "none") {
          withClauses.push(`  properties.ssl.endpoint.identification.algorithm = 'none'`)
        }
      }
    }

    let formatClause = `FORMAT ${format === "upsert" ? "UPSERT" : format.toUpperCase()} ENCODE ${(form.encode || "json").toUpperCase()}`

    const encodeOptions: string[] = []

    if (encode === "avro" || encode === "protobuf") {
      if (form.use_aws_glue && form.aws_glue_schema_arn) {
        encodeOptions.push(`  aws.glue.schema_arn = '${form.aws_glue_schema_arn}'`)
      } else if (form.schema_registry) {
        encodeOptions.push(`  schema.registry = '${form.schema_registry}'`)
        if (form.schema_registry_username) {
          encodeOptions.push(`  schema.registry.username = '${form.schema_registry_username}'`)
        }
        if (form.schema_registry_password) {
          encodeOptions.push(`  schema.registry.password = '${form.schema_registry_password}'`)
        }
      }
    }

    if (encode === "protobuf" && form.message_name) {
      encodeOptions.push(`  message = '${form.message_name}'`)
    }

    if (encode === "csv") {
      if (outputType === "table") {
        encodeOptions.push(`  without_header = 'true'`)
      } else if (form.csv_without_header) {
        encodeOptions.push(`  without_header = 'true'`)
      }

      if (form.csv_delimiter) {
        encodeOptions.push(`  delimiter = '${form.csv_delimiter}'`)
      }
    }

    if (encode === "json") {
      if (form.json_ignore_unknown_field) {
        encodeOptions.push(`  ignore_unknown_fields = 'true'`)
      }
      if (form.json_use_schema_registry && form.json_schema_registry_url) {
        encodeOptions.push(`  schema.registry = '${form.json_schema_registry_url}'`)
      }
    }

    if (encodeOptions.length > 0) {
      formatClause += ` (\n${encodeOptions.join(",\n")}\n)`
    }

    const includeClauses: string[] = []

    if (format === "upsert" || form.include_key) {
      const keyCol = form.key_column_name || "message_key"
      includeClauses.push(`INCLUDE KEY AS ${keyCol}`)
    }

    if (form.include_timestamp) {
      const tsCol = form.timestamp_column_name || "message_timestamp"
      includeClauses.push(`INCLUDE TIMESTAMP AS ${tsCol}`)
    }

    if (form.include_partition) {
      const partCol = form.partition_column_name || "partition"
      includeClauses.push(`INCLUDE PARTITION AS ${partCol}`)
    }

    if (form.include_offset) {
      const offsetCol = form.offset_column_name || "offset"
      includeClauses.push(`INCLUDE OFFSET AS ${offsetCol}`)
    }

    if (form.include_header && form.header_columns) {
      // Parse header_columns format: "key1 AS col1, key2 AS col2"
      const headers = form.header_columns.split(",").map((h: string) => h.trim())
      headers.forEach((h: string) => {
        includeClauses.push(`INCLUDE HEADER '${h}'`)
      })
    }

    if (form.include_payload) {
      const payloadCol = form.payload_column_name || "raw_payload"
      includeClauses.push(`INCLUDE PAYLOAD AS ${payloadCol}`)
    }

    const includeClause = includeClauses.length > 0 ? `\n${includeClauses.join("\n")}` : ""

    if (outputType === "source") {
      const sourceSQL = `CREATE SOURCE kafka_${topic}_source (\n  -- Define your columns here\n  id INT,\n  data VARCHAR\n)${includeClause}\nWITH (\n${withClauses.join(",\n")}\n)\n${formatClause};`
      tabs.push({ id: "source", label: "CREATE SOURCE", sql: sourceSQL })
    }

    if (outputType === "table") {
      let pkClause = ""
      let columnExample = "  -- Define your columns here\n  id INT,\n  data VARCHAR"

      if (format === "upsert" && form.key_column_name) {
        const keyCol = form.key_column_name || "message_key"
        pkClause = `,\n  PRIMARY KEY (${keyCol})`
        columnExample = `  -- Define your columns here\n  id INT,\n  data VARCHAR,\n  -- Note: ${keyCol} will be added via INCLUDE KEY AS ${keyCol}`
      } else if (form.primary_key) {
        pkClause = `,\n  PRIMARY KEY (${form.primary_key})`
      }

      const tableSQL = `CREATE TABLE kafka_${topic}_table (\n${columnExample}${pkClause}\n)${includeClause}\nWITH (\n${withClauses.join(",\n")}\n)\n${formatClause};`
      tabs.push({ id: "table", label: "CREATE TABLE", sql: tableSQL })
    }

    return { sqlTabs: tabs }
  },
}

// PostgreSQL CDC Plugin
const postgresCdcPlugin: ConnectorPlugin = {
  id: "postgres-cdc",
  kind: "source",
  label: "Postgres CDC Source",
  description: "Generate CREATE SOURCE and CREATE TABLE FROM SOURCE for Postgres CDC",
  steps: [
    {
      title: "Connection",
      fields: [
        {
          kind: "text",
          key: "name",
          label: "Name",
          required: true,
          placeholder: "my_source",
          help: "Name for the PostgreSQL CDC source.",
        },
        {
          kind: "text",
          key: "hostname",
          label: "Hostname",
          required: true,
          placeholder: "db.example.com",
        },
        {
          kind: "number",
          key: "port",
          label: "Port",
          required: true,
          placeholder: "5432",
        },
        {
          kind: "text",
          key: "username",
          label: "Username",
          required: true,
        },
        {
          kind: "password",
          key: "password",
          label: "Password",
          required: true,
        },
        {
          kind: "text",
          key: "database",
          label: "Database",
          required: true,
          placeholder: "appdb",
        },
        {
          kind: "text",
          key: "schema",
          label: "Schema",
          required: true,
          placeholder: "public",
          help: "PostgreSQL schema name.",
        },
      ],
      note: "Connect to PostgreSQL database. The user needs appropriate permissions for CDC (REPLICATION, LOGIN, and table access).",
    },
    {
      title: "Replication Settings",
      fields: [
        {
          kind: "text",
          key: "slot_name",
          label: "Slot Name",
          placeholder: "(auto-generate)",
          help: "Leave empty to auto-generate a unique replication slot name.",
        },
        {
          kind: "checkbox",
          key: "publication_autocreate",
          label: "Auto Create Publication",
          help: "Automatically create publication if it doesn't exist.",
          defaultChecked: true, // Added default checked state
        },
        {
          kind: "text",
          key: "publication_name",
          label: "Publication Name",
          required: (form) => form.publication_autocreate === false,
          placeholder: "my_publication",
          help: "Name of the PostgreSQL publication to use.",
          showIf: (form) => form.publication_autocreate === false,
        },
      ],
    },
    {
      title: "Advanced Options",
      fields: [
        {
          kind: "select",
          key: "ssl_mode",
          label: "SSL Mode",
          options: [
            { label: "Disabled", value: "disabled" },
            { label: "Preferred (default)", value: "preferred" },
            { label: "Required", value: "required" },
            { label: "Verify CA", value: "verify-ca" },
            { label: "Verify Full", value: "verify-full" },
          ],
          help: "SSL connection mode.",
        },
        {
          kind: "checkbox",
          key: "transactional",
          label: "Transactional Mode",
          help: "Enable transactional consistency for multi-table changes.",
          defaultChecked: true, // Added default checked state
        },
        {
          kind: "checkbox",
          key: "auto_schema_change",
          label: "Auto Schema Change (Premium)",
          help: "Automatically track schema changes from upstream database.",
        },
        {
          kind: "checkbox",
          key: "aws_rds",
          label: "AWS RDS",
          help: "Enable this if connecting to AWS RDS PostgreSQL.",
        },
      ],
    },
    {
      title: "Create Table from Source",
      fields: [
        {
          kind: "text",
          key: "table_name",
          label: "Table Name",
          required: true,
          placeholder: "orders",
          help: "Name for the table to create in RisingWave.",
        },
        {
          kind: "text",
          key: "upstream_table",
          label: "Upstream Table",
          required: true,
          placeholder: "public.orders",
          help: "Upstream table name. Format: schema.table or just table.",
        },
        {
          kind: "checkbox",
          key: "backfill",
          label: "Backfill Historical Data",
          help: "Sync existing data from upstream table. Checked by default. Uncheck to only consume new changes (adds snapshot = 'false').",
        },
      ],
      note: "Specify which upstream table to materialize into RisingWave.",
    },
  ],
  generate: (form) => {
    const tabs: Array<{ id: string; label: string; sql: string }> = []

    const sourceName = form.name || "my_source"
    const hostname = form.hostname || "db.example.com"
    const port = form.port || "5432"
    const database = form.database || "appdb"
    const schema = form.schema || "public"
    const username = form.username || "postgres"
    const password = form.password || "****"

    // Step 1: CREATE SOURCE
    const withClauses = [
      `  connector = 'postgres-cdc'`,
      `  hostname = '${hostname}'`,
      `  port = '${port}'`,
      `  username = '${username}'`,
      `  password = '${password}'`,
      `  database.name = '${database}'`,
      `  schema.name = '${schema}'`,
    ]

    // Only add slot.name if user specified it
    if (form.slot_name) {
      withClauses.push(`  slot.name = '${form.slot_name}'`)
    }

    // Only add publication.name if auto-create is disabled
    if (form.publication_autocreate === false && form.publication_name) {
      withClauses.push(`  publication.name = '${form.publication_name}'`)
    }

    // Only add transactional = 'false' if unchecked
    if (form.transactional === false) {
      withClauses.push(`  transactional = 'false'`)
    }

    // Only add auto.schema.change if checked
    if (form.auto_schema_change === true) {
      withClauses.push(`  auto.schema.change = 'true'`)
    }

    // Only add AWS RDS flag if checked
    if (form.aws_rds === true) {
      withClauses.push(`  postgres.is.aws.rds = 'true'`)
    }

    // SSL configuration - only add if not default
    if (form.ssl_mode && form.ssl_mode !== "preferred") {
      withClauses.push(`  ssl.mode = '${form.ssl_mode}'`)
    }

    const sourceSQL = `-- Step 1: Create PostgreSQL CDC Source\nCREATE SOURCE ${sourceName} WITH (\n${withClauses.join(",\n")}\n);`

    // Step 2: CREATE TABLE FROM SOURCE
    const tableName = form.table_name || "my_table"
    const upstreamTable = form.upstream_table || "schema.table"

    let tableSQL = `-- Step 2: Create Table from Source\nCREATE TABLE ${tableName} (*)`

    // Only add snapshot = 'false' if backfill is explicitly unchecked
    if (form.backfill === false) {
      tableSQL += `\nWITH (snapshot = 'false')`
    }

    tableSQL += `\nFROM ${sourceName} TABLE '${upstreamTable}';`

    const combinedSQL = `${sourceSQL}\n\n${tableSQL}`

    tabs.push({
      id: "combined",
      label: "CREATE SOURCE + TABLE",
      sql: combinedSQL,
    })

    return { sqlTabs: tabs }
  },
}

// MySQL CDC Plugin - This is the new plugin to be added
const mysqlCdcPlugin: ConnectorPlugin = {
  id: "mysql-cdc",
  kind: "source",
  label: "MySQL CDC Source",
  description: "Generate CREATE SOURCE and CREATE TABLE for MySQL CDC",
  steps: [
    {
      title: "Connection",
      fields: [
        {
          kind: "text",
          key: "hostname",
          label: "Hostname",
          required: true,
          placeholder: "db.example.com",
        },
        {
          kind: "number",
          key: "port",
          label: "Port",
          required: true,
          placeholder: "3306",
        },
        {
          kind: "text",
          key: "username",
          label: "Username",
          required: true,
        },
        {
          kind: "password",
          key: "password",
          label: "Password",
          required: true,
        },
        {
          kind: "text",
          key: "database",
          label: "Database",
          required: true,
          placeholder: "appdb",
          help: "Cannot use built-in databases like mysql, sys, information_schema, performance_schema.",
        },
      ],
      note: "Connect to MySQL database. The user needs REPLICATION SLAVE and REPLICATION CLIENT privileges. Server ID will be auto-generated by the system.",
    },
    {
      title: "Advanced Options",
      fields: [
        {
          kind: "select",
          key: "ssl_mode",
          label: "SSL Mode",
          options: [
            { label: "Disabled (default)", value: "disabled" },
            { label: "Preferred", value: "preferred" },
            { label: "Required", value: "required" },
            { label: "Verify CA", value: "verify-ca" },
            { label: "Verify Identity", value: "verify-identity" },
          ],
          help: "SSL connection mode.",
        },
        {
          kind: "checkbox",
          key: "auto_schema_change",
          label: "Auto Schema Change (Premium Feature)",
          help: "Automatically propagate upstream schema changes to RisingWave.",
        },
      ],
      note: "Configure optional advanced settings for MySQL CDC connection.",
    },
    {
      title: "Table Configuration",
      fields: [
        {
          kind: "text",
          key: "source_name",
          label: "Source Name",
          required: true,
          placeholder: "my_mysql_source",
          help: "Name for the CREATE SOURCE statement.",
        },
        {
          kind: "text",
          key: "upstream_table",
          label: "Upstream Table",
          required: true,
          placeholder: "database.table or table",
          help: "Upstream MySQL table in format 'database.table' or just 'table'.",
        },
        {
          kind: "text",
          key: "table_name",
          label: "Table Name",
          required: true,
          placeholder: "orders",
          help: "Name for the table to create in RisingWave.",
        },
        {
          kind: "checkbox",
          key: "backfill_historical",
          label: "Backfill Historical Data",
          help: "Sync existing data from upstream table. Checked by default. Uncheck to only consume new changes (adds snapshot = 'false').",
        },
      ],
      note: "Configure the table to create from the MySQL CDC source. Upstream table format should be 'database.table' or 'table'.",
    },
  ],
  generate: (form) => {
    const tabs: Array<{ id: string; label: string; sql: string }> = []

    const hostname = form.hostname || "db.example.com"
    const port = form.port || "3306"
    const database = form.database || "appdb"
    const username = form.username || "mysql"
    const password = form.password || "****"
    const sourceName = form.source_name || "my_mysql_source"
    const upstreamTable = form.upstream_table || "database.table"
    const tableName = form.table_name || "my_table"

    // Step 1: CREATE SOURCE
    const sourceWithClauses = [
      `  connector = 'mysql-cdc'`,
      `  hostname = '${hostname}'`,
      `  port = '${port}'`,
      `  username = '${username}'`,
      `  password = '${password}'`,
      `  database.name = '${database}'`,
    ]

    // Only show SSL mode if not default (disabled)
    if (form.ssl_mode && form.ssl_mode !== "disabled") {
      sourceWithClauses.push(`  ssl.mode = '${form.ssl_mode}'`)
    }

    // Only show auto.schema.change if checked
    if (form.auto_schema_change) {
      sourceWithClauses.push(`  auto.schema.change = 'true'`)
    }

    const sourceSQL = `-- Step 1: Create MySQL CDC Source\nCREATE SOURCE ${sourceName} WITH (\n${sourceWithClauses.join(",\n")}\n);`

    // Step 2: CREATE TABLE FROM SOURCE
    let tableSQL = `-- Step 2: Create Table from Source\nCREATE TABLE ${tableName} (*)`

    // Default behavior (when backfill_historical is undefined or true/checked) is to backfill
    if (form.backfill_historical === false) {
      tableSQL += `\nWITH (snapshot = 'false')`
    }

    tableSQL += `\nFROM ${sourceName} TABLE '${upstreamTable}';`

    // Combine both steps
    const combinedSQL = `${sourceSQL}\n\n${tableSQL}`

    tabs.push({
      id: "combined",
      label: "CREATE SOURCE + TABLE",
      sql: combinedSQL,
    })

    return { sqlTabs: tabs }
  },
}

// SQL Server CDC Plugin
const sqlServerCdcPlugin: ConnectorPlugin = {
  id: "sqlserver-cdc",
  kind: "source",
  label: "SQL Server CDC Source",
  description: "Generate CREATE SOURCE and CREATE TABLE for SQL Server CDC",
  steps: [
    {
      title: "Connection",
      fields: [
        {
          kind: "text",
          key: "hostname",
          label: "Hostname",
          required: true,
          placeholder: "db.example.com",
        },
        {
          kind: "number",
          key: "port",
          label: "Port",
          required: true,
          placeholder: "1433",
        },
        {
          kind: "text",
          key: "username",
          label: "Username",
          required: true,
        },
        {
          kind: "password",
          key: "password",
          label: "Password",
          required: true,
        },
        {
          kind: "text",
          key: "database",
          label: "Database",
          required: true,
          placeholder: "appdb",
          help: "SQL Server database name.",
        },
      ],
      note: "Connect to SQL Server database. The user needs appropriate CDC permissions (db_owner or specific CDC permissions).",
    },
    {
      title: "Table Configuration",
      fields: [
        {
          kind: "text",
          key: "source_name",
          label: "Source Name",
          required: true,
          placeholder: "my_sqlserver_source",
          help: "Name for the CREATE SOURCE statement.",
        },
        {
          kind: "text",
          key: "upstream_table",
          label: "Upstream Table",
          required: true,
          placeholder: "dbo.orders",
          help: "Upstream SQL Server table in format 'schema.table' (e.g., dbo.orders).",
        },
        {
          kind: "text",
          key: "table_name",
          label: "Table Name",
          required: true,
          placeholder: "orders",
          help: "Name for the table to create in RisingWave.",
        },
        {
          kind: "checkbox",
          key: "backfill_historical",
          label: "Backfill Historical Data",
          help: "Sync existing data from upstream table. Checked by default. Uncheck to only consume new changes (adds snapshot = 'false').",
        },
      ],
      note: "Configure the table to create from the SQL Server CDC source. Upstream table format should be 'schema.table' (e.g., dbo.orders).",
    },
  ],
  generate: (form) => {
    const tabs: Array<{ id: string; label: string; sql: string }> = []

    const hostname = form.hostname || "db.example.com"
    const port = form.port || "1433"
    const database = form.database || "appdb"
    const username = form.username || "sa"
    const password = form.password || "****"
    const sourceName = form.source_name || "my_sqlserver_source"
    const upstreamTable = form.upstream_table || "dbo.table"
    const tableName = form.table_name || "my_table"

    // Step 1: CREATE SOURCE
    const sourceWithClauses = [
      `  connector = 'sqlserver-cdc'`,
      `  hostname = '${hostname}'`,
      `  port = '${port}'`,
      `  username = '${username}'`,
      `  password = '${password}'`,
      `  database.name = '${database}'`,
    ]

    const sourceSQL = `-- Step 1: Create SQL Server CDC Source\nCREATE SOURCE ${sourceName} WITH (\n${sourceWithClauses.join(",\n")}\n);`

    // Step 2: CREATE TABLE FROM SOURCE
    let tableSQL = `-- Step 2: Create Table from Source\nCREATE TABLE ${tableName} (*)`

    // Default behavior (when backfill_historical is undefined or true/checked) is to backfill
    if (form.backfill_historical === false) {
      tableSQL += `\nWITH (snapshot = 'false')`
    }

    tableSQL += `\nFROM ${sourceName} TABLE '${upstreamTable}';`

    // Combine both steps
    const combinedSQL = `${sourceSQL}\n\n${tableSQL}`

    tabs.push({
      id: "combined",
      label: "CREATE SOURCE + TABLE",
      sql: combinedSQL,
    })

    return { sqlTabs: tabs }
  },
}

// Webhook Source Plugin
const webhookSourcePlugin: ConnectorPlugin = {
  id: "webhook",
  kind: "source",
  label: "Webhook Source",
  description: "Generate CREATE TABLE for webhook data ingestion via HTTP POST",
  steps: [
    {
      title: "Table Configuration",
      fields: [
        {
          kind: "text",
          key: "name",
          label: "Table Name",
          required: true,
          placeholder: "webhook_events",
          help: "Name of the RisingWave table to store webhook data.",
        },
      ],
      note: "Webhook sources only support CREATE TABLE. Data is received via HTTP POST requests to RisingWave's frontend node (default port 4560).",
    },
    {
      title: "Format & Schema",
      fields: [
        {
          kind: "select",
          key: "encode",
          label: "Encode",
          required: true,
          options: [
            { label: "JSON", value: "json" },
            { label: "BYTES", value: "bytes" },
          ],
          help: "Data format of webhook payloads. JSON for structured data, BYTES for raw binary data.",
        },
        {
          kind: "checkbox",
          key: "json_ignore_unknown_field",
          label: "Ignore Unknown Fields",
          help: "Ignore JSON fields not defined in the table schema (default: false).",
          showIf: (form) => form.encode === "json",
        },
      ],
      note: "Most webhooks send JSON payloads. Define your table schema to match the webhook payload structure.",
    },
  ],
  generate: (form) => {
    const tableName = form.name || "webhook_events"
    const encode = form.encode || "json"

    const withClauses = [`  connector = 'webhook'`]

    let formatClause = `FORMAT PLAIN ENCODE ${encode.toUpperCase()}`

    if (encode === "json" && form.json_ignore_unknown_field) {
      formatClause += ` (\n  ignore_unknown_fields = 'true'\n)`
    }

    // Example columns based on encode type
    const exampleColumns =
      encode === "json"
        ? `  -- Define columns matching your webhook JSON payload structure\n  id VARCHAR,\n  event_type VARCHAR,\n  data JSONB,\n  timestamp TIMESTAMPTZ`
        : `  -- Define columns for binary data\n  payload BYTEA,\n  received_at TIMESTAMPTZ DEFAULT NOW()`

    const tableSQL = `CREATE TABLE ${tableName} (\n${exampleColumns}\n)\nWITH (\n${withClauses.join(",\n")}\n)\n${formatClause};`

    // Webhook URL and usage instructions
    const webhookUrl = `http://<risingwave-frontend-host>:4560/webhook/${tableName}`
    const curlExample =
      encode === "json"
        ? `curl -X POST '${webhookUrl}' \\\n  -H 'Content-Type: application/json' \\\n  -d '{\n    "id": "evt_123",\n    "event_type": "user.created",\n    "data": {"user_id": "u_456", "email": "user@example.com"},\n    "timestamp": "2024-01-01T12:00:00Z"\n  }'`
        : `curl -X POST '${webhookUrl}' \\\n  -H 'Content-Type: application/octet-stream' \\\n  --data-binary @file.bin`

    const usageNote = `-- ============================================================\n-- Webhook Endpoint Setup\n-- ============================================================\n-- 1. After creating this table, send HTTP POST requests to:\n--    ${webhookUrl}\n--\n-- 2. RisingWave will directly ingest the data into this table\n--    No intermediary message broker (like Kafka) required!\n--\n-- 3. Example curl command:\n-- ${curlExample}\n--\n-- 4. For production, secure the endpoint using:\n--    - Network policies (firewall, VPC)\n--    - API gateway with authentication\n--    - HTTPS/TLS encryption\n-- ============================================================\n`

    return {
      sqlTabs: [
        {
          id: "table",
          label: "CREATE TABLE",
          sql: `${usageNote}\n${tableSQL}`,
        },
      ],
    }
  },
}

// ClickHouse Sink Plugin
const clickhouseSinkPlugin: ConnectorPlugin = {
  id: "clickhouse",
  kind: "sink",
  label: "ClickHouse Sink",
  description: "Generate CREATE SINK for ClickHouse",
  steps: [
    {
      title: "Connection",
      fields: [
        {
          kind: "text",
          key: "url",
          label: "ClickHouse URL",
          required: true,
          placeholder: "http://clickhouse-server:8123",
          help: "HTTP interface URL (default port 8123).",
        },
        {
          kind: "text",
          key: "user",
          label: "User",
          required: true,
          placeholder: "default",
        },
        {
          kind: "password",
          key: "password",
          label: "Password",
          required: true,
        },
        {
          kind: "text",
          key: "database",
          label: "Database",
          required: true,
          placeholder: "default",
        },
        {
          kind: "text",
          key: "table",
          label: "Table",
          required: true,
          placeholder: "target_table",
          help: "Target ClickHouse table name.",
        },
      ],
      note: "Connect to ClickHouse via HTTP interface. Ensure the target table exists with matching schema.",
    },
    {
      title: "Sink Configuration",
      fields: [
        {
          kind: "select",
          key: "type",
          label: "Sink Type",
          required: true,
          options: [
            { label: "Append-Only", value: "append-only" },
            { label: "Upsert", value: "upsert" },
          ],
          help: "Append-only for insert-only data, Upsert for updates/deletes.",
        },
        {
          kind: "checkbox",
          key: "force_append_only",
          label: "Force Append-Only",
          help: "Force append-only mode even for sources with primary keys.",
          showIf: (form) => form.type === "append-only",
        },
        {
          kind: "text",
          key: "primary_key",
          label: "Primary Key",
          required: (form) => form.type === "upsert",
          placeholder: "user_id",
          help: "Comma-separated columns that uniquely identify rows. Required for upsert sinks.",
          showIf: (form) => form.type === "upsert",
        },
        {
          kind: "select",
          key: "engine_type",
          label: "ClickHouse Table Engine",
          options: [
            { label: "MergeTree (append-only)", value: "MergeTree" },
            { label: "ReplacingMergeTree (upsert)", value: "ReplacingMergeTree" },
            { label: "CollapsingMergeTree", value: "CollapsingMergeTree" },
            { label: "VersionedCollapsingMergeTree", value: "VersionedCollapsingMergeTree" },
          ],
          help: "Table engine must match sink type. Use ReplacingMergeTree for upsert sinks.",
        },
      ],
      note: "For upsert sinks, use ReplacingMergeTree, CollapsingMergeTree, or VersionedCollapsingMergeTree. Append-only sinks work with any MergeTree engine.",
    },
    {
      title: "Source",
      fields: [
        {
          kind: "select",
          key: "source_type",
          label: "Source Type",
          required: true,
          options: [
            { label: "FROM table/materialized view", value: "from" },
            { label: "AS SELECT query", value: "as" },
          ],
        },
        {
          kind: "text",
          key: "from_source",
          label: "FROM",
          required: (form) => form.source_type === "from",
          placeholder: "my_table",
          help: "Name of RisingWave table or materialized view.",
          showIf: (form) => form.source_type === "from",
        },
        {
          kind: "text",
          key: "as_query",
          label: "AS SELECT",
          required: (form) => form.source_type === "as",
          placeholder: "SELECT id, name, value FROM my_table WHERE condition = true",
          help: "Custom SELECT query to transform data before sinking.",
          showIf: (form) => form.source_type === "as",
        },
      ],
      note: "Specify the RisingWave source (table/MV) or write a custom query to transform data before sinking.",
    },
    {
      title: "Advanced Options",
      note: "Configure advanced sink behavior including commit intervals and retry policies.",
      fields: [
        {
          kind: "number",
          key: "commit_checkpoint_interval",
          label: "Commit Checkpoint Interval",
          placeholder: "10",
          help: "Number of RisingWave checkpoints between commits to ClickHouse (default: 10).",
        },
        {
          kind: "number",
          key: "max_retries",
          label: "Max Retries",
          placeholder: "3",
          help: "Maximum retry attempts on failure (default: 3).",
        },
      ],
    },
  ],
  generate: (form) => {
    const url = form.url || "http://clickhouse-server:8123"
    const database = form.database || "default"
    const table = form.table || "target_table"
    const user = form.user || "default"
    const password = form.password || "****"
    const type = form.type || "append-only"

    const withClauses = [
      `  connector = 'clickhouse'`,
      `  type = '${type}'`,
      `  clickhouse.url = '${url}'`,
      `  clickhouse.user = '${user}'`,
      `  clickhouse.password = '${password}'`,
      `  clickhouse.database = '${database}'`,
      `  clickhouse.table = '${table}'`,
    ]

    if (type === "upsert" && form.primary_key) {
      withClauses.push(`  primary_key = '${form.primary_key}'`)
    }

    if (form.force_append_only && type === "append-only") {
      withClauses.push(`  force_append_only = 'true'`)
    }

    if (form.commit_checkpoint_interval) {
      withClauses.push(`  commit_checkpoint_interval = ${form.commit_checkpoint_interval}`)
    }

    if (form.max_retries) {
      withClauses.push(`  retry.max_retries = ${form.max_retries}`)
    }

    let fromClause = ""
    if (form.source_type === "from" && form.from_source) {
      fromClause = `FROM ${form.from_source}`
    } else if (form.source_type === "as" && form.as_query) {
      fromClause = `AS ${form.as_query}`
    } else {
      fromClause = "FROM <your_source_table>"
    }

    const sinkName = `${table}_sink`
    const sinkSQL = `CREATE SINK ${sinkName}\n${fromClause}\nWITH (\n${withClauses.join(",\n")}\n);`

    return {
      sqlTabs: [{ id: "sink", label: "CREATE SINK", sql: sinkSQL }],
    }
  },
}

// Iceberg Sink Plugin
const icebergSinkPlugin: ConnectorPlugin = {
  id: "iceberg",
  kind: "sink",
  label: "Iceberg Sink",
  description: "Generate CREATE SINK for Apache Iceberg",
  steps: [
    {
      title: "Connection",
      fields: [
        {
          kind: "select",
          key: "connection_option",
          label: "Connection Setup",
          required: true,
          options: [
            { label: "Create New Connection", value: "new" },
            { label: "Use Existing Connection", value: "existing" },
          ],
          help: "Choose whether to use an existing CONNECTION or create a new one.",
        },
        {
          kind: "text",
          key: "existing_connection_name",
          label: "Existing Connection Name",
          required: (form) => form.connection_option === "existing",
          placeholder: "my_iceberg_conn",
          help: "Name of the existing Iceberg CONNECTION to use.",
          showIf: (form) => form.connection_option === "existing",
        },
        {
          kind: "text",
          key: "new_connection_name",
          label: "New Connection Name",
          required: (form) => form.connection_option === "new",
          placeholder: "my_iceberg_conn",
          help: "Name for the new Iceberg CONNECTION.",
          showIf: (form) => form.connection_option === "new",
        },
      ],
      note: "First, specify or create an Iceberg CONNECTION that defines storage and catalog configuration.",
    },
    {
      title: "Catalog Configuration",
      fields: [
        {
          kind: "select",
          key: "catalog_type",
          label: "Catalog Type",
          required: (form) => form.connection_option === "new",
          options: [
            { label: "AWS Glue", value: "glue" },
            { label: "REST", value: "rest" },
            { label: "Hive Metastore", value: "hive" },
            { label: "JDBC", value: "jdbc" },
            { label: "Filesystem (Testing)", value: "filesystem" },
          ],
          help: "Select the catalog type for metadata management.",
          showIf: (form) => form.connection_option === "new",
        },
        {
          kind: "text",
          key: "glue_catalog_id",
          label: "AWS Glue Catalog ID",
          placeholder: "123456789012",
          help: "Your AWS account ID.",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "glue",
        },
        {
          kind: "text",
          key: "rest_uri",
          label: "REST Catalog URI",
          required: (form) => form.connection_option === "new" && form.catalog_type === "rest",
          placeholder: "http://localhost:8181",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "rest",
        },
        {
          kind: "text",
          key: "rest_token",
          label: "REST Token",
          placeholder: "Optional OAuth2 token",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "rest",
        },
        {
          kind: "text",
          key: "hive_metastore_uri",
          label: "Hive Metastore URI",
          required: (form) => form.connection_option === "new" && form.catalog_type === "hive",
          placeholder: "thrift://localhost:9083",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "hive",
        },
        {
          kind: "text",
          key: "jdbc_uri",
          label: "JDBC URI",
          required: (form) => form.connection_option === "new" && form.catalog_type === "jdbc",
          placeholder: "jdbc:postgresql://localhost:5432/iceberg",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "jdbc",
        },
        {
          kind: "text",
          key: "jdbc_username",
          label: "JDBC Username",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "jdbc",
        },
        {
          kind: "password",
          key: "jdbc_password",
          label: "JDBC Password",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "jdbc",
        },
      ],
      note: "Configure the catalog that will manage Iceberg table metadata.",
      showIf: (form: any) => form.connection_option === "new",
    },
    {
      title: "Storage Configuration",
      fields: [
        {
          kind: "select",
          key: "storage_type",
          label: "Storage Backend",
          required: (form) => form.connection_option === "new",
          options: [
            { label: "AWS S3", value: "s3" },
            { label: "Google Cloud Storage", value: "gcs" },
            { label: "Azure Blob Storage", value: "azure" },
            { label: "MinIO", value: "minio" },
          ],
          help: "Select the object storage backend.",
          showIf: (form) => form.connection_option === "new",
        },
        {
          kind: "text",
          key: "warehouse_path",
          label: "Warehouse Path",
          required: (form) => form.connection_option === "new",
          placeholder: "s3://my-bucket/warehouse/ or gs://my-bucket/warehouse/",
          help: "Base path for Iceberg warehouse in object storage.",
          showIf: (form) => form.connection_option === "new",
        },
        {
          kind: "text",
          key: "s3_region",
          label: "AWS Region",
          required: (form) => form.connection_option === "new" && form.storage_type === "s3",
          placeholder: "us-west-2",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "s3",
        },
        {
          kind: "text",
          key: "s3_access_key",
          label: "AWS Access Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "s3",
        },
        {
          kind: "password",
          key: "s3_secret_key",
          label: "AWS Secret Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "s3",
        },
        {
          kind: "text",
          key: "gcs_credential_path",
          label: "GCS Credentials Path",
          placeholder: "/path/to/credentials.json",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "gcs",
        },
        {
          kind: "text",
          key: "azure_account_name",
          label: "Azure Account Name",
          required: (form) => form.connection_option === "new" && form.storage_type === "azure",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "azure",
        },
        {
          kind: "password",
          key: "azure_account_key",
          label: "Azure Account Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "azure",
        },
        {
          kind: "text",
          key: "minio_endpoint",
          label: "MinIO Endpoint",
          required: (form) => form.connection_option === "new" && form.storage_type === "minio",
          placeholder: "http://localhost:9000",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "minio",
        },
        {
          kind: "text",
          key: "minio_access_key",
          label: "MinIO Access Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "minio",
        },
        {
          kind: "password",
          key: "minio_secret_key",
          label: "MinIO Secret Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "minio",
        },
      ],
      note: "Configure the object storage where Iceberg data files will be stored.",
      showIf: (form: any) => form.connection_option === "new",
    },
    {
      title: "Sink Configuration",
      fields: [
        {
          kind: "text",
          key: "database_name",
          label: "Database Name",
          required: true,
          placeholder: "default",
          help: "Target Iceberg database name.",
        },
        {
          kind: "text",
          key: "table_name",
          label: "Table Name",
          required: true,
          placeholder: "my_table",
          help: "Target Iceberg table name.",
        },
        {
          kind: "select",
          key: "sink_mode",
          label: "Sink Mode",
          required: true,
          options: [
            { label: "Append-Only", value: "append-only" },
            { label: "Upsert", value: "upsert" },
          ],
          help: "Append-only for insert-only data, Upsert for updates/deletes.",
        },
        {
          kind: "text",
          key: "primary_key",
          label: "Primary Key",
          required: (form) => form.sink_mode === "upsert",
          placeholder: "user_id",
          help: "Comma-separated columns that uniquely identify rows.",
          showIf: (form) => form.sink_mode === "upsert",
        },
        {
          kind: "text",
          key: "partition_by",
          label: "Partition By",
          placeholder: "year(created_at), month(created_at)",
          help: "Optional partitioning using Iceberg transforms (year, month, day, hour, bucket, truncate).",
        },
      ],
      note: "Configure the target Iceberg table and sink behavior.",
    },
    {
      title: "Source",
      fields: [
        {
          kind: "select",
          key: "source_type",
          label: "Source Type",
          required: true,
          options: [
            { label: "FROM table/materialized view", value: "from" },
            { label: "AS SELECT query", value: "as" },
          ],
        },
        {
          kind: "text",
          key: "from_source",
          label: "FROM",
          required: (form) => form.source_type === "from",
          placeholder: "my_table",
          help: "Name of RisingWave table or materialized view.",
          showIf: (form) => form.source_type === "from",
        },
        {
          kind: "text",
          key: "as_query",
          label: "AS SELECT",
          required: (form) => form.source_type === "as",
          placeholder: "SELECT id, name, value FROM my_table WHERE condition = true",
          help: "Custom SELECT query to transform data before sinking.",
          showIf: (form) => form.source_type === "as",
        },
      ],
      note: "Specify the RisingWave source (table/MV) or write a custom query.",
    },
    {
      title: "Advanced Options",
      fields: [
        {
          kind: "checkbox",
          key: "force_append_only",
          label: "Force Append-Only",
          help: "Force append-only mode even for sources with primary keys.",
        },
        {
          kind: "number",
          key: "commit_checkpoint_interval",
          label: "Commit Checkpoint Interval",
          placeholder: "10",
          help: "Commit data every N checkpoints (default: 10).",
        },
        {
          kind: "checkbox",
          key: "exactly_once",
          label: "Exactly-Once Semantics",
          help: "Enable exactly-once delivery semantics (may impact performance).",
        },
      ],
      note: "Configure advanced sink behavior and performance tuning options.",
    },
  ],
  generate: (form) => {
    const errors: Record<string, string> = {}
    const sqlStatements: string[] = []
    const comments: string[] = []

    // Generate CONNECTION if creating new
    if (form.connection_option === "new" || !form.connection_option) {
      const connName = form.new_connection_name || "my_iceberg_conn"
      let connSql = `CREATE CONNECTION ${connName} WITH (\n  type = 'iceberg'`

      if (form.warehouse_path) {
        connSql += `,\n  warehouse.path = '${form.warehouse_path}'`
      }

      // Catalog configuration
      if (form.catalog_type === "glue") {
        connSql += `,\n  catalog.type = 'glue'`
        if (form.glue_catalog_id) connSql += `,\n  catalog.glue.id = '${form.glue_catalog_id}'`
      } else if (form.catalog_type === "rest") {
        connSql += `,\n  catalog.type = 'rest'`
        if (form.rest_uri) connSql += `,\n  catalog.uri = '${form.rest_uri}'`
        if (form.rest_token) connSql += `,\n  catalog.token = '${form.rest_token}'`
      } else if (form.catalog_type === "hive") {
        connSql += `,\n  catalog.type = 'hive'`
        if (form.hive_metastore_uri) connSql += `,\n  catalog.hive.metastore.uris = '${form.hive_metastore_uri}'`
      } else if (form.catalog_type === "jdbc") {
        connSql += `,\n  catalog.type = 'jdbc'`
        if (form.jdbc_uri) connSql += `,\n  catalog.uri = '${form.jdbc_uri}'`
        if (form.jdbc_username) connSql += `,\n  catalog.jdbc.user = '${form.jdbc_username}'`
        if (form.jdbc_password) connSql += `,\n  catalog.jdbc.password = '${form.jdbc_password}'`
      } else if (form.catalog_type === "filesystem") {
        connSql += `,\n  catalog.type = 'storage'`
      }

      // Storage configuration
      if (form.storage_type === "s3") {
        if (form.s3_region) connSql += `,\n  s3.region = '${form.s3_region}'`
        if (form.s3_access_key) connSql += `,\n  s3.access.key = '${form.s3_access_key}'`
        if (form.s3_secret_key) connSql += `,\n  s3.secret.key = '${form.s3_secret_key}'`
      } else if (form.storage_type === "gcs") {
        if (form.gcs_credential_path) connSql += `,\n  gcs.credential.path = '${form.gcs_credential_path}'`
      } else if (form.storage_type === "azure") {
        if (form.azure_account_name) connSql += `,\n  azblob.account.name = '${form.azure_account_name}'`
        if (form.azure_account_key) connSql += `,\n  azblob.account.key = '${form.azure_account_key}'`
      } else if (form.storage_type === "minio") {
        if (form.minio_endpoint) connSql += `,\n  s3.endpoint = '${form.minio_endpoint}'`
        if (form.minio_access_key) connSql += `,\n  s3.access.key = '${form.minio_access_key}'`
        if (form.minio_secret_key) connSql += `,\n  s3.secret.key = '${form.minio_secret_key}'`
      }

      connSql += `\n);`
      sqlStatements.push(connSql)
    }

    // Generate CREATE SINK statement
    const connectionName =
      form.connection_option === "existing"
        ? form.existing_connection_name
        : form.new_connection_name || "my_iceberg_conn"
    const database = form.database_name || "default"
    const table = form.table_name || "my_table"
    const sinkMode = form.sink_mode || "append-only"
    const sinkName = `${table}_sink`

    let fromClause = ""
    if (form.source_type === "from" && form.from_source) {
      fromClause = `FROM ${form.from_source}`
    } else if (form.source_type === "as" && form.as_query) {
      fromClause = `AS ${form.as_query}`
    } else {
      fromClause = "FROM <your_source_table>"
    }

    const withClauses = [
      `  connector = 'iceberg'`,
      `  type = '${sinkMode}'`,
      `  database.name = '${database}'`,
      `  table.name = '${table}'`,
    ]

    if (connectionName) {
      withClauses.push(`  iceberg.connection = '${connectionName}'`)
    }

    if (sinkMode === "upsert" && form.primary_key) {
      withClauses.push(`  primary_key = '${form.primary_key}'`)
    }

    if (form.force_append_only) {
      withClauses.push(`  force_append_only = 'true'`)
    }

    if (form.exactly_once) {
      withClauses.push(`  is_exactly_once = 'true'`)
    }

    let sinkSql = `CREATE SINK ${sinkName}\n${fromClause}\nWITH (\n${withClauses.join(",\n")}\n)`

    if (form.partition_by) {
      sinkSql += `\nPARTITIONED BY (${form.partition_by})`
    }

    sinkSql += `;`
    sqlStatements.push(sinkSql)

    const finalSql = sqlStatements.join("\n\n")

    return {
      sqlTabs: [{ id: "sink", label: "CREATE SINK", sql: finalSql }],
      errors,
    }
  },
}

// Iceberg Table Plugin
const icebergTablePlugin: ConnectorPlugin = {
  id: "iceberg-table",
  kind: "table" as any,
  label: "Iceberg Table",
  description: "Create internal Iceberg tables managed by RisingWave",
  steps: [
    {
      title: "Connection",
      fields: [
        {
          kind: "select",
          key: "connection_option",
          label: "Connection Setup",
          required: true,
          options: [
            { label: "Create New Connection", value: "new" },
            { label: "Use Existing Connection", value: "existing" },
          ],
          help: "Choose whether to use an existing CONNECTION or create a new one.",
        },
        {
          kind: "text",
          key: "existing_connection_name",
          label: "Existing Connection Name",
          required: (form) => form.connection_option === "existing",
          placeholder: "my_iceberg_conn",
          help: "Name of the existing Iceberg CONNECTION to use.",
          showIf: (form) => form.connection_option === "existing",
        },
        {
          kind: "text",
          key: "new_connection_name",
          label: "New Connection Name",
          required: (form) => form.connection_option === "new",
          placeholder: "my_iceberg_conn",
          help: "Name for the new Iceberg CONNECTION.",
          showIf: (form) => form.connection_option === "new",
        },
      ],
      note: "First, specify or create an Iceberg CONNECTION that defines storage and catalog configuration.",
    },
    {
      title: "Catalog Configuration",
      fields: [
        {
          kind: "select",
          key: "catalog_type",
          label: "Catalog Type",
          required: (form) => form.connection_option === "new",
          options: [
            { label: "Built-in (Hosted Catalog)", value: "hosted" },
            { label: "JDBC", value: "jdbc" },
            { label: "AWS Glue", value: "glue" },
            { label: "REST", value: "rest" },
          ],
          help: "Select the catalog type for metadata management.",
          showIf: (form) => form.connection_option === "new",
        },
        {
          kind: "text",
          key: "jdbc_uri",
          label: "JDBC URI",
          required: (form) => form.connection_option === "new" && form.catalog_type === "jdbc",
          placeholder: "jdbc:postgresql://localhost:5432/mydb",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "jdbc",
        },
        {
          kind: "text",
          key: "jdbc_username",
          label: "JDBC Username",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "jdbc",
        },
        {
          kind: "password",
          key: "jdbc_password",
          label: "JDBC Password",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "jdbc",
        },
        {
          kind: "text",
          key: "glue_catalog_id",
          label: "AWS Glue Catalog ID",
          placeholder: "123456789012",
          help: "Your AWS account ID.",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "glue",
        },
        {
          kind: "text",
          key: "rest_uri",
          label: "REST Catalog URI",
          required: (form) => form.connection_option === "new" && form.catalog_type === "rest",
          placeholder: "http://localhost:8181",
          showIf: (form) => form.connection_option === "new" && form.catalog_type === "rest",
        },
      ],
      note: "Configure the catalog that will manage table metadata.",
      showIf: (form: any) => form.connection_option === "new",
    },
    {
      title: "Storage Configuration",
      fields: [
        {
          kind: "select",
          key: "storage_type",
          label: "Storage Backend",
          required: (form) => form.connection_option === "new",
          options: [
            { label: "AWS S3", value: "s3" },
            { label: "Google Cloud Storage", value: "gcs" },
            { label: "Azure Blob Storage", value: "azure" },
            { label: "MinIO", value: "minio" },
          ],
          help: "Select the object storage backend.",
          showIf: (form) => form.connection_option === "new",
        },
        {
          kind: "text",
          key: "warehouse_path",
          label: "Warehouse Path",
          required: (form) => form.connection_option === "new",
          placeholder: "s3://my-bucket/warehouse/ or gs://my-bucket/warehouse/",
          help: "Base path for Iceberg warehouse in object storage.",
          showIf: (form) => form.connection_option === "new",
        },
        {
          kind: "text",
          key: "s3_region",
          label: "AWS Region",
          required: (form) => form.connection_option === "new" && form.storage_type === "s3",
          placeholder: "us-west-2",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "s3",
        },
        {
          kind: "text",
          key: "s3_access_key",
          label: "AWS Access Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "s3",
        },
        {
          kind: "password",
          key: "s3_secret_key",
          label: "AWS Secret Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "s3",
        },
        {
          kind: "text",
          key: "gcs_credential_path",
          label: "GCS Credentials Path",
          placeholder: "/path/to/credentials.json",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "gcs",
        },
        {
          kind: "text",
          key: "azure_account_name",
          label: "Azure Account Name",
          required: (form) => form.connection_option === "new" && form.storage_type === "azure",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "azure",
        },
        {
          kind: "password",
          key: "azure_account_key",
          label: "Azure Account Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "azure",
        },
        {
          kind: "text",
          key: "minio_endpoint",
          label: "MinIO Endpoint",
          required: (form) => form.connection_option === "new" && form.storage_type === "minio",
          placeholder: "http://localhost:9000",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "minio",
        },
        {
          kind: "text",
          key: "minio_access_key",
          label: "MinIO Access Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "minio",
        },
        {
          kind: "password",
          key: "minio_secret_key",
          label: "MinIO Secret Key",
          showIf: (form) => form.connection_option === "new" && form.storage_type === "minio",
        },
        {
          kind: "number",
          key: "commit_checkpoint_interval",
          label: "Commit Checkpoint Interval",
          placeholder: "10",
          help: "Commit data every N checkpoints (optional).",
          showIf: (form) => form.connection_option === "new",
        },
      ],
      note: "Configure the object storage where Iceberg data files will be stored.",
      showIf: (form: any) => form.connection_option === "new",
    },
    {
      title: "Table Definition",
      fields: [
        {
          kind: "text",
          key: "table_name",
          label: "Table Name",
          required: true,
          placeholder: "my_iceberg_table",
          help: "Name of the Iceberg table to create.",
        },
        {
          kind: "text",
          key: "database_name",
          label: "Database Name",
          placeholder: "default",
          help: "Optional database/schema name. If not specified, uses session default.",
        },
        {
          kind: "text",
          key: "partition_by",
          label: "Partition By",
          placeholder: "year(created_at), month(created_at)",
          help: "Optional partitioning strategy using Iceberg transform functions (e.g., year, month, day, hour, bucket, truncate).",
        },
      ],
      note: "Define the table structure and partitioning strategy. You can insert data using standard INSERT statements.",
    },
  ],
  generate: (form) => {
    const errors: Record<string, string> = {}
    const sqlStatements: string[] = []
    const comments: string[] = []

    // Generate CONNECTION if creating new
    if (form.connection_option === "new" || !form.connection_option) {
      const connName = form.new_connection_name || "my_iceberg_conn"
      let connSql = `CREATE CONNECTION ${connName} WITH (\n  type = 'iceberg'`

      if (form.warehouse_path) {
        connSql += `,\n  warehouse.path = '${form.warehouse_path}'`
      }

      // Catalog configuration
      if (form.catalog_type === "glue") {
        connSql += `,\n  catalog.type = 'glue'`
        if (form.glue_catalog_id) connSql += `,\n  catalog.glue.id = '${form.glue_catalog_id}'`
      } else if (form.catalog_type === "rest") {
        connSql += `,\n  catalog.type = 'rest'`
        if (form.rest_uri) connSql += `,\n  catalog.uri = '${form.rest_uri}'`
        if (form.rest_token) connSql += `,\n  catalog.token = '${form.rest_token}'`
      } else if (form.catalog_type === "hive") {
        connSql += `,\n  catalog.type = 'hive'`
        if (form.hive_metastore_uri) connSql += `,\n  catalog.hive.metastore.uris = '${form.hive_metastore_uri}'`
      } else if (form.catalog_type === "jdbc") {
        connSql += `,\n  catalog.type = 'jdbc'`
        if (form.jdbc_uri) connSql += `,\n  catalog.uri = '${form.jdbc_uri}'`
        if (form.jdbc_username) connSql += `,\n  catalog.jdbc.user = '${form.jdbc_username}'`
        if (form.jdbc_password) connSql += `,\n  catalog.jdbc.password = '${form.jdbc_password}'`
      } else if (form.catalog_type === "hosted") {
        connSql += `,\n  catalog.type = 'hosted'`
      }

      // Storage configuration
      if (form.storage_type === "s3") {
        if (form.s3_region) connSql += `,\n  s3.region = '${form.s3_region}'`
        if (form.s3_access_key) connSql += `,\n  s3.access.key = '${form.s3_access_key}'`
        if (form.s3_secret_key) connSql += `,\n  s3.secret.key = '${form.s3_secret_key}'`
      } else if (form.storage_type === "gcs") {
        if (form.gcs_credential_path) connSql += `,\n  gcs.credential.path = '${form.gcs_credential_path}'`
      } else if (form.storage_type === "azure") {
        if (form.azure_account_name) connSql += `,\n  azblob.account.name = '${form.azure_account_name}'`
        if (form.azure_account_key) connSql += `,\n  azblob.account.key = '${form.azure_account_key}'`
      } else if (form.storage_type === "minio") {
        if (form.minio_endpoint) connSql += `,\n  s3.endpoint = '${form.minio_endpoint}'`
        if (form.minio_access_key) connSql += `,\n  s3.access.key = '${form.minio_access_key}'`
        if (form.minio_secret_key) connSql += `,\n  s3.secret.key = '${form.minio_secret_key}'`
      }

      connSql += `\n);`
      sqlStatements.push(connSql)
    }

    // Generate CREATE TABLE statement
    const connectionName =
      form.connection_option === "existing"
        ? form.existing_connection_name
        : form.new_connection_name || "my_iceberg_conn"

    // Always set the connection via session variable
    sqlStatements.push(`SET iceberg_engine_connection = '${connectionName}';`)

    const tableName = form.table_name || "my_iceberg_table"
    const fullTableName = form.database_name ? `${form.database_name}.${tableName}` : tableName

    let withClause = ""
    const withOptions = []
    if (form.commit_checkpoint_interval) {
      withOptions.push(`commit_checkpoint_interval = ${form.commit_checkpoint_interval}`)
    }
    if (form.partition_by) {
      withOptions.push(`partition_by = '${form.partition_by}'`)
    }
    if (withOptions.length > 0) {
      withClause = `\nWITH (${withOptions.join(", ")})`
    }

    const tableSql = `CREATE TABLE ${fullTableName} (\n  -- Define your columns here\n  -- Example:\n  -- id BIGINT,\n  -- name VARCHAR,\n  -- created_at TIMESTAMP\n)${withClause} ENGINE = iceberg;`

    // If partition_by is specified in form, it's already included in withClause.
    // If only partition_by is provided without commit_checkpoint_interval, withClause will be constructed correctly.
    // We need to ensure partition_by is appended correctly if it's the ONLY option or the LAST option.
    // The current logic correctly handles this by constructing the withOptions array.

    // The original logic for partition_by in icebergTablePlugin was:
    // if (form.partition_by) {
    //   tableSql += `\nPARTITIONED BY (${form.partition_by})`
    // }
    // This was separate from the WITH clause. The update needs to integrate it.

    // Let's refine the logic to ensure partition_by is handled correctly.
    // The current `withClause` logic correctly integrates `partition_by`.
    // The `PARTITIONED BY` clause is an Iceberg specific syntax, and it appears that the `WITH` clause in RisingWave is used to pass configuration options, not for partitioning syntax itself.
    // However, looking at the prompt again, it suggests modifying `withClause` to include `partition_by`.
    // It's possible that `partition_by` in the `WITH` clause is the correct way to configure it for the Iceberg connector in RisingWave.
    // The existing code `tableSql += \nPARTITIONED BY (${form.partition_by})` might be redundant or incorrect if `partition_by` is meant to be a WITH option.
    // Assuming the update directive implies `partition_by` should be in the `WITH` clause, the current `withOptions` construction is correct.

    sqlStatements.push(tableSql)

    comments.push(`-- After creating the table, insert data using:`)
    comments.push(`-- INSERT INTO ${fullTableName} VALUES (...);`)
    comments.push(`-- `)
    comments.push(`-- Query the table:`)
    comments.push(`-- SELECT * FROM ${fullTableName};`)
    comments.push(`-- `)
    comments.push(`-- Time travel (query specific snapshot):`)
    comments.push(`-- SELECT * FROM ${fullTableName} FOR SYSTEM_TIME AS OF '2024-01-01 00:00:00';`)
    comments.push(`-- SELECT * FROM ${fullTableName} FOR SYSTEM_VERSION AS OF 1234567890;`)

    const finalSql = sqlStatements.join("\n\n") + (comments.length > 0 ? "\n\n" + comments.join("\n") : "")

    return {
      sqlTabs: [{ id: "main", label: "CREATE TABLE", sql: finalSql }],
      errors,
    }
  },
}

export const connectorRegistry: ConnectorPlugin[] = [
  kafkaSourcePlugin,
  postgresCdcPlugin,
  mysqlCdcPlugin,
  sqlServerCdcPlugin, // Added SQL Server CDC
  webhookSourcePlugin, // Re-added webhookSourcePlugin
  clickhouseSinkPlugin,
  icebergSinkPlugin, // Re-added Iceberg Sink plugin
  icebergTablePlugin,
]
