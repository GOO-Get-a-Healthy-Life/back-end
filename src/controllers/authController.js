const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken"); // Importa o JWT
const pool = require("../config/db"); // Importa nosso pool de conexões

// --- FUNÇÃO DE REGISTRO (VOCÊ JÁ TINHA) ---
exports.register = async (req, res) => {
  // 1. Pega os dados do corpo da requisição
  const { name, email, password } = req.body;

  // 2. Validação básica (não deixa campos em branco)
  if (!name || !email || !password) {
    return res
      .status(400)
      .json({
        message: "Todos os campos (nome, email, senha) são obrigatórios.",
      });
  }

  try {
    // 3. Verifica se o e-mail já existe no banco
    const userCheck = await pool.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);

    if (userCheck.rows.length > 0) {
      return res
        .status(400)
        .json({ message: "Este e-mail já está cadastrado." });
    }

    // 4. Criptografa (Hash) a senha
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 5. Insere o novo usuário no banco de dados
    const newUser = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at, xp, level",
      [name, email, passwordHash]
    );

    // 6. Responde com sucesso (Código 201 = Criado)
    res.status(201).json({
      message: "Usuário registrado com sucesso!",
      user: newUser.rows[0], // Envia os dados do usuário criado (sem a senha!)
    });
  } catch (err) {
    console.error("Erro em authController.register:", err.message);
    res.status(500).json({ message: "Erro interno do servidor." });
  }
};

// --- FUNÇÃO DE LOGIN (NOVA) ---
exports.login = async (req, res) => {
  // 1. Pega os dados do corpo da requisição
  const { email, password } = req.body;

  // 2. Validação básica
  if (!email || !password) {
    return res.status(400).json({ message: "Email e senha são obrigatórios." });
  }

  try {
    // 3. Procura o usuário no banco
    const userResult = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );
    if (userResult.rows.length === 0) {
      // Resposta genérica para não informar se o email existe ou não
      return res.status(401).json({ message: "Credenciais inválidas." });
    }

    const user = userResult.rows[0];

    // 4. Compara a senha enviada com o hash salvo no banco
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: "Credenciais inválidas." });
    }

    // 5. Se a senha está correta, cria o Token (JWT)
    const payload = {
      userId: user.id,
      email: user.email,
      name: user.name,
    };

    // Assina o token com seu segredo do .env
    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: "1h" } // Token expira em 1 hora
    );

    // 6. Responde com sucesso, enviando o token e dados do usuário
    res.status(200).json({
      message: "Login bem-sucedido!",
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        xp: user.xp,
        level: user.level,
      },
    });
  } catch (err) {
    console.error("Erro em authController.login:", err.message);
    res.status(500).json({ message: "Erro interno do servidor." });
  }
};
