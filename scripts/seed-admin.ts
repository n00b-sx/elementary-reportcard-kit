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

    // Create the user using Better Auth
    const result = await auth.api.signUpEmail({
      body: {
        email: defaultEmail,
        password: defaultPassword,
        name: "System Administrator",
      },
    });

    if (result.error) {
      // User might already exist, check if profile exists
      console.log("User creation failed, checking existing user...");

      // Get the session to find user ID
      const sessionResult = await auth.api.signInEmail({
        body: {
          email: defaultEmail,
          password: defaultPassword,
        },
      });

      if (sessionResult.error) {
        console.error("Failed to sign in with default admin credentials:", sessionResult.error);
        return;
      }

      const userId = sessionResult.user?.id;
      if (!userId) {
        console.error("No user ID found after sign in");
        return;
      }

      // Check if profile exists
      const existingProfile = await db.query.userProfile.findFirst({
        where: eq(userProfile.id, userId),
      });

      if (existingProfile) {
        console.log("Admin profile already exists with role:", existingProfile.role);
        return;
      }

      // Create profile for existing user
      await db.insert(userProfile).values({
        id: userId,
        role: "ADMIN",
        nip: "ADMIN001",
        phone: "0000000000",
        address: "System Administrator",
      });

      console.log("Admin profile created for existing user");
    } else {
      console.log("Admin user created successfully");

      // Create the user profile
      await db.insert(userProfile).values({
        id: result.user.id,
        role: "ADMIN",
        nip: "ADMIN001",
        phone: "0000000000",
        address: "System Administrator",
      });

      console.log("Admin profile created successfully");
    }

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