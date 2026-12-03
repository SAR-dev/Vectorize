import { AppError, listUsersForAdmin, mergePlaceholderUser } from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

function requireAdmin(user: { isAdmin: boolean }) {
  if (!user.isAdmin) {
    throw new AppError("NOT_FOUND", "Not found");
  }
}

export const adminRouter = router({
  users: protectedProcedure.query(async ({ ctx }) => {
    requireAdmin(ctx.auth.user);
    return listUsersForAdmin(ctx.db);
  }),

  mergePlaceholder: protectedProcedure
    .input(z.object({ placeholderId: z.string().uuid(), realUserId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return ctx.db.transaction((tx) => mergePlaceholderUser(tx, input));
    }),
});
