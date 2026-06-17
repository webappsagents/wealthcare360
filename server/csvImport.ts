/**
 * WealthCare 360 — CSV Transaction Import
 *
 * POST /api/transactions/import-csv
 *   - Accepts a multipart/form-data upload with a single "file" field (CSV)
 *   - Parses common CSV column names (date, description/merchant, amount, category)
 *   - Inserts rows into the transactions table scoped to the authenticated user
 *   - Returns { imported, skipped, errors[] }
 *
 * Supported CSV column names (case-insensitive):
 *   date       → date (YYYY-MM-DD, MM/DD/YYYY, or MM-DD-YYYY)
 *   description / memo / payee / merchant → description
 *   amount / debit / credit               → amount (positive = expense, negative = income)
 *   category                              → customCategory (mapped to enum)
 *   notes / note                          → notes
 */
import { type Express, type Request, type Response } from "express";
import multer from "multer";
import { parse } from "csv-parse/sync";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { transactions, users } from "../drizzle/schema";
import { sdk } from "./_core/sdk";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "text/csv" || file.originalname.endsWith(".csv")) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV files are accepted"));
    }
  },
});

// Map raw category strings to our enum values
const CATEGORY_MAP: Record<string, string> = {
  housing: "housing", rent: "housing", mortgage: "housing",
  food: "food", dining: "food", restaurant: "food", groceries: "food", grocery: "food",
  transport: "transport", transportation: "transport", gas: "transport", auto: "transport",
  health: "health", medical: "health", pharmacy: "health", doctor: "health",
  entertainment: "entertainment", streaming: "entertainment",
  shopping: "shopping", retail: "shopping",
  education: "education", tuition: "education",
  savings: "savings", saving: "savings",
  income: "income", salary: "income", payroll: "income", deposit: "income",
  utilities: "utilities", utility: "utilities", electric: "utilities", water: "utilities",
  insurance: "insurance",
  subscriptions: "subscriptions", subscription: "subscriptions",
  travel: "travel", hotel: "travel", flight: "travel", airfare: "travel",
  personal_care: "personal_care", beauty: "personal_care", salon: "personal_care",
};

const VALID_CATEGORIES = new Set([
  "housing", "food", "transport", "health", "entertainment",
  "shopping", "education", "savings", "income", "utilities",
  "insurance", "subscriptions", "travel", "personal_care", "other",
]);

function mapCategory(raw: string | undefined): string {
  if (!raw) return "other";
  const key = raw.toLowerCase().trim();
  return CATEGORY_MAP[key] ?? (VALID_CATEGORIES.has(key) ? key : "other");
}

function parseDate(raw: string): string | null {
  if (!raw) return null;
  const s = raw.trim();
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // MM/DD/YYYY or MM-DD-YYYY
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return null;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().trim().replace(/\s+/g, "_");
}

function getField(row: Record<string, string>, ...keys: string[]): string {
  for (const k of keys) {
    const val = row[k];
    if (val !== undefined && val !== "") return val;
  }
  return "";
}

export function registerCsvImportRoute(app: Express) {
  app.post(
    "/api/transactions/import-csv",
    upload.single("file"),
    async (req: Request, res: Response) => {
      // ── Auth ──────────────────────────────────────────────────────────────
      let userId: number;
      try {
        const requestingUser = await sdk.authenticateRequest(req);
        // Admin can supply a targetUserId in the form body to import on behalf of another user
        const targetUserIdRaw = req.body?.targetUserId;
        if (targetUserIdRaw && requestingUser.role === "admin") {
          const targetId = parseInt(String(targetUserIdRaw), 10);
          if (isNaN(targetId)) {
            res.status(400).json({ error: "Invalid targetUserId" });
            return;
          }
          // Verify target user exists
          const db2 = await getDb();
          if (!db2) { res.status(500).json({ error: "Database unavailable" }); return; }
          const [targetUser] = await db2.select({ id: users.id }).from(users).where(eq(users.id, targetId)).limit(1);
          if (!targetUser) { res.status(404).json({ error: "Target user not found" }); return; }
          userId = targetId;
        } else {
          userId = requestingUser.id;
        }
      } catch {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: "No file uploaded" });
        return;
      }

      const db = await getDb();
      if (!db) {
        res.status(500).json({ error: "Database unavailable" });
        return;
      }

      // ── Parse CSV ─────────────────────────────────────────────────────────
      let records: Record<string, string>[];
      try {
        const raw = parse(req.file.buffer.toString("utf-8"), {
          columns: (headers: string[]) => headers.map(normalizeHeader),
          skip_empty_lines: true,
          trim: true,
          bom: true,
        }) as Record<string, string>[];
        records = raw;
      } catch (e) {
        res.status(400).json({ error: `CSV parse error: ${e instanceof Error ? e.message : String(e)}` });
        return;
      }

      if (records.length === 0) {
        res.status(400).json({ error: "CSV file is empty" });
        return;
      }

      // ── Insert rows ───────────────────────────────────────────────────────
      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        const rowNum = i + 2; // 1-indexed, header is row 1

        // Date
        const rawDate = getField(row, "date", "transaction_date", "posted_date");
        const date = parseDate(rawDate);
        if (!date) {
          errors.push(`Row ${rowNum}: invalid or missing date "${rawDate}"`);
          skipped++;
          continue;
        }

        // Description
        const description = getField(row, "description", "memo", "payee", "merchant", "name");
        if (!description) {
          errors.push(`Row ${rowNum}: missing description`);
          skipped++;
          continue;
        }

        // Amount — handle debit/credit split columns or single amount column
        let amount: number;
        const rawAmount = getField(row, "amount", "transaction_amount");
        const rawDebit = getField(row, "debit", "withdrawal");
        const rawCredit = getField(row, "credit", "deposit");

        if (rawDebit || rawCredit) {
          const debit = parseFloat(rawDebit.replace(/[$,]/g, "")) || 0;
          const credit = parseFloat(rawCredit.replace(/[$,]/g, "")) || 0;
          // debit = expense (positive), credit = income (negative)
          amount = debit > 0 ? debit : -credit;
        } else if (rawAmount) {
          const parsed = parseFloat(rawAmount.replace(/[$,]/g, ""));
          if (isNaN(parsed)) {
            errors.push(`Row ${rowNum}: invalid amount "${rawAmount}"`);
            skipped++;
            continue;
          }
          amount = parsed;
        } else {
          errors.push(`Row ${rowNum}: missing amount`);
          skipped++;
          continue;
        }

        const rawCategory = getField(row, "category", "type");
        const customCategory = mapCategory(rawCategory) as "housing" | "food" | "transport" | "health" | "entertainment" | "shopping" | "education" | "savings" | "income" | "utilities" | "insurance" | "subscriptions" | "travel" | "personal_care" | "other";
        const notes = getField(row, "notes", "note", "memo2");
        const merchantName = getField(row, "merchant", "merchant_name", "payee");

        try {
          await db.insert(transactions).values({
            userId,
            date,
            description: description.slice(0, 500),
            merchantName: merchantName ? merchantName.slice(0, 255) : null,
            amount,
            currency: "USD",
            customCategory,
            notes: notes ? notes.slice(0, 500) : null,
            pending: false,
          });
          imported++;
        } catch (e) {
          errors.push(`Row ${rowNum}: insert failed — ${e instanceof Error ? e.message : String(e)}`);
          skipped++;
        }
      }

      res.json({
        imported,
        skipped,
        total: records.length,
        errors: errors.slice(0, 20), // cap error list to 20
      });
    }
  );
}
