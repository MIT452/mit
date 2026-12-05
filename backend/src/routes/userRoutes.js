const express = require("express");
const {
  demanderReinitialisation,
  reinitialiserMotDePasse,
} = require("../controllers/motDePasseController");

const {
  registerUser,
  loginUser,
  getMe,
  updateMe,
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require("../controllers/userController");
const { getDossierEtudiant } = require("../controllers/dossierController");
const { protect, authorizeRoles } = require("../middlewares/authMiddleware");
const { uploadFichier } = require("../middlewares/uploadMiddleware");
const { tracer } = require("../utils/journal");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/mot-de-passe-oublie", demanderReinitialisation);
router.post("/reinitialiser-mot-de-passe", reinitialiserMotDePasse);

router.get("/me", protect, getMe);
router.put("/me", protect, uploadFichier("photo"), updateMe);

router.post(
  "/",
  protect,
  authorizeRoles("admin"),
  tracer("Création utilisateur"),
  createUser,
);
router.get("/", protect, authorizeRoles("admin"), getUsers);
router.get(
  "/:id/dossier",
  protect,
  authorizeRoles("admin"),
  getDossierEtudiant,
);
router.get("/:id", protect, authorizeRoles("admin"), getUserById);
router.put(
  "/:id",
  protect,
  authorizeRoles("admin"),
  uploadFichier("photo"),
  tracer("Modification utilisateur", "WARNING"),
  updateUser,
);
router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  tracer("Suppression utilisateur", "WARNING"),
  deleteUser,
);

module.exports = router;
