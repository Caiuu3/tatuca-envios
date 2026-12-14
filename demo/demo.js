// Sobe o sistema com dados inventados, numa pasta separada (demo/data). Cada execução começa do zero.
'use strict';
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, 'data');
const FOTOS = path.join(DATA, 'fotos');
fs.mkdirSync(FOTOS, { recursive: true });

const HORA = 36e5, agora = Date.now();
const iso = (horas) => new Date(agora - horas * HORA).toISOString();
const foto = 'de'.repeat(16);
fs.copyFileSync(path.join(__dirname, 'volume.jpg'), path.join(FOTOS, foto + '.jpg'));

// [item, destino, quem pediu, patrimônio, observação, modo, criado há (h), saiu há (h)]
const linhas = [
  ['Notebook Dell Latitude', 'Filial Norte', 'Marina Alves', 'NB-0142', '', 'entrega', 310, 290],
  ['2 monitores 24"', 'Loja Centro', 'Rafael Nunes', 'MN-0311', '', 'entrega', 288, 262],
  ['Impressora térmica', 'Expedição', 'Bianca Prado', 'IM-0027', '', 'entrega', 266, 239],
  ['Teclado e mouse', 'Filial Leste', 'Otávio Reis', '', '', 'retirada', 215, 208],
  ['Switch 24 portas', 'Filial Sul', 'Helena Dias', 'SW-0009', '', 'entrega', 190, 168],
  ['Computador Dell', 'Financeiro', 'Igor Matos', 'PC-0205', '', 'entrega', 150, 144],
  ['Toner HP 85A', 'Loja Centro', 'Rafael Nunes', '', '', 'entrega', 122, 97],
  ['Nobreak 1500 VA', 'Filial Norte', 'Marina Alves', 'NK-0018', '', 'entrega', 80, 51],
  ['Leitor de código de barras', 'Expedição', 'Bianca Prado', 'LC-0044', '', 'entrega', 30, 3],
  ['Notebook Lenovo ThinkPad', 'Filial Sul', 'Helena Dias', 'NB-0160', 'Vai com fonte e mochila', 'entrega', 55.4, null],
  ['Roteador Wi-Fi', 'Filial Leste', 'Otávio Reis', 'RT-0031', '', 'entrega', 39.2, null],
  ['Toner HP 85A', 'Loja Centro', 'Rafael Nunes', '', 'Prateleira 2, caixa azul', 'entrega', 21.7, null],
  ['3 cabos HDMI', 'Filial Norte', 'Marina Alves', '', '', 'retirada', 9.3, null],
  ['Computador Dell', 'Financeiro', 'Igor Matos', 'PC-0231', '', 'entrega', 1.6, null],
];
const envios = {};
linhas.forEach(([item, destino, pedidoPor, patrimonio, obs, modo, criado, saiu], i) => {
  const n = i + 1, foi = saiu !== null, levou = foi && modo === 'entrega';
  envios['demo' + n] = {
    n, item, destino, pedidoPor, patrimonio, obs, modo, contato: '',
    retira: modo === 'retirada' ? 'Transportadora' : '', criado: iso(criado),
    status: foi ? 'entregue' : 'aguardando', entregueEm: foi ? iso(saiu) : null,
    entregueA: foi && modo === 'retirada' ? 'Transportadora' : '', saiuEm: null,
    comprovante: levou ? { em: iso(saiu), por: 'TI', codigo: `TI-${String(n).padStart(3, '0')}-D3M0`, foto: 'local:' + foto } : null,
  };
});
fs.writeFileSync(path.join(DATA, 'envios.json'), JSON.stringify(envios, null, 1));

process.env.DATA_DIR = DATA;
require('../server.js');
