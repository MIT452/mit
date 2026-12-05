const express = require("express");
const router = express.Router();
const {
  getContacts,
  creerConversation,
  getMesConversations,
  getNonLus,
  getMessages,
  verifierParticipant,
  envoyerMessage,
  telechargerPiece,
  marquerLu,
  supprimerMessage,
} = require("../controllers/conversationController");
const { protect } = require("../middlewares/authMiddleware");
const { uploadPiecesJointes } = require("../middlewares/uploadMiddleware");

router.use(protect);

router.get("/contacts", getContacts);
router.get("/non-lus", getNonLus);
router.delete("/messages/:messageId", supprimerMessage);
router.get("/messages/:messageId/pieces/:pieceId", telechargerPiece);

router.get("/", getMesConversations);
router.post("/", creerConversation);
router.get("/:id/messages", getMessages);
router.post(
  "/:id/messages",
  verifierParticipant,
  uploadPiecesJointes("fichiers"),
  envoyerMessage,
);
router.put("/:id/lu", marquerLu);

module.exports = router;
