import { router } from "./trpc";
import { adminRouter } from "./routers/admin";
import { teacherRouter } from "./routers/teacher";

export const appRouter = router({
  admin: adminRouter,
  teacher: teacherRouter,
});

export type AppRouter = typeof appRouter;