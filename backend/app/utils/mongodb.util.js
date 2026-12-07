const { MongoClient } = require("mongodb");

// Quản lý kết nối MongoDB dùng chung và session giao dịch cho các nghiệp vụ ghi dữ liệu.
class MongoDB {
  // Kết nối MongoDB dùng chung cho server và các service.
  static client = null;
  // Ghi nhận khả năng sử dụng session transaction của kết nối.
  static isReplicaSet = false;

  // Mở kết nối MongoDB dùng chung và nhận diện khả năng chạy giao dịch. Được gọi từ server.js.
  static async connect(uri) {
    if (this.client) return this.client;
    this.client = await MongoClient.connect(uri);
    try {
      const hello = await this.client.db().admin().command({ hello: 1 });
      this.isReplicaSet = Boolean(hello.setName || hello.msg === "isdbgrid");
    } catch {
      this.isReplicaSet = false;
    }
    return this.client;
  }

  // Lấy đối tượng database từ kết nối đã khởi tạo. Được gọi từ auth.middleware.js.
  static getDb() {
    if (!this.client) {
      throw new Error("MongoDB client has not been connected.");
    }
    return this.client.db();
  }

  // Chạy callback trong session khi MongoDB hỗ trợ giao dịch, hoặc truyền null nếu không có. Được gọi từ borrow.service.js, cron.service.js.
  static async withTransaction(fn) {
    if (!this.client || !this.isReplicaSet) {
      return await fn(null);
    }
    const session = this.client.startSession();
    try {
      let result;
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      return result;
    } finally {
      await session.endSession();
    }
  }
}

module.exports = MongoDB;
