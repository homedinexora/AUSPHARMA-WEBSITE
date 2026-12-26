/**
 * One-off import of the ERP product master (JSON rows: ITEMID, ITEMNAME, BRAND, PACK, CLASSIFICATION, …)
 * plus facts confirmed from approved artwork/inserts. Everything is imported as DRAFT: nothing is public
 * until QA publishes it in the admin.
 *
 * Usage: set -a; . ./.env.local; set +a; npx tsx scripts/import-master.ts <master.json> [--inserts]
 *
 * WARNING: re-running overwrites name, composition, pack and CONFIRMED fields of existing products
 * (status is never changed). Once staff edit products in /admin, use the admin instead of this script.
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { put } from "@vercel/blob";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { sql } from "drizzle-orm";
import * as schema from "../db/schema";
import { parseInsert } from "../lib/insert-parser";

type Row = Record<string, string | null>;
const db = drizzle(neon(process.env.DATABASE_URL!), { schema });
const { manufacturers, products, pilVersions, auditLog } = schema;
const ACTOR = "import:master-2026-11-04";

/** Manufacturing sites confirmed from approved artwork / inserts (not from the ERP column). */
const SITES = [
  {
    id: "MFR-WINDLAS-P2",
    legalName: "Windlas Biotech Limited (Plant-2)",
    address: "Khasra No. 141 to 143 & 145, Mohabewala Industrial Area",
    city: "Dehradun",
    state: "Uttarakhand",
    pinCode: "248110",
    licenceNumbers: "34/UA/2013",
  },
  {
    id: "MFR-PURECURE",
    legalName: "Pure & Cure Healthcare Pvt. Ltd. (A subsidiary of Akums Drugs & Pharmaceuticals Ltd.)",
    address: "Plot No. 26A, 27-30, Sector-8A, I.I.E., SIDCUL, Ranipur",
    city: "Haridwar",
    state: "Uttarakhand",
    pinCode: "249403",
    licenceNumbers: "31/UA/2013",
  },
  {
    id: "MFR-MALIK",
    legalName: "Malik Lifesciences Pvt. Ltd. (A subsidiary of Akums Drugs & Pharmaceuticals Ltd.)",
    address: "Plot No. 16, Vardhman Indl. Estate, Vill- Bahadarpur Saini, N.H.58",
    city: "Haridwar",
    state: "Uttarakhand",
    pinCode: "247667",
    licenceNumbers: "48/UA/SC/P-2013",
  },
  {
    // Akums' own loan licence (LL), made at the Pure & Cure SIDCUL plant; Bone Plus XT from Nov 2026.
    id: "MFR-AKUMS-LL",
    legalName: "Akums Drugs & Pharmaceuticals Ltd.",
    address: "At: Plot No. 26A, 27-30, Sector-8A, I.I.E., SIDCUL, Ranipur", // "At:" as printed on the loan-licence cartons
    city: "Haridwar",
    state: "Uttarakhand",
    pinCode: "249403",
    licenceNumbers: "8/UA/LL/SC/P-2014",
  },
  {
    // Akums' own plant, as printed on the AQURIS PARASYP 250 label (Nov 2026).
    id: "MFR-AKUMS-P22",
    legalName: "Akums Drugs & Pharmaceuticals Ltd.",
    address: "Plot No. 22, Sector-6A, I.I.E., SIDCUL, Ranipur",
    city: "Haridwar",
    state: "Uttarakhand",
    pinCode: "249403",
    licenceNumbers: "123/UA/2007",
  },
  {
    // Akums' own plant, as printed on the AUSPARA 650 carton (Dec 2026).
    id: "MFR-AKUMS-P19",
    legalName: "Akums Drugs & Pharmaceuticals Ltd.",
    address: "Plot No. 19, 20, 21, Sector-6A, I.I.E., SIDCUL, Ranipur",
    city: "Haridwar",
    state: "Uttarakhand",
    pinCode: "249403",
    licenceNumbers: "10/UA/2004",
  },
];

