require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const [email, motDePasse] = process.argv.slice(2);

const lancer = async () => {
  if (!email || !motDePasse) {
    console.log("Usage : node src/scripts/resetMotDePasse.js email motdepasse");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    console.log("Aucun utilisateur avec cet email");
    process.exit(1);
  }

  user.mot_de_passe = await bcrypt.hash(motDePasse, 10);
  await user.save();
  console.log(
    "Mot de passe remplace pour",
    user.email,
    "(role :",
    user.role + ")",
  );
  process.exit(0);
};

lancer().catch((e) => {
  console.log("Erreur :", e.message);
  process.exit(1);
});
