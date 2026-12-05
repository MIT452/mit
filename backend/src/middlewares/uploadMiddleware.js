const multer = require("multer");
const path = require("path");
const fs = require("fs");

const dossier = path.join(__dirname, "../../uploads");

if (!fs.existsSync(dossier)) {
  fs.mkdirSync(dossier, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dossier),
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
  },
});

const typesAutorises = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".pdf",
  ".doc",
  ".docx",
];

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  if (typesAutorises.includes(extension)) {
    cb(null, true);
  } else {
    cb(new Error("Type de fichier non autorisé"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const uploadFichier = (champ) => (req, res, next) => {
  upload.single(champ)(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    if (req.file) {
      req.body[champ] = `/uploads/${req.file.filename}`;
    }
    next();
  });
};

// ---------- Pièces jointes de la messagerie ----------
// Stockées hors du dossier public « uploads » : elles ne sont accessibles
// que par les participants de la conversation, via une route protégée.
const crypto = require("crypto");

const dossierPrive = path.join(__dirname, "../../fichiers-prives/messages");
if (!fs.existsSync(dossierPrive)) {
  fs.mkdirSync(dossierPrive, { recursive: true });
}

const MAX_PIECES = 5;
const TAILLE_MAX_PIECE = 10 * 1024 * 1024;

const typesPiecesJointes = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".csv",
  ".zip",
];

const MIME_PAR_EXTENSION = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".zip": "application/zip",
};

const uploadPieces = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, dossierPrive),
    filename: (req, file, cb) => {
      const extension = path.extname(file.originalname).toLowerCase();
      cb(
        null,
        `${Date.now()}-${crypto.randomBytes(12).toString("hex")}${extension}`,
      );
    },
  }),
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (typesPiecesJointes.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error("Type de fichier non autorisé"));
    }
  },
  limits: { fileSize: TAILLE_MAX_PIECE, files: MAX_PIECES },
});

// Remplit req.pieces_jointes avec les fichiers reçus (champ multipart « champ »)
const uploadPiecesJointes = (champ) => (req, res, next) => {
  uploadPieces.array(champ, MAX_PIECES)(req, res, (err) => {
    if (err) {
      const messages = {
        LIMIT_FILE_SIZE: "Fichier trop volumineux (10 Mo maximum par fichier)",
        LIMIT_FILE_COUNT: `${MAX_PIECES} fichiers maximum par message`,
        LIMIT_UNEXPECTED_FILE: `${MAX_PIECES} fichiers maximum par message`,
      };
      return res
        .status(400)
        .json({ message: messages[err.code] || err.message });
    }
    req.pieces_jointes = (req.files || []).map((f) => {
      const extension = path.extname(f.originalname).toLowerCase();
      return {
        // multer lit les noms en latin1 : on les remet en UTF-8 (accents)
        nom: Buffer.from(f.originalname, "latin1")
          .toString("utf8")
          .slice(0, 200),
        fichier: f.filename,
        type: MIME_PAR_EXTENSION[extension] || "application/octet-stream",
        taille: f.size,
      };
    });
    next();
  });
};

const cheminPieceJointe = (nomFichier) =>
  path.join(dossierPrive, path.basename(nomFichier));

const supprimerPiecesJointes = (pieces = []) => {
  pieces.forEach((p) => {
    fs.unlink(cheminPieceJointe(p.fichier), () => {});
  });
};

module.exports = {
  uploadFichier,
  uploadPiecesJointes,
  cheminPieceJointe,
  supprimerPiecesJointes,
};