/** Per-SKU facts read from approved carton artwork (QR/barcode, licence, cautions) and inserts. */
// Windlas label classes as printed (set Nov 2026): Austeneptin M / Ausvilda M = G_RX, Ausdapa 10 / Ausvilda 50 = RX,
// Ausglimer MV1 / MV2 = H_G (Rx + Schedule H box + Schedule G box, as on GLUCOBIT-GM 2).
const CONFIRMED: Record<string, Partial<typeof products.$inferInsert>> = {
  AUS0093: {
    composition: "Each film coated tablet contains: Dapagliflozin Propanediol Monohydrate IP eq. to Dapagliflozin 10 mg. Colour: Ferric Oxide Yellow USP-NF & Titanium Dioxide IP", // from the approved carton
    gtin: "8906219880018", manufacturerId: "MFR-WINDLAS-P2", manufacturingLicenceNo: "34/UA/2013", schedule: "RX", packImageBlob: "/packs/8906219880018.webp", storage: "Store protected from light & moisture, at a temperature not exceeding 25°C." },
  AUS0094: {
    gtin: "8906219880025", manufacturerId: "MFR-WINDLAS-P2", manufacturingLicenceNo: "34/UA/2013", schedule: "H_G", packImageBlob: "/packs/8906219880025.webp",
    composition: "Each uncoated bilayered tablet contains: Voglibose IP 0.2 mg; Glimepiride IP 1 mg; Metformin Hydrochloride IP 500 mg (as sustained release form). Colour: Sunset Yellow Lake", // from the approved carton
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  AUS0095: {
    gtin: "8906219880032", manufacturerId: "MFR-WINDLAS-P2", manufacturingLicenceNo: "34/UA/2013", schedule: "H_G", packImageBlob: "/packs/8906219880032.webp",
    composition: "Each uncoated bilayered tablet contains: Voglibose IP 0.2 mg; Glimepiride IP 2 mg; Metformin Hydrochloride IP 500 mg (as sustained release form). Colour: Ferric Oxide Red USP-NF", // from the approved carton
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  AUS0092: {
    gtin: "8906219880049", manufacturerId: "MFR-WINDLAS-P2", manufacturingLicenceNo: "34/UA/2013", schedule: "G_RX", packImageBlob: "/packs/8906219880049.webp",
    composition: "Each uncoated bilayered tablet contains: Teneligliptin Hydrobromide Hydrate IP equivalent to Teneligliptin 20 mg; Metformin Hydrochloride IP 500 mg (as prolonged-release form). Colour: Ferric Oxide Yellow USP-NF (in Teneligliptin layer)", // from the approved carton
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  AUS0098: {
    gtin: "8906219880063", manufacturerId: "MFR-WINDLAS-P2", manufacturingLicenceNo: "34/UA/2013", schedule: "RX", packImageBlob: "/packs/8906219880063.webp",
    composition: "Each uncoated tablet contains: Vildagliptin IP 50 mg", // from the approved carton
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  // Cartons received 2026-11-04 (barcode + QR decoded; licence/manufacturer/storage read from panels).
  // ACEELO and ACEELO PS are NSAIDs (confirmed by AUSPHARMA); ACEELO's ERP category is MUSCLE RELAXANT.
  ACE0943: {
    therapy: "pain-fever-inflammation",
    composition: "Each film coated tablet contains: Aceclofenac IP 100 mg; Paracetamol IP 325 mg; Chlorzoxazone USP 250 mg. Colours: Sunset Yellow FCF & Titanium Dioxide IP", // from the approved insert
    gtin: "8906219880247", manufacturerId: "MFR-PURECURE", manufacturingLicenceNo: "31/UA/2013", schedule: "H", packImageBlob: "/packs/8906219880247.webp", storage: "Store protected from light & moisture, at a temperature not exceeding 30°C." },
  ACE0949: {
    therapy: "pain-fever-inflammation",
    composition: "Each film coated tablet contains: Aceclofenac IP 100 mg; Paracetamol IP 325 mg; Serratiopeptidase IP 15 mg (as enteric coated granules equivalent to enzyme activity 30,000 units). Colours: Sunset Yellow FCF & Titanium Dioxide IP", // from the approved insert
    gtin: "8906219880254", manufacturerId: "MFR-PURECURE", manufacturingLicenceNo: "51/UA/SC/P-2013", schedule: "H", packImageBlob: "/packs/8906219880254.webp", storage: "Store protected from light & moisture, at a temperature not exceeding 30°C." },
  AUS0090: {
    composition: "Each film coated tablet contains: Cilnidipine IP 10 mg. Colour: Titanium Dioxide IP", // from the approved mono carton (Nov 2026)
    gtin: "8906219880070", manufacturerId: "MFR-PURECURE", manufacturingLicenceNo: "31/UA/2013", schedule: "RX", packImageBlob: "/packs/8906219880070.webp", storage: "Store protected from light & moisture, at a temperature not exceeding 30°C." },
  AQU0447: {
    composition: "Each film coated tablet contains: Amoxycillin Trihydrate IP eq. to Amoxycillin 500 mg; Potassium Clavulanate Diluted IP eq. to Clavulanic Acid 125 mg. Colour: Titanium Dioxide IP", // from the approved insert
    gtin: "8906219880186", manufacturerId: "MFR-MALIK", manufacturingLicenceNo: "48/UA/SC/P-2013", schedule: "H", packImageBlob: "/packs/8906219880186.webp", storage: "Store protected from light & moisture, at a temperature not exceeding 25°C." },
  AUS0099: {
    composition: "Each uncoated sustained release tablet contains: Metformin Hydrochloride IP 1000 mg", // from the approved mono carton (Nov 2026)
    gtin: "8906219880148", manufacturerId: "MFR-PURECURE", manufacturingLicenceNo: "31/UA/2013", schedule: "G", packImageBlob: "/packs/8906219880148.webp", storage: "Store protected from light & moisture, at a temperature not exceeding 30°C." },
  // Bone Plus 500 = CALVITD3 renamed on pack (confirmed by AUSPHARMA). Schedule not printed: left unset.
  AQU0486: {
    gtin: "8906219880193",
    brandName: "AQURIS BONE PLUS 500 TAB 15'S",
    composition:
      "Each film coated tablet contains: 1.25 g of Calcium Carbonate from an Organic Source (Oyster Shell) equivalent to Elemental Calcium 500 mg; Cholecalciferol IP (Vitamin D3) 250 IU (As Stabilized Form)",
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "51/UA/SC/P-2013",
    schedule: "OTC", // confirmed by AUSPHARMA
    packImageBlob: "/packs/8906219880193.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  // Revised foil, mono and outer carton (2026-11-13): made by Akums under loan licence 8/UA/LL/SC/P-2014.
  "AQU-NEW-BPXT": {
    gtin: "8906219880223",
    schedule: "OTC", // AUSPHARMA sells the Bone health range OTC (2026-11-17)
    composition:
      "Each film coated tablet contains: Calcium Carbonate IP 1250 mg eq. to Elemental Calcium 500 mg; Vitamin D3 IP 2000 IU; Mecobalamin IP (Methylcobalamin) 1500 mcg; L-Methylfolate Calcium 1 mg; Pyridoxal-5-Phosphate 20 mg. Colours: Red Oxide of Iron & Titanium Dioxide IP", // from the revised cartons
    manufacturerId: "MFR-AKUMS-LL",
    manufacturingLicenceNo: "8/UA/LL/SC/P-2014",
    packImageBlob: "/packs/8906219880223.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  // Bone Plus CT and HD: foil, mono and outer carton received 2026-11-11; barcode + QR decoded.
  "AQU-NEW-BPCT": {
    gtin: "8906219880216",
    schedule: "OTC", // AUSPHARMA sells the Bone health range OTC (2026-11-17)
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "51/UA/SC/P-2013",
    packImageBlob: "/packs/8906219880216.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  "AQU-NEW-BPHD": {
    gtin: "8906219880209",
    schedule: "OTC", // AUSPHARMA sells the Bone health range OTC (2026-11-17)
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "51/UA/SC/P-2013",
    packImageBlob: "/packs/8906219880209.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  // GTINs issued by GS1 (pending approval) on 2026-11-28; packs to carry the barcode + QR from AUSPHARMA.
  // Website mock-ups (scripts/make-mockup.py, specs in scripts/mockup-specs/) laid out from the previous artworks.
  // Manufacturer, licence and schedule as printed on the artworks; published 2026-11-28.
  AQU0448: { gtin: "8906219880315", packImageBlob: "/packs/8906219880315.webp", // label prints no schedule
    manufacturerId: "MFR-AKUMS-P22", manufacturingLicenceNo: "123/UA/2007" },
  AQU0483: { gtin: "8906219880308", packImageBlob: "/packs/8906219880308.webp", therapy: "dermatology",
    manufacturerId: "MFR-MALIK", manufacturingLicenceNo: "48/UA/SC/P-2013", schedule: "H" },
  AQU0457: { gtin: "8906219880292", packImageBlob: "/packs/8906219880292.webp",
    manufacturerId: "MFR-PURECURE", manufacturingLicenceNo: "31/UA/2013", schedule: "H" },
  // Pack shot from Malik mono carton R3 (150 x 15 x 90), corrected for the website: "aquris Azithcin 250®" and
  // "1 x 6 Tablets" (the R3 carton prints "aquris®" and 1 x 15). Its "Manufactured by" block names Pure & Cure,
  // 51/UA/SC/P-2013; another panel prints 48/UA/SC/P-2013 (open with the vendor).
  AQU0424: { gtin: "8906219880285", packImageBlob: "/packs/8906219880285.webp",
    manufacturerId: "MFR-PURECURE", manufacturingLicenceNo: "51/UA/SC/P-2013", schedule: "H" },
  // Renamed SKUs (Nov 2026): same formula and manufacturer as ACEELO / ACEELO PS, which stay live for packs in the
  // market. Temporary item IDs until the ERP assigns them; inserts copied from the parent products.
  "ACE-NEW-MR": {
    therapy: "pain-fever-inflammation",
    composition: "Each film coated tablet contains: Aceclofenac IP 100 mg; Paracetamol IP 325 mg; Chlorzoxazone USP 250 mg. Colours: Sunset Yellow FCF & Titanium Dioxide IP",
    gtin: "8906219880162", manufacturerId: "MFR-PURECURE", manufacturingLicenceNo: "31/UA/2013", schedule: "H", packImageBlob: "/packs/8906219880162.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C." },
  "ACE-NEW-SP": {
    therapy: "pain-fever-inflammation",
    composition: "Each film coated tablet contains: Aceclofenac IP 100 mg; Paracetamol IP 325 mg; Serratiopeptidase IP 15 mg (as enteric coated granules equivalent to enzyme activity 30,000 units). Colours: Sunset Yellow FCF & Titanium Dioxide IP",
    gtin: "8906219880278", manufacturerId: "MFR-PURECURE", manufacturingLicenceNo: "51/UA/SC/P-2013", schedule: "H",
    packImageBlob: "/packs/8906219880278.webp", storage: "Store protected from light & moisture, at a temperature not exceeding 30°C." },
  // Outer carton + digital insert received 2026-11-11 (barcode + QR decoded). Carton prints the Schedule G box and the
  // prescription caution (G_RX, as on Mankind's DYNAGLIPT-M);
  // the ERP says metformin SR but the approved carton/insert say a plain film coated tablet.
  AUS0097: {
    gtin: "8906219880100",
    composition: "Each film coated tablet contains: Metformin Hydrochloride IP 500 mg; Sitagliptin Phosphate Monohydrate IP eq. to Sitagliptin 50 mg. Colours: Ferric Oxide USPNF Red, Black Oxide of Iron & Titanium Dioxide IP", // from the approved carton
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "G_RX",
    packImageBlob: "/packs/8906219880100.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  // Windlas artwork (outer carton, unit carton, foil) received 2026-11-11; barcode + QR decoded. Label class as printed:
  // Schedule G box + prescription caution (G_RX).
  AUS0096: {
    gtin: "8906219880056",
    composition: "Each film coated tablet contains: Vildagliptin IP 50 mg; Metformin Hydrochloride IP 500 mg. Colours: Ferric Oxide Red USP-NF, Ferric Oxide Yellow USP-NF & Titanium Dioxide IP", // from the approved carton
    manufacturerId: "MFR-WINDLAS-P2",
    schedule: "G_RX",
    manufacturingLicenceNo: "34/UA/2013",
    packImageBlob: "/packs/8906219880056.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  // AUSCILIN T: foil, mono and outer carton received 2026-11-12; barcode + QR decoded; Rx + Schedule H box.
  // Cartons print "auscillin T"; the brand is AUSCILIN (pack shot shows the corrected spelling).
  AUS0100: {
    gtin: "8906219880087",
    composition: "Each film coated tablet contains: Cilnidipine IP 10 mg; Telmisartan IP 40 mg. Colours: Red Oxide of Iron & Titanium Dioxide IP", // from the approved cartons
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "H",
    packImageBlob: "/packs/8906219880087.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  // AUSRASTIN F: foil, mono and outer carton received 2026-11-11; barcode + QR decoded; Rx + Schedule H box.
  AUS0091: {
    gtin: "8906219880094",
    composition: "Each film coated tablet contains: Rosuvastatin Calcium IP eq. to Rosuvastatin 10 mg; Fenofibrate IP (Micronized) 160 mg. Colour: Titanium Dioxide IP", // from the approved cartons
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "H",
    packImageBlob: "/packs/8906219880094.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  // AUSTEL BETA in the ERP, printed as "+aquris Telartan Beta": foil, mono and outer carton received 2026-11-16;
  // barcode + QR decoded; Rx + Schedule H box + telmisartan pregnancy warning.
  // New GTIN 8906219880322 for the 10's pack (AUSPHARMA, 2026-12-03). The earlier 8906219880131 is retired on
  // AUSPHARMA's instruction (2026-12-03): its URL shows "product not found" and does not redirect.
  AUS0101: {
    gtin: "8906219880322",
    brand: "AQURIS",
    brandName: "+Aquris Telartan Beta", // name as instructed by AUSPHARMA (2026-11-17)
    packSize: "10's", // 1 x 10 per the revised artwork; AUSPHARMA confirmed 10's on 2026-11-30 (briefly 15's)
    composition:
      "Each film coated bilayered tablet contains: Telmisartan IP 40 mg; Metoprolol Succinate IP 23.75 mg eq. to Metoprolol Tartrate 25 mg (as Extended Release Form). Colours: Red Oxide of Iron & Titanium Dioxide IP", // from the cartons
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "H",
    packImageBlob: "/packs/8906219880322.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  // AUSPARA 500 15's (Fast Release): Way approved the 15's blister on 2026-12-10 (replaces the 10's); GTIN 8906219880438.
  // Mock-up matches the carton approved on 2026-12-21; barcode and QR decoded.
  // Schedule left unset until AUSPHARMA confirms it (the artwork has no Rx box).
  AUS0041: {
    gtin: "8906219880438",
    brandName: "AUSPARA 500 TAB 15'S",
    packSize: "15's",
    packType: "Blister", // from the approved insert
    composition: "Each uncoated tablet contains: Paracetamol IP 500 mg (Fast Release)",
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    packImageBlob: "/packs/8906219880438.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  // AUSPANTA DSR 15's: GTIN 8906219880339 (GS1 DataKart 2026-12-10). Mock-up built from Akums' outer carton of 2026-12-12.
  AUS0058: {
    gtin: "8906219880339",
    composition:
      "Each hard gelatin capsule contains: Pantoprazole Sodium IP eq. to Pantoprazole 40 mg (as Gastro-resistant Pellets); Domperidone IP 30 mg (as Prolonged-release Pellets). Colours: Lake of Indigo Carmine & Lake of Sunset Yellow FCF. Approved colours used in capsule shells.",
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "H",
    packImageBlob: "/packs/8906219880339.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 25°C.",
  },
  // Read from Akums cartons approved 21-24 Dec 2026 (barcode + QR decoded). ACEELO P is the renamed AQURIS PARAFEN;
  // it keeps the ERP code AQU0466, which the POs use. AUSMETFOR 500 and TELARTAN 40 changed from 10's to 15's.
  AQU0466: {
    brand: "ACEELO",
    brandName: "ACEELO P TAB 10'S",
    gtin: "8906219880179",
    composition: "Each film coated tablet contains: Aceclofenac IP 100 mg; Paracetamol IP 325 mg. Colours: Sunset Yellow FCF & Titanium Dioxide IP",
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "H",
    packImageBlob: "/packs/8906219880179.webp",
    storage: "Store protected from moisture, at a temperature not exceeding 30°C.",
  },
  // Schedule left unset, as for AUSPARA 500: the carton has no Rx or Schedule box.
  AUS0067: {
    gtin: "8906219880377",
    composition: "Each uncoated tablet contains: Paracetamol IP 650 mg",
    packType: "Blister", // from the approved insert
    manufacturerId: "MFR-AKUMS-P19",
    manufacturingLicenceNo: "10/UA/2004",
    packImageBlob: "/packs/8906219880377.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  AUS0051: {
    brandName: "AUSMETFOR 500 TAB 15'S",
    gtin: "8906219880360",
    packSize: "15's",
    packType: "Blister", // from the approved foil
    composition: "Each uncoated tablet contains: Metformin Hydrochloride IP 500 mg",
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "G",
    packImageBlob: "/packs/8906219880360.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  AQU0419: {
    brandName: "+Aquris Telartan 40",
    gtin: "8906219880384",
    packSize: "15's",
    composition: "Each uncoated tablet contains: Telmisartan IP 40 mg",
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "H",
    packImageBlob: "/packs/8906219880384.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  // AUSRASTIN GOLD 20: foil, mono and outer carton received 2026-11-12; barcode + QR decoded; Rx + Schedule H box.
  AUS0088: {
    gtin: "8906219880124",
    composition: "Each hard gelatin capsule contains: Rosuvastatin Calcium IP eq. to Rosuvastatin 20 mg (as film coated tablet; colours: Indigo Carmine & Titanium Dioxide IP); Aspirin IP 75 mg (as gastro-resistant tablet; colours: Red Oxide of Iron & Titanium Dioxide IP); Clopidogrel Bisulphate IP eq. to Clopidogrel 75 mg (as film coated tablet; colours: Red Oxide of Iron & Titanium Dioxide IP). Approved colours used in capsule shells.", // from the approved cartons
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "H",
    packImageBlob: "/packs/8906219880124.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
  // Foil, mono and outer carton received 2026-11-12: barcode + QR on the cartons decoded; Rx + Schedule H box.
  AUS0102: {
    gtin: "8906219880117",
    composition: "Each hard gelatin capsule contains: Rosuvastatin Calcium IP eq. to Rosuvastatin 10 mg (as film coated tablet; colour: Titanium Dioxide IP); Aspirin IP 75 mg (as gastro-resistant tablet; colours: Red Oxide of Iron & Titanium Dioxide IP); Clopidogrel Bisulphate IP eq. to Clopidogrel 75 mg (as film coated tablet; colours: Red Oxide of Iron & Titanium Dioxide IP). Approved colours used in capsule shells.", // from the approved cartons
    manufacturerId: "MFR-PURECURE",
    manufacturingLicenceNo: "31/UA/2013",
    schedule: "H",
    packImageBlob: "/packs/8906219880117.webp",
    storage: "Store protected from light & moisture, at a temperature not exceeding 30°C.",
  },
};

const THERAPY: Record<string, string> = {
  CARDIOLOGY: "cardiology",
  DIABETICS: "diabetes",
  "C.N.S DRUGS": "cns-neuro",
  "INFECTIONS & INFESTATION": "anti-infectives",
  "ANTI ALLERGIC DRUGS": "respiratory-allergy",
  "GASTRO ENTROLOGY": "gastro",
  "BONE DISORDERS": "bone-health", // Bone Plus range (added Nov 2026; navy from the packs)
  "SKIN DISORDERS": "dermatology", // e.g. AQURIS HYTREMOM (added Nov 2026)
  // GENITO URINARY: no colour-guide therapy yet (left null).
};

/**
 * ERP CATEGORY overrides CLASSIFICATION: the ERP files pain relievers and anti-emetics under C.N.S DRUGS, but
 * AUSPHARMA places them under Pain, fever & inflammation and Gastro (confirmed Nov 2026).
 */
const CATEGORY_THERAPY: Record<string, string> = {
  "NSAID'S": "pain-fever-inflammation",
  "ANALGESICS & ANTIPYRETICS": "pain-fever-inflammation",
  "ANTI EMETICS": "gastro", // e.g. AQURIS DOMONE-10
};

const titleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

function packSize(row: Row): string | null {
  const n = row.PACK;
  if (!n) return null;
  return /TABLET|CAPSULE/i.test(row.PRODUCTFORM ?? "") ? `${n}'s` : n;
}

/**
 * Products confirmed by AUSPHARMA but not (yet) in the ERP master. Temporary item IDs start "AQU-NEW-";
 * replace with the ERP ITEMID when assigned.
 */
const EXTRA_ROWS: Row[] = [
  {
    ITEMID: "AQU-NEW-BPXT",
    ITEMNAME: "AQURIS BONE PLUS XT TAB 15'S",
    BRAND: "AQURIS BONE PLUS",
    PACK: "15",
    CLASSIFICATION: "BONE DISORDERS",
    CATEGORY: "CALCIUM BALANCE",
    PRODUCTFORM: "TABLET",
    COMPOSITION:
      "Each film coated tablet contains: Calcium Carbonate IP 1250 mg eq. to Elemental Calcium 500 mg; Vitamin D3 IP 2000 IU; Methylcobalamin IP 1500 mcg; L-Methylfolate Calcium 1 mg; Pyridoxal 5-Phosphate 20 mg",
    PACKINGTYPE: "BLISTER",
  },
  {
    ITEMID: "AQU-NEW-BPCT",
    ITEMNAME: "AQURIS BONE PLUS CT TAB 15'S",
    BRAND: "AQURIS BONE PLUS",
    PACK: "15",
    CLASSIFICATION: "BONE DISORDERS",
    CATEGORY: "CALCIUM BALANCE",
    PRODUCTFORM: "TABLET",
    COMPOSITION:
      "Each film coated tablet contains: 1250 mg Calcium Carbonate from an organic source (Oyster Shell) equivalent to Elemental Calcium 500 mg; Calcitriol IP 0.25 mcg. Colour: Titanium Dioxide IP",
    PACKINGTYPE: "BLISTER",
  },
  {
    ITEMID: "AQU-NEW-BPHD",
    ITEMNAME: "AQURIS BONE PLUS HD TAB 15'S",
    BRAND: "AQURIS BONE PLUS",
    PACK: "15",
    CLASSIFICATION: "BONE DISORDERS",
    CATEGORY: "CALCIUM BALANCE",
    PRODUCTFORM: "TABLET",
    COMPOSITION:
      "Each film coated tablet contains: 1.25 g of Calcium Carbonate from an Organic Source (Oyster Shell) equivalent to Elemental Calcium 500 mg; Cholecalciferol IP (Vitamin D3) 500 IU (As Stabilized Form). Colour: Titanium Dioxide IP",
    PACKINGTYPE: "BLISTER",
  },
  {
    ITEMID: "ACE-NEW-MR",
    ITEMNAME: "ACEELO MR TAB 10'S",
    BRAND: "ACEELO",
    PACK: "10",
    CLASSIFICATION: "C.N.S DRUGS",
    CATEGORY: "MUSCLE RELAXANT",
    PRODUCTFORM: "TABLET",
    COMPOSITION: "Each film coated tablet contains: Aceclofenac IP 100 mg; Paracetamol IP 325 mg; Chlorzoxazone USP 250 mg. Colours: Sunset Yellow FCF & Titanium Dioxide IP",
    PACKINGTYPE: "STRIP",
  },
  {
    ITEMID: "ACE-NEW-SP",
    ITEMNAME: "ACEELO SP TAB 10'S",
    BRAND: "ACEELO",
    PACK: "10",
    CLASSIFICATION: "C.N.S DRUGS",
    CATEGORY: "NSAID'S",
    PRODUCTFORM: "TABLET",
    COMPOSITION: "Each film coated tablet contains: Aceclofenac IP 100 mg; Paracetamol IP 325 mg; Serratiopeptidase IP 15 mg (as enteric coated granules equivalent to enzyme activity 30,000 units). Colours: Sunset Yellow FCF & Titanium Dioxide IP",
    PACKINGTYPE: "STRIP",
  },
];

async function importProducts(masterRows: Row[]) {
  const rows = [...masterRows, ...EXTRA_ROWS];
  for (const s of SITES) {
    await db.insert(manufacturers).values(s).onConflictDoUpdate({ target: manufacturers.id, set: s });
  }
  let n = 0;
  for (const r of rows) {
    const itemId = r.ITEMID!;
    const values = {
      itemId,
      brand: r.BRAND,
      division: "aquris", // all AUSPHARMA products belong to the +aquris division (confirmed Nov 2026)
      brandName: r.ITEMNAME!,
      composition: r.COMPOSITION!,
      classification: r.CLASSIFICATION,
      category: r.CATEGORY,
      dosageForm: r.PRODUCTFORM ? titleCase(r.PRODUCTFORM) : null,
      packSize: packSize(r),
      packType: r.PACKINGTYPE ? titleCase(r.PACKINGTYPE) : null,
      therapy: CATEGORY_THERAPY[r.CATEGORY ?? ""] ?? THERAPY[r.CLASSIFICATION ?? ""] ?? null,
      marketedBy: "Auspharma Private Limited",
      ...CONFIRMED[itemId],
    };
    await db
      .insert(products)
      .values({ ...values, status: "draft" })
      .onConflictDoUpdate({ target: products.itemId, set: values }); // never changes status
    n++;
  }
  await db.insert(auditLog).values({ actor: ACTOR, action: "product.import", entity: "products", entityId: "*", after: { count: n } });
  console.log(`products upserted: ${n} (all draft)`);
}

async function importInserts() {
  const inserts = [
    { itemId: "ACE0943", pdf: "docs/samples/inserts/ACEELO_insert.pdf" },
    { itemId: "ACE0949", pdf: "docs/samples/inserts/ACEELO-PS_insert.pdf" },
    { itemId: "AQU0447", pdf: "docs/samples/inserts/AQURIS-AMOXICLA_insert.pdf" },
    { itemId: "AUS0097", pdf: "docs/samples/inserts/AUSITA-M_insert.pdf" },
  ];
  for (const ins of inserts) {
    const text = execFileSync("pdftotext", [ins.pdf, "-"], { encoding: "utf8" });
    const parsed = parseInsert(text);
    const version = parsed.revisionDate ? `Rev. ${parsed.revisionDate}` : "v1";
    const blob = await put(`inserts/${ins.itemId}/${version.replace(/[^A-Za-z0-9.-]/g, "_")}.pdf`, readFileSync(ins.pdf), {
      access: "private",
      contentType: "application/pdf",
      allowOverwrite: true,
    });
    await db
      .insert(pilVersions)
      .values({
        productId: ins.itemId,
        kind: parsed.kind,
        version,
        revisionDate: parsed.revisionDate,
        pdfBlob: blob.pathname,
        sections: parsed.sections,
        status: "draft",
        createdBy: ACTOR,
      })
      .onConflictDoUpdate({
        target: [pilVersions.productId, pilVersions.version],
        set: { sections: parsed.sections, pdfBlob: blob.pathname, kind: parsed.kind },
      });
    console.log(`insert ${ins.itemId}: ${parsed.sections.length} sections, ${version}, blob ${blob.pathname}`);
  }
}

async function main() {
  const [file, flag] = process.argv.slice(2);
  const rows: Row[] = JSON.parse(readFileSync(file, "utf8"));
  await importProducts(rows);
  if (flag === "--inserts") await importInserts();
  const result = await db.execute(
    sql`select count(*)::int as n, count(gtin)::int as with_gtin, count(*) filter (where status='published')::int as published from products`,
  );
  console.log("db:", result.rows[0]);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
