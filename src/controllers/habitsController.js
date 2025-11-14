const pool = require("../config/db");

/**
 * (C)REATE - Cria um novo hábito
 * Rota: POST /api/habits
 */
exports.createHabit = async (req, res) => {
  // 1. Recebe os dados enviados pelo frontend (via AppContext > api.post)
  const { title, description, category, frequency, icon } = req.body;

  // 2. Pega o ID do usuário do token (injetado pelo middleware checkAuth)
  // Isso garante que o hábito será salvo para o usuário certo.
  const userId = req.userData.userId;

  // 3. Validação simples
  if (!title) {
    return res.status(400).json({ message: "O título é obrigatório." });
  }

  try {
    // 4. Insere no banco de dados
    const newHabit = await pool.query(
      `INSERT INTO habits (user_id, title, description, category, frequency, icon)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`, // O 'RETURNING *' devolve o hábito criado com o ID gerado
      [userId, title, description, category, frequency, icon]
    );

    // 5. Responde ao frontend com o hábito criado
    res.status(201).json({
      message: "Hábito criado com sucesso!",
      habit: newHabit.rows[0],
    });
  } catch (err) {
    console.error("Erro em createHabit:", err.message);
    res.status(500).json({ message: "Erro interno do servidor." });
  }
};

/**
 * (R)EAD - Busca todos os hábitos do usuário
 * Rota: GET /api/habits
 */
exports.getAllHabits = async (req, res) => {
  const userId = req.userData.userId;

  try {
    // Busca apenas os hábitos DESTE usuário
    const allHabits = await pool.query(
      "SELECT * FROM habits WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );

    res.status(200).json({
      habits: allHabits.rows,
    });
  } catch (err) {
    console.error("Erro em getAllHabits:", err.message);
    res.status(500).json({ message: "Erro interno do servidor." });
  }
};

/**
 * (U)PDATE - Atualiza um hábito (ex: marcar progresso)
 * Rota: PUT /api/habits/:id
 */
exports.updateHabit = async (req, res) => {
  const habitId = req.params.id;
  const userId = req.userData.userId;

  // Pega os campos possíveis de atualização
  const { title, description, category, frequency, icon, progress } = req.body;

  // Lógica para montar a query dinamicamente (atualiza só o que foi enviado)
  const fields = [];
  const values = [];
  let paramIndex = 1;

  if (title) {
    fields.push(`title = $${paramIndex++}`);
    values.push(title);
  }
  if (description) {
    fields.push(`description = $${paramIndex++}`);
    values.push(description);
  }
  if (category) {
    fields.push(`category = $${paramIndex++}`);
    values.push(category);
  }
  if (frequency) {
    fields.push(`frequency = $${paramIndex++}`);
    values.push(frequency);
  }
  if (icon) {
    fields.push(`icon = $${paramIndex++}`);
    values.push(icon);
  }
  if (progress !== undefined) {
    fields.push(`progress = $${paramIndex++}`);
    values.push(progress);
  }

  if (fields.length === 0) {
    return res.status(400).json({ message: "Nenhum dado para atualizar." });
  }

  // Adiciona ID e UserID para o WHERE
  values.push(habitId);
  values.push(userId);

  try {
    const query = `
      UPDATE habits 
      SET ${fields.join(", ")} 
      WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1}
      RETURNING *
    `;

    const updatedHabit = await pool.query(query, values);

    if (updatedHabit.rows.length === 0) {
      return res
        .status(404)
        .json({ message: "Hábito não encontrado ou não autorizado." });
    }

    res.status(200).json({
      message: "Hábito atualizado!",
      habit: updatedHabit.rows[0],
    });
  } catch (err) {
    console.error("Erro em updateHabit:", err.message);
    res.status(500).json({ message: "Erro interno do servidor." });
  }
};

/**
 * (D)ELETE - Remove um hábito
 * Rota: DELETE /api/habits/:id
 */
exports.deleteHabit = async (req, res) => {
  const habitId = req.params.id;
  const userId = req.userData.userId;

  try {
    // Garante que deleta APENAS se o ID do hábito bater com o ID do dono (user_id)
    const deleteResult = await pool.query(
      "DELETE FROM habits WHERE id = $1 AND user_id = $2",
      [habitId, userId]
    );

    if (deleteResult.rowCount === 0) {
      return res
        .status(404)
        .json({ message: "Hábito não encontrado ou não autorizado." });
    }

    res.status(200).json({ message: "Hábito deletado com sucesso." });
  } catch (err) {
    console.error("Erro em deleteHabit:", err.message);
    res.status(500).json({ message: "Erro interno do servidor." });
  }
};
