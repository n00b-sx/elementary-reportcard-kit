import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db"; // your drizzle instance
import { account, session, user, verification } from "@/db/schema/auth";
import { userProfile } from "@/db/schema/report-card";

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg", // or "mysql", "sqlite"
        schema: {
            user: user,
            account: account,
            session: session,
            verification: verification,
        }
    }),
    emailAndPassword: {
        enabled: true,
        requireEmailVerification: false,
    },
    session: {
        expiresIn: 60 * 60 * 24 * 7, // 7 days
        updateAge: 60 * 60 * 24, // 1 day
        cookieCache: {
            enabled: true,
            maxAge: 5 * 60, // 5 minutes
        }
    },
    account: {
        accountLinking: {
            enabled: true,
        },
    },
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID || "",
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
        },
    },
    // Add custom hooks for user registration and session management
    hooks: {
        after: [
            {
                matcher: 'signUp',
                handler: async (ctx) => {
                    // Create user profile for new users
                    const { user } = ctx.context;
                    if (user) {
                        await db.insert(userProfile).values({
                            id: user.id,
                            role: "SUBJECT_TEACHER", // Default role
                            // Other fields will be filled by admin
                        }).onConflictDoNothing();
                    }
                }
            },
        ],
    },
});