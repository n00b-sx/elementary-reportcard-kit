import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import type { NextRequest } from "next/server";
import { userProfile } from "@/db/schema";
import { eq } from "drizzle-orm";

// Create a new tRPC instance
const t = initTRPC.create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

// Middleware for authentication and authorization
const isAuthed = t.middleware(async ({ next, ctx }) => {
  const session = await auth.api.getSession({
    headers: ctx.headers as Headers,
  });

  if (!session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  const user = await db.query.userProfile.findFirst({
    where: eq(userProfile.id, session.user.id),
  });

  if (!user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User profile not found"
    });
  }

  return next({
    ctx: {
      ...ctx,
      session,
      user,
    },
  });
});

// Role-based middleware
const hasRole = (roles: string[]) =>
  t.middleware(async ({ next, ctx }) => {
    if (!ctx.user?.role || !roles.includes(ctx.user.role)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `Required roles: ${roles.join(", ")}`,
      });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  });

// Create context
export const createTRPCContext = async (opts: {
  headers: Headers;
  req?: NextRequest;
}) => {
  return {
    db,
    ...opts,
  };
};

// Export procedures
export const router = t.router;
export const publicProcedure = t.procedure;
export const protectedProcedure = t.procedure.use(isAuthed);
export const adminProcedure = t.procedure.use(isAuthed).use(hasRole(["ADMIN"]));
export const teacherProcedure = t.procedure
  .use(isAuthed)
  .use(hasRole(["HOMEROOM_TEACHER", "SUBJECT_TEACHER"]));

// Export type
export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;