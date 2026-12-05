require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const [email, motDePasse] = process.argv.slice(2);

const lancer = async () => {
  if (!email || !motDePasse) {
    console.log("Usage : node src/scripts/testLogin.js email motdepasse");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Base utilisee par le serveur :", mongoose.connection.name);

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    console.log("Aucun utilisateur avec cet email dans CETTE base.");
    console.log(
      "Nombre d'utilisateurs dans cette base :",
      await User.countDocuments(),
    );
    process.exit(0);
  }

  console.log(
    "Utilisateur trouve. role :",
    user.role,
    "| statut :",
    user.statut,
  );
  const hash = user.mot_de_passe || "";
  console.log("Mot de passe stocke en hash bcrypt :", /^\$2[aby]\$/.test(hash));
  console.log("Mot de passe correct :", await bcrypt.compare(motDePasse, hash));
  process.exit(0);
};

lancer().catch((e) => {
  console.log("Erreur :", e.message);
  process.exit(1);
});
