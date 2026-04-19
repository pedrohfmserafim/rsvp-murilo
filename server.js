const express = require('express');
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const EXCEL_FILE = path.join(__dirname, 'confirmacoes.xlsx');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getOrCreateWorkbook() {
  if (fs.existsSync(EXCEL_FILE)) {
    return xlsx.readFile(EXCEL_FILE);
  }
  const wb = xlsx.utils.book_new();
  const ws = xlsx.utils.aoa_to_sheet([['Data/Hora', 'Nome Completo', 'CPF', 'Tipo']]);
  ws['!cols'] = [{ wch: 20 }, { wch: 35 }, { wch: 16 }, { wch: 16 }];
  xlsx.utils.book_append_sheet(wb, ws, 'Confirmações');
  return wb;
}

app.post('/api/confirmar', (req, res) => {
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
    const wb = getOrCreateWorkbook();
    const ws = wb.Sheets['Confirmações'];
    const now = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

    convidados.forEach((c, i) => {
      xlsx.utils.sheet_add_aoa(ws, [[now, c.nome.trim(), c.cpf.trim(), i === 0 ? 'Titular' : `Acompanhante ${i}`]], { origin: -1 });
    });

    xlsx.writeFile(wb, EXCEL_FILE);
    res.json({ success: true, total: convidados.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao salvar confirmação.' });
  }
});

app.get('/admin/download', (req, res) => {
  if (!fs.existsSync(EXCEL_FILE)) {
    return res.status(404).send('Nenhuma confirmação registrada ainda.');
  }
  res.download(EXCEL_FILE, 'confirmacoes-murilo.xlsx');
});

app.get('/ping', (req, res) => res.send('ok'));

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
