const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Session = require("../models/Session");
const Reinitialisation = require("../models/Reinitialisation");
const { envoyerEmail } = require("../utils/mailer");
const { enregistrerLog } = require("../utils/journal");
const { gererErreur } = require("../utils/erreurs");
const {
  emailValide,
  motDePasseValide,
  MESSAGE_EMAIL,
  MESSAGE_MOT_DE_PASSE,
} = require("../utils/validation");

const DUREE_LIEN_MS = 30 * 60 * 1000;
const MAX_DEMANDES_PAR_HEURE = 3;
const MESSAGE_NEUTRE =
  "Si un compte existe avec cette adresse, un e-mail de réinitialisation vient d'être envoyé.";
const MESSAGE_LIEN_INVALIDE = "Lien invalide ou expiré";

const hasher = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

exports.demanderReinitialisation = async (req, res) => {
  const email = String(req.body.email || "")
    .toLowerCase()
    .trim();
  if (!emailValide(email)) {
    return res.status(400).json({ message: MESSAGE_EMAIL });
  }

  // Même réponse que le compte existe ou non (ne révèle pas les adresses inscrites)
  res.status(200).json({ message: MESSAGE_NEUTRE });

  try {
    const user = await User.findOne({ email });
    if (!user || user.statut !== "actif") return;

    const recentes = await Reinitialisation.countDocuments({
      utilisateur: user._id,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
    });
    if (recentes >= MAX_DEMANDES_PAR_HEURE) return;

    const token = crypto.randomBytes(32).toString("hex");
    await Reinitialisation.create({
      utilisateur: user._id,
      token_hash: hasher(token),
      expire_le: new Date(Date.now() + DUREE_LIEN_MS),
    });

    const base = (process.env.FRONTEND_URL || "http://localhost:5173").replace(
      /\/+$/,
      "",
    );
    const lien = `${base}/reinitialiser-mot-de-passe?token=${token}`;

    await envoyerEmail({
      to: user.email,
      subject: "Réinitialisation de votre mot de passe",
      text:
        `Bonjour ${user.prenom || user.nom},\n\n` +
        "Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur ce lien pour en choisir un nouveau (valable 30 minutes) :\n\n" +
        `${lien}\n\n` +
        "Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe reste inchangé.\n\n" +
        "L'équipe MIT-Madagascar",
    });

    await enregistrerLog({
      utilisateur: user._id,
      action: "Demande de réinitialisation du mot de passe",
      details: user.email,
      ip: req.ip,
    });
  } catch (error) {
    console.error(error);
  }
};

exports.reinitialiserMotDePasse = async (req, res) => {
  try {
    const { token, mot_de_passe } = req.body;

    if (!token || typeof token !== "string") {
      return res.status(400).json({ message: MESSAGE_LIEN_INVALIDE });
    }
    if (!motDePasseValide(mot_de_passe)) {
      return res.status(400).json({ message: MESSAGE_MOT_DE_PASSE });
    }

    const demande = await Reinitialisation.findOne({
      token_hash: hasher(token),
      expire_le: { $gt: new Date() },
    });
    if (!demande) {
      return res.status(400).json({ message: MESSAGE_LIEN_INVALIDE });
    }

    const user = await User.findById(demande.utilisateur);
    if (!user || user.statut !== "actif") {
      return res.status(400).json({ message: MESSAGE_LIEN_INVALIDE });
    }

    user.mot_de_passe = await bcrypt.hash(mot_de_passe, 10);
    await user.save();

    // Le lien ne sert qu'une fois, et toutes les sessions ouvertes sont fermées
    await Reinitialisation.deleteMany({ utilisateur: user._id });
    await Session.updateMany(
      { utilisateur: user._id, active: true },
      { active: false },
    );

    await enregistrerLog({
      utilisateur: user._id,
      action: "Mot de passe réinitialisé",
      details: user.email,
      ip: req.ip,
      severite: "WARNING",
    });

    res
      .status(200)
      .json({
        message: "Mot de passe réinitialisé. Vous pouvez vous connecter.",
      });
  } catch (error) {
    gererErreur(error, res);
  }
};
