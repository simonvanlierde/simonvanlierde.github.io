// Reads the metadata fields used by cards; contexts remain data and are never fetched or evaluated.

function httpsUrl(value, field) {
  const raw = typeof value === "string" ? value : value?.["@id"];
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error(`${field} must be an HTTPS URL`);
  return url.href;
}

function doiUrl(identifier) {
  const value = typeof identifier === "string" ? identifier : (identifier?.value ?? identifier?.["@id"]);
  if (typeof value !== "string") return undefined;
  const doi = value.replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "");
  if (/^10\.\d{4,9}\/[^\s<>"?#\\]+$/i.test(doi) && !/(?:^|\/)(?:\.|%2e){1,2}(?:\/|$)/i.test(doi)) {
    return `https://doi.org/${doi}`;
  }
  if (/^(?:doi:|10\.)|doi\.org\//i.test(value) || identifier?.propertyID?.toLowerCase() === "doi") {
    throw new Error("identifier contains an invalid DOI");
  }
  return undefined;
}

function text(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("bibliographic fields must be nonempty text");
  return value;
}

function isoDate(value) {
  const date = text(value);
  const partial = /^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/.test(date);
  if (
    !partial &&
    (!/^\d{4}-\d{2}-\d{2}(?:T.+)?$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date.slice(0, 10)).toISOString().slice(0, 10) !== date.slice(0, 10))
  ) {
    throw new Error("datePublished must be an ISO date or timestamp");
  }
  return date;
}

/** Public bibliographic fields, version, DOI and licence; malformed or empty metadata throws. */
export function parseCodemeta(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("CodeMeta must be an object");
  const result = {};
  if (raw.name !== undefined) result.name = text(raw.name);
  if (raw.author !== undefined) {
    const authors = (Array.isArray(raw.author) ? raw.author : [raw.author]).filter((author) => {
      const types = [author?.["@type"] ?? author?.type].flat();
      return !types.some((type) => ["Role", "https://schema.org/Role", "http://schema.org/Role"].includes(type));
    });
    result.author = authors.map((author) => {
      if (!author || typeof author !== "object" || Array.isArray(author)) throw new Error("author must be an object");
      const names = Object.fromEntries(
        ["name", "givenName", "familyName"]
          .filter((key) => author[key] !== undefined)
          .map((key) => [key, text(author[key])]),
      );
      if (!Object.keys(names).length) throw new Error("author must have a name");
      return names;
    });
    if (!result.author.length) throw new Error("author must not be empty");
  }
  if (raw.datePublished !== undefined) result.datePublished = isoDate(raw.datePublished);
  if (raw.version !== undefined) {
    if (typeof raw.version !== "string" || !/^[a-z\d][a-z\d.+_-]{0,99}$/i.test(raw.version)) {
      throw new Error("version must be a short version string");
    }
    result.version = raw.version;
  }
  const identifiers = Array.isArray(raw.identifier) ? raw.identifier : [raw.identifier];
  const dois = identifiers.map(doiUrl).filter(Boolean);
  if (dois.length) result.doi = dois[0];
  if (raw.license !== undefined) {
    const licenses = [
      ...new Set(
        (Array.isArray(raw.license) ? raw.license : [raw.license]).map((license) => httpsUrl(license, "license")),
      ),
    ];
    if (!licenses.length) throw new Error("license must not be empty");
    result.license = licenses.length === 1 ? licenses[0] : licenses;
  }
  if (!Object.keys(result).length) throw new Error("CodeMeta has no bibliographic fields, version, DOI or licence");
  return result;
}

const schemaContexts = ["https://schema.org", "https://schema.org/", "http://schema.org", "http://schema.org/"];
const siteHost = "simonvanlierde.com";

/** Throws on keywords that could reshape the page graph and on ids that are relative or name this site's nodes. */
function checkGraphSafe(value) {
  if (Array.isArray(value)) return value.forEach(checkGraphSafe);
  if (!value || typeof value !== "object") return;
  for (const [key, inner] of Object.entries(value)) {
    if (["@context", "@graph", "@included", "@reverse"].includes(key))
      throw new Error(`schema.jsonld must not use ${key}`);
    // A relative id resolves against the page, so it could also name a site node.
    if (key === "@id" && (typeof inner !== "string" || !URL.canParse(inner) || new URL(inner).hostname === siteHost)) {
      throw new Error("schema.jsonld @id must be an absolute URL outside this site");
    }
    checkGraphSafe(inner);
  }
}

function contributor(node) {
  if (!node || typeof node !== "object" || Array.isArray(node)) throw new Error("contributor must be an object");
  if (!["Person", "Organization"].includes(node["@type"]))
    throw new Error("contributor must be a Person or Organization");
  const result = { "@type": node["@type"] };
  if (node["@id"] !== undefined) result["@id"] = httpsUrl(node["@id"], "contributor @id");
  for (const key of ["name", "givenName", "familyName"]) if (node[key] !== undefined) result[key] = text(node[key]);
  if (!result.name && !result.familyName) throw new Error("contributor must have a name");
  return result;
}

/**
 * The fields of a repository's `schema.jsonld` (citesync export) that the site does not set itself:
 * `datePublished` and `contributor`. The node is embedded in a page, so anything malformed throws.
 */
export function parseSchemaJsonld(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("schema.jsonld must be an object");
  const { "@context": context, "@id": _id, ...node } = raw;
  if (!schemaContexts.includes(context)) throw new Error("schema.jsonld @context must be https://schema.org");
  if (!["SoftwareSourceCode", "SoftwareApplication"].includes(node["@type"])) {
    throw new Error("schema.jsonld @type must be SoftwareSourceCode or SoftwareApplication");
  }
  checkGraphSafe(node);
  const result = {};
  if (node.datePublished !== undefined) result.datePublished = isoDate(node.datePublished);
  if (node.contributor !== undefined) {
    result.contributor = [node.contributor].flat().map(contributor);
  }
  return result;
}
