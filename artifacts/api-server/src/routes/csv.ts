import { Router } from "express";
import multer from "multer";
import { parse } from "csv-parse";
import { db } from "@workspace/db";
import { transactions, users } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticateRequest } from "@workspace/trpc-router";
import { logger } from "../lib/logger.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const CATEGORY_MAP: Record<string, string> = {
  housing: "housing",
  rent: "housing",
  mortgage: "housing",
  food: "food",
  grocery: "food",
  groceries: "food",
  restaurant: "food",
  dining: "food",
  transport: "transport",
  transportation: "transport",
  gas: "transport",
  fuel: "transport",
  health: "health",
  medical: "health",
  healthcare: "health",
  entertainment: "entertainment",
  shopping: "shopping",
  education: "education",
  savings: "savings",
  income: "income",
  salary: "income",
  utilities: "utilities",
  utility: "utilities",
  insurance: "insurance",
  subscriptions: "subscriptions",
  subscription: "subscriptions",
  travel: "travel",
  personal_care: "personal_care",
  personal: "personal_care",
  other: "other",
};

function normalizeCategory(raw: string | undefined): "housing" | "food" | "transport" | "health" | "entertainment" | "shopping" | "education" | "savings" | "income" | "utilities" | "insurance" | "subscriptions" | "travel" | "personal_care" | "other" {
  const key = (raw ?? "").toLowerCase().trim();
  return (CATEGORY_MAP[key] ?? "other") as ReturnType<typeof normalizeCategory>;
}

router.post("/import-csv", upload.single("file"), async (req, res) => {
  try {
    const user = await authenticateRequest(req);
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    const csvText = req.file.buffer.toString("utf-8");
    const rows: Record<string, string>[] = await new Promise((resolve, reject) => {
      parse(csvText, { columns: true, trim: true, skip_empty_lines: true }, (err, data) => {
        if (err) reject(err);
        else resolve(data as Record<string, string>[]);
      });
    });

    const inserted: typeof transactions.$inferInsert[] = [];

    for (const row of rows) {
      const date =
        row["date"] || row["Date"] || row["transaction_date"] || row["Transaction Date"];
      const description =
        row["description"] || row["Description"] || row["memo"] || row["Memo"] || row["name"] || row["Name"];
      const amountStr =
        row["amount"] || row["Amount"] || row["debit"] || row["Debit"] || row["credit"] || row["Credit"];
      const category =
        row["category"] || row["Category"] || row["type"] || row["Type"];

      if (!date || !description || !amountStr) continue;

      const amount = parseFloat(amountStr.replace(/[$,]/g, ""));
      if (isNaN(amount)) continue;

      inserted.push({
        userId: user.id,
        date: date.slice(0, 10),
        description,
        amount,
        currency: "USD",
        customCategory: normalizeCategory(category),
        pending: false,
      });
    }

    if (inserted.length > 0) {
      await db.insert(transactions).values(inserted);
    }

    res.json({ success: true, imported: inserted.length });
  } catch (err) {
    logger.error({ err }, "CSV import error");
    res.status(500).json({ error: "Import failed" });
  }
});

export default router;
