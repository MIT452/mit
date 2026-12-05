const mongoose = require("mongoose");

const pieceJointeSchema = new mongoose.Schema({
  nom: { type: String, required: true, trim: true },
  fichier: { type: String, required: true },
  type: { type: String, default: "application/octet-stream" },
  taille: { type: Number, default: 0 },
});

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },

    auteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Le texte est facultatif quand le message contient au moins une pièce jointe
    contenu: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
      required: function () {
        return !(this.pieces_jointes && this.pieces_jointes.length > 0);
      },
    },

    pieces_jointes: {
      type: [pieceJointeSchema],
      default: [],
    },

    lu_par: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      // Le nom du fichier stocké sur le serveur n'est jamais renvoyé au client
      transform: (doc, ret) => {
        if (Array.isArray(ret.pieces_jointes)) {
          ret.pieces_jointes = ret.pieces_jointes.map(
            ({ fichier, ...piece }) => piece,
          );
        }
        return ret;
      },
    },
  },
);

messageSchema.index({ conversation: 1, createdAt: -1 });

module.exports = mongoose.model("Message", messageSchema);
