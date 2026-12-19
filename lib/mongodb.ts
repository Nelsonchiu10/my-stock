import mongoose from "mongoose";

// 存在 globalThis，開發模式熱更新時才不會一直開新連線
const cache = globalThis as typeof globalThis & {
  mongooseConnection?: Promise<typeof mongoose>;
};

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");

  cache.mongooseConnection ??= mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8_000,
    bufferCommands: false,
  });
  try {
    await cache.mongooseConnection;
  } catch (error) {
    cache.mongooseConnection = undefined; // 下次請求重新連線
    throw error;
  }
}
