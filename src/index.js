// Parse the decoded text of an AAMVA PDF417 driver license / ID barcode.
const NAMES = { DAQ: "license_number", DCS: "family_name", DAC: "first_name", DAD: "middle_name", DBB: "date_of_birth",
  DBA: "expiry_date", DBD: "issue_date", DBC: "sex", DAG: "street", DAI: "city", DAJ: "state",
  DAK: "postal_code", DCG: "country", DAU: "height", DAY: "eye_color", DAZ: "hair_color", DCF: "document_discriminator" };
const DATES = new Set(["DBB", "DBA", "DBD"]);

function iso(value, canada) {
  if (!/^\d{8}$/.test(value)) return null;
  const [y, m, d] = canada ? [value.slice(0, 4), value.slice(4, 6), value.slice(6)] : [value.slice(4), value.slice(0, 2), value.slice(2, 4)];
  if (Number(m) < 1 || Number(m) > 12 || Number(d) < 1 || Number(d) > 31) return null;
  return `${y}-${m}-${d}`;
}

export function parseAamva(text) {
  const i = text.indexOf("ANSI ");
  if (!text.startsWith("@") || i < 0) return { ok: false, error: "not an AAMVA compliance header" };
  const h = text.slice(i + 5);
  if (h.length < 16 || !/^\d{6}/.test(h)) return { ok: false, error: "header is too short" };
  const header = { iin: h.slice(0, 6), aamva_version: Number(h.slice(6, 8)), jurisdiction_version: Number(h.slice(8, 10)), entries: Number(h.slice(10, 12)) };
  let pos = i + 5 + 12;
  const subfiles = {};
  for (let n = 0; n < header.entries; n++) {
    const d = text.slice(pos, pos + 10);
    if (d.length < 10 || !/^\d{8}$/.test(d.slice(2))) return { ok: false, error: "subfile directory is damaged", header };
    const off = Number(d.slice(2, 6));
    subfiles[d.slice(0, 2)] = text.slice(off, off + Number(d.slice(6, 10)));
    pos += 10;
  }
  const body = subfiles.DL || subfiles.ID;
  if (body === undefined) return { ok: false, error: "no DL or ID subfile", header };
  const raw = {};
  for (const el of body.slice(2).split(/[\n\r]/)) {
    if (el.length >= 3 && /^D[A-Z]{2}/.test(el.slice(0, 3))) raw[el.slice(0, 3)] = el.slice(3).trim();
  }
  const canada = raw.DCG === "CAN";
  const record = {};
  for (const [code, name] of Object.entries(NAMES)) {
    if (code in raw) record[name] = DATES.has(code) ? iso(raw[code], canada) : raw[code];
  }
  if ("sex" in record) record.sex = { 1: "M", 2: "F", 9: "X" }[record.sex] ?? record.sex;
  return { ok: true, header, record, raw };
}
