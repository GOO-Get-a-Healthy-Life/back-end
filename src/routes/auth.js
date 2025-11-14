const express = require("express");
const router = express.Router();
// Importa o controller real
const authController = require("../controllers/authController");

// Rota de teste
router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Rota de autenticação funcionando!",
  });
});

// Rota de login (agora usa o controller)
router.post("/login", authController.login);

// Rota de registro (agora usa o controller)
router.post("/register", authController.register);

module.exports = router;
