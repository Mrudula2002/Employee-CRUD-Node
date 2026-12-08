import type { Db } from "mongodb";

export const up = async (db: Db): Promise<void> => {
    // Access employees collection
    const employeesCollection = db.collection("employees");

    // Add employmentType only if it doesn't already exist
    const result = await employeesCollection.updateMany(
        {
            employmentType: { $exists: false },
        },
        {
            $set: {
                employmentType: "FULL_TIME",
            },
        },
    );

    console.log("Employment type migration completed!");
    console.log("Matched documents:", result.matchedCount);
    console.log("Modified documents:", result.modifiedCount);
};
