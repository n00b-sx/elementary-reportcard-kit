import { db } from "../db";
import { auth } from "../lib/auth";
import { userProfile } from "../db/schema/report-card";
import { eq } from "drizzle-orm";

async function createDefaultAdmin() {
  try {
    const defaultEmail = process.env.DEFAULT_ADMIN_EMAIL || "admin@example.com";
    const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || "admin123";

    console.log("Creating default admin user...");
    console.log(`Email: ${defaultEmail}`);
    console.log(`Password: ${defaultPassword}`);

    // Try to create the user; if it fails (exists), sign in and proceed
    let createdUserId: string | null = null;
    try {
      const result = await auth.api.signUpEmail({
        body: {
          email: defaultEmail,
          password: defaultPassword,
          name: "System Administrator",
        },
      });
      // If the API returns an object with error (older behavior), fallback
      if ((result as any)?.error) {
        console.log("User creation failed, checking existing user...");
      } else {
        console.log("Admin user created successfully");
        createdUserId = (result as any).user?.id ?? null;
      }
    } catch (e) {
      console.log("User creation failed, checking existing user...");
    }

    // If user wasn't created (likely already exists), sign in to get ID
    if (!createdUserId) {
      const sessionResult = await auth.api.signInEmail({
        body: {
          email: defaultEmail,
          password: defaultPassword,
        },
      });
      if ((sessionResult as any)?.error) {
        console.error("Failed to sign in with default admin credentials:", (sessionResult as any).error);
        return;
      }
      createdUserId = (sessionResult as any).user?.id ?? null;
      if (!createdUserId) {
        console.error("No user ID found after sign in");
        return;
      }
    }

    // Check if profile exists
    const existingRows = await db
      .select()
      .from(userProfile)
      .where(eq(userProfile.id, createdUserId));
    const existingProfile = existingRows[0] ?? null;

    if (existingProfile) {
      console.log("Admin profile already exists with role:", existingProfile.role);
      return;
    }

    // Create profile for user (newly created or existing)
    await db.insert(userProfile).values({
      id: createdUserId,
      role: "ADMIN",
      nip: "ADMIN001",
      phone: "0000000000",
      address: "System Administrator",
    });

    console.log("Admin profile ensured for user");

    console.log("\nDefault admin user setup complete!");
    console.log(`You can now sign in with:`);
    console.log(`Email: ${defaultEmail}`);
    console.log(`Password: ${defaultPassword}`);
    console.log(`Role: ADMIN`);

  } catch (error) {
    console.error("Error creating default admin:", error);
  }
}

// Run the seed function
createDefaultAdmin()
  .then(() => {
    console.log("Seed script completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Seed script failed:", error);
    process.exit(1);
  });
