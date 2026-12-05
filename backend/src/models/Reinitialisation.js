const mongoose = require("mongoose");

const reinitialisationSchema = new mongoose.Schema(
  {
    utilisateur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    token_hash: {
      type: String,
      required: true,
      unique: true,
    },

    expire_le: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Reinitialisation", reinitialisationSchema);