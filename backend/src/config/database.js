import mongoose from "mongoose";

export function supportsTransactions(hello) {
  return Boolean(hello?.logicalSessionTimeoutMinutes != null &&
    (hello.setName || hello.msg === "isdbgrid"));
}

export async function connectDatabase() {
  await mongoose.connect(process.env.MONGODB_URI);
  if (process.env.NODE_ENV === "production") {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    if (!supportsTransactions(hello)) {
      throw Object.assign(new Error("Production MongoDB must support transactions."), { code: "MONGO_TRANSACTIONS_REQUIRED" });
    }
  }
  console.log("MongoDB connected.");
}
