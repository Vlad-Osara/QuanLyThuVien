const { MongoClient } = require("mongodb");

class MongoDB {
  static client = null;
  static isReplicaSet = false;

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

  static getDb() {
    if (!this.client) {
      throw new Error("MongoDB client has not been connected.");
    }
    return this.client.db();
  }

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
