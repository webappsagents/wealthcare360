import { eq, and, or } from "drizzle-orm";
import { db } from "@workspace/db";
import { documents, coachClientAccess } from "@workspace/db";
import { router, protectedProcedure } from "../trpc.js";
import { z } from "zod";
import { storagePut, storageGetSignedUrl } from "../storage.js";

const categoryEnum = z.enum([
  "identity",
  "financial",
  "medical",
  "legal",
  "insurance",
  "tax",
  "investment",
  "other",
]);

export const documentsRouter = router({
  listDocuments: protectedProcedure
    .input(z.object({ clientId: z.number().optional() }).optional())
    .query(async ({ ctx, input }) => {
      if (input?.clientId) {
        return db
          .select()
          .from(documents)
          .where(
            and(
              eq(documents.ownerId, input.clientId),
              eq(documents.sharedWithCoachId, ctx.user.id)
            )
          );
      }
      return db
        .select()
        .from(documents)
        .where(
          or(
            eq(documents.ownerId, ctx.user.id),
            eq(documents.sharedWithCoachId, ctx.user.id)
          )
        );
    }),

  uploadDocument: protectedProcedure
    .input(
      z.object({
        fileBase64: z.string(),
        fileName: z.string().max(255),
        mimeType: z.string().max(128),
        sizeBytes: z.number().optional(),
        category: categoryEnum.default("other"),
        description: z.string().max(500).optional(),
        shareWithCoachId: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const fileBuffer = Buffer.from(input.fileBase64, "base64");
      const { fileKey, fileUrl } = await storagePut(
        input.fileName,
        fileBuffer,
        input.mimeType
      );

      const [doc] = await db
        .insert(documents)
        .values({
          ownerId: ctx.user.id,
          sharedWithCoachId: input.shareWithCoachId ?? null,
          fileName: input.fileName,
          fileKey,
          fileUrl,
          mimeType: input.mimeType,
          sizeBytes: input.sizeBytes ?? fileBuffer.byteLength,
          category: input.category,
          description: input.description ?? null,
        })
        .returning();

      return { documentId: doc.id };
    }),

  getDownloadUrl: protectedProcedure
    .input(z.object({ documentId: z.number() }))
    .query(async ({ ctx, input }) => {
      const [doc] = await db
        .select()
        .from(documents)
        .where(eq(documents.id, input.documentId))
        .limit(1);

      if (
        !doc ||
        (doc.ownerId !== ctx.user.id && doc.sharedWithCoachId !== ctx.user.id)
      ) {
        throw new Error("Access denied");
      }

      const url = await storageGetSignedUrl(doc.fileKey);
      return { url };
    }),

  deleteDocument: protectedProcedure
    .input(z.object({ documentId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db
        .delete(documents)
        .where(
          and(
            eq(documents.id, input.documentId),
            eq(documents.ownerId, ctx.user.id)
          )
        );
      return { success: true };
    }),

  updateSharing: protectedProcedure
    .input(z.object({ documentId: z.number(), shareWithCoachId: z.number().nullable() }))
    .mutation(async ({ ctx, input }) => {
      const [doc] = await db
        .select()
        .from(documents)
        .where(and(eq(documents.id, input.documentId), eq(documents.ownerId, ctx.user.id)))
        .limit(1);
      if (!doc) throw new Error("Document not found or access denied");
      await db
        .update(documents)
        .set({ sharedWithCoachId: input.shareWithCoachId, updatedAt: new Date() })
        .where(eq(documents.id, input.documentId));
      return { success: true };
    }),
});
