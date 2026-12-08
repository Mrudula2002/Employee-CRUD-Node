import type { Db } from "mongodb";

export const up = async (db: Db): Promise<void> => {
    // Access employees collection
    const employeesCollection = db.collection("employees");

    // Add workLocation only if it doesn't already exist
    const result = await employeesCollection.updateMany(
        {
            workLocation: { $exists: false },
        },
        {
            $set: {
                workLocation: "OFFICE",
            },
        },
    );

    console.log("Work location migration completed!");
    console.log("Matched documents:", result.matchedCount);
    console.log("Modified documents:", result.modifiedCount);
};
export const down = async (db: Db): Promise<void> => {
    const employeesCollection = db.collection("employees");

    const result = await employeesCollection.updateMany(
        {},
        {
            $unset: {
                workLocation: "",
            },
        },
    );

    console.log("Work location rollback completed!");
    console.log("Modified documents:", result.modifiedCount);
};
