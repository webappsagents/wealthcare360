/**
 * WealthCare 360 — Secure Document Portal Router
 * Handles file upload (via S3 presigned PUT), listing, download URL generation, and deletion.
 * Access rules:
 *   - Clients can upload/list/delete their own documents.
 *   - Coaches can view documents explicitly shared with them by a client.
 *   - No cross-access without explicit sharing.
 */
import { TRPCError } from "@trpc/server";
import { and, desc, eq, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";
import { coachClientAccess, documents } from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";
import { storagePut, storageGet } from "../storage";
import { nanoid } from "nanoid";

const DOCUMENT_CATEGORIES = [
  "identity", "financial", "medical", "legal", "insurance",
  "tax", "investment", "other",
] as const;

// Helper: verify coach has active access to client
async function assertCoachAccess(db: Awaited<ReturnType<typeof getDb>>, coachId: number, clientId: number) {
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
  const access = await db
    .select()
    .from(coachClientAccess)
    .where(
      and(
        eq(coachClientAccess.coachId, coachId),
        eq(coachClientAccess.clientId, clientId),
        eq(coachClientAccess.status, "active")
      )
    )
    .limit(1);
  if (!access[0]) throw new TRPCError({ code: "FORBIDDEN", message: "No active coach access to this client" });
}

export const documentsRouter = router({

  // ── Upload a document (client only) ─────────────────────────────────────────
  // Accepts file as base64 string from the frontend
  uploadDocument: protectedProcedure
    .input(z.object({
      fileName: z.string().min(1).max(255),
      mimeType: z.string().max(128),
      sizeBytes: z.number().max(20 * 1024 * 1024), // 20 MB max
      fileBase64: z.string(), // base64-encoded file content
      category: z.enum(DOCUMENT_CATEGORIES).default("other"),
      description: z.string().max(500).optional(),
      shareWithCoachId: z.number().optional(), // optionally share on upload
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Validate share target if provided
      if (input.shareWithCoachId) {
        await assertCoachAccess(db, input.shareWithCoachId, ctx.user.id);
      }

      // Decode base64 and upload to S3
      const buffer = Buffer.from(input.fileBase64, "base64");
      const suffix = nanoid(10);
      const ext = input.fileName.split(".").pop() ?? "bin";
      const fileKey = `documents/${ctx.user.id}/${suffix}.${ext}`;

      const { url: fileUrl } = await storagePut(fileKey, buffer, input.mimeType || "application/octet-stream");

      // Save record to DB
      const [result] = await db.insert(documents).values({
        ownerId: ctx.user.id,
        sharedWithCoachId: input.shareWithCoachId ?? null,
        fileName: input.fileName,
        fileKey,
        fileUrl,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        category: input.category,
        description: input.description ?? null,
      });

      return { success: true, documentId: (result as any).insertId };
    }),

  // ── List documents (client sees own; coach sees shared) ───────────────────
  listDocuments: protectedProcedure
    .input(z.object({
      clientId: z.number().optional(), // coach passes clientId to see their shared docs
    }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const isCoach = ctx.user.role === "coach" || ctx.user.role === "admin";

      if (isCoach && input?.clientId) {
        // Coach viewing a specific client's shared documents
        await assertCoachAccess(db, ctx.user.id, input.clientId);
        return db
          .select()
          .from(documents)
          .where(
            and(
              eq(documents.ownerId, input.clientId),
              eq(documents.sharedWithCoachId, ctx.user.id)
            )
          )
          .orderBy(desc(documents.uploadedAt));
      }

      // Client viewing own documents
      return db
        .select()
        .from(documents)
        .where(eq(documents.ownerId, ctx.user.id))
        .orderBy(desc(documents.uploadedAt));
    }),

  // ── Get a fresh presigned download URL ───────────────────────────────────
  getDownloadUrl: protectedProcedure
    .input(z.object({ documentId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [doc] = await db
        .select()
        .from(documents)
        .where(eq(documents.id, input.documentId))
        .limit(1);

      if (!doc) throw new TRPCError({ code: "NOT_FOUND" });

      const isOwner = doc.ownerId === ctx.user.id;
      const isSharedCoach = doc.sharedWithCoachId === ctx.user.id;

      if (!isOwner && !isSharedCoach) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Access denied" });
      }

      // Generate a 1-hour presigned URL
      const { url } = await storageGet(doc.fileKey);
      return { url, fileName: doc.fileName, mimeType: doc.mimeType };
    }),

  // ── Update sharing (toggle share with coach) ─────────────────────────────
  updateSharing: protectedProcedure
    .input(z.object({
      documentId: z.number(),
      shareWithCoachId: z.number().nullable(), // null = unshare
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [doc] = await db
        .select()
        .from(documents)
        .where(and(eq(documents.id, input.documentId), eq(documents.ownerId, ctx.user.id)))
        .limit(1);

      if (!doc) throw new TRPCError({ code: "NOT_FOUND" });

      if (input.shareWithCoachId) {
        await assertCoachAccess(db, input.shareWithCoachId, ctx.user.id);
      }

      await db
        .update(documents)
        .set({ sharedWithCoachId: input.shareWithCoachId })
        .where(eq(documents.id, input.documentId));

      return { success: true };
    }),

  // ── Delete a document (owner only) ───────────────────────────────────────
  deleteDocument: protectedProcedure
    .input(z.object({ documentId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [doc] = await db
        .select()
        .from(documents)
        .where(and(eq(documents.id, input.documentId), eq(documents.ownerId, ctx.user.id)))
        .limit(1);

      if (!doc) throw new TRPCError({ code: "NOT_FOUND", message: "Document not found or not yours" });

      await db.delete(documents).where(eq(documents.id, input.documentId));
      return { success: true };
    }),
});
