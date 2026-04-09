let ioInstance;
let cartWatch;

export function setupRealtime(io) {
  ioInstance = io;

  io.on("connection", (socket) => {
    socket.on("trolley:join", (trolleyId) => {
      socket.join(`trolley:${trolleyId}`);
    });

    socket.on("disconnect", () => {});
  });
}

export function emitCartChanged(payload) {
  if (!ioInstance) return;

  ioInstance.emit("cartitems:changed", payload);

  if (payload?.trolleyId) {
    ioInstance.to(`trolley:${payload.trolleyId}`).emit("trolley:changed", payload);
  }
}

export function startCartItemsWatcher(dbConnection) {
  if (cartWatch) {
    return;
  }

  const collection = dbConnection.collection("cartitems");

  cartWatch = collection.watch([], { fullDocument: "updateLookup" });

  cartWatch.on("change", (change) => {
    const fullDoc = change.fullDocument || {};

    emitCartChanged({
      operationType: change.operationType,
      documentId: String(change.documentKey?._id || ""),
      trolleyId: fullDoc.trolleyId,
      item: fullDoc
    });
  });

  cartWatch.on("error", (error) => {
    console.error("Mongo change stream error:", error.message);
  });
}
