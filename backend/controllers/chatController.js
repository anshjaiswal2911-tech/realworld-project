import { askGemini } from "../services/gemini.js";

export const chat = async (req, res) => {
  try {
    const { message } = req.body;

    const reply = await askGemini(message);

    res.json({
      success: true,
    reply: reply,
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};