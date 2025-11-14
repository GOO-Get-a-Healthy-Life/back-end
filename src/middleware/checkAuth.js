const jwt = require("jsonwebtoken");

// Este é o middleware que vai proteger suas rotas
module.exports = (req, res, next) => {
  try {
    // 1. Pega o token do cabeçalho 'Authorization'
    // O formato esperado é: "Bearer [token]"
    const token = req.headers.authorization.split(" ")[1];

    // 2. Verifica e decodifica o token
    // Usa o mesmo JWT_SECRET do .env
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Adiciona os dados do usuário (do token) ao objeto 'req'
    // Assim, a próxima rota (ex: habitsController) saberá quem é o usuário
    req.userData = {
      userId: decodedToken.userId,
      email: decodedToken.email,
    };

    // 4. Passa para a próxima função (o controller)
    next();
  } catch (error) {
    // Se o token for inválido, não tiver token, ou expirar
    console.error("Erro de autenticação em checkAuth:", error.message);
    return res.status(401).json({
      message: "Autenticação falhou.",
    });
  }
};
