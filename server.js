const express = require('express');
const { google } = require('googleapis');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getAuth() {
  const credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS);
  return new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
}

async function ensureHeader(sheets) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: 'Confirmações!A1',
  });
  if (!res.data.values) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Confirmações!A1',
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [['Data/Hora', 'Nome Completo', 'CPF', 'Tipo']] },
    });
  }
}

app.post('/api/confirmar', async (req, res) => {
  const { convidados } = req.body;

  if (!convidados || !Array.isArray(convidados) || convidados.length === 0) {
    return res.status(400).json({ error: 'Dados inválidos.' });
  }
  for (const c of convidados) {
    if (!c.nome || !c.cpf) {
      return res.status(400).json({ error: 'Nome e CPF são obrigatórios para todos os convidados.' });
    }
  }

  try {
    const auth = getAuth();
    const sheets = google.sheets({ version: 'v4', auth });
    await ensureHeader(sheets);

    const now = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    const rows = convidados.map((c, i) => [
      now,
      c.nome.trim(),
      c.cpf.trim(),
      i === 0 ? 'Titular' : `Acompanhante ${i}`,
    ]);

    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Confirmações!A:D',
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: rows },
    });

    res.json({ success: true, total: convidados.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao salvar confirmação. Tente novamente.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
