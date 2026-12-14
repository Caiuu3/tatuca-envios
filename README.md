<div align="center">

<img src="public/tatu.svg" alt="Tatu carregando uma caixa nas costas, mascote da Tatuca" width="170">

# Tatuca Envios

**O que a TI separou, para quem vai, há quanto tempo espera e a foto de quando saiu.**

![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-1E3A9E?style=flat-square&logo=nodedotjs&logoColor=9BE8C4)
![JavaScript](https://img.shields.io/badge/JavaScript-puro-1E3A9E?style=flat-square&logo=javascript&logoColor=9BE8C4)
![Dependências](https://img.shields.io/badge/depend%C3%AAncias-zero-1E3A9E?style=flat-square)

<img src="docs/prints/painel.png" alt="Painel com os volumes na prateleira, os números do dia e a lista do que está esperando sair" width="900">

</div>

## Por que eu fiz

Trabalho com TI e sei como é o dia a dia. A gente separa um notebook para uma filial, deixa um toner na prateleira, empresta um monitor, e muita coisa dessas não vai para sistema nenhum. Fica na cabeça de quem fez, num post-it ou numa conversa perdida no celular.

Funciona até alguém perguntar: "aquele notebook já foi?". Aí começa a caça. Quem separou? Saiu quando? Foi com quem? Se a pessoa que sabia está de folga, ninguém responde.

Fiz o Tatuca Envios para tirar isso da memória. Cada volume ganha um número, que se escreve na caixa, e um prazo de dois dias. Na tela, ele é uma plaquinha que anda pela prateleira conforme o tempo passa. Se o prazo estoura, a plaquinha cai na faixa vermelha e a linha fica vermelha junto.

Na hora de sair, o sistema pede uma foto. Sem ela, o despacho com motorista não é confirmado. Se alguém perguntar depois pelo notebook da filial, o comprovante está lá, com foto, data e número.

## Quem é a Tatuca

Uma rede de papelarias que eu inventei para este projeto. Ela tem matriz, filiais e uma TI que vive mandando equipamento de um lado para o outro. O mascote é um tatu porque ele já anda com a carga nas costas.

A cor também trabalha: azul e verde são da marca, e o vermelho ficou reservado para volume atrasado e para erro. Se apareceu vermelho na tela, alguém precisa olhar.

## Despachar leva dois gestos

<table>
<tr>
<td width="300" valign="top"><img src="docs/prints/despacho.gif" alt="Despacho no celular: desliza, fotografa o volume, desliza de novo e o item sai da lista" width="280"></td>
<td valign="top">

1. Deslize o volume para despachar.
2. Fotografe a caixa. O segundo deslize só libera depois da foto.
3. Deslize para confirmar. O volume sai da lista e o comprovante fica salvo.

Com o deslize, um toque sem querer não dá baixa em nada. E se você confirmar o volume errado, é só tocar em **Desfazer**.

No computador, o gesto funciona com o mouse ou com a tecla Enter.

</td>
</tr>
</table>

## O que fica guardado

Todo volume que sai com o motorista gera um comprovante, que pode ser baixado em PNG e mandado para quem pediu.

<table>
<tr>
<td width="38%" valign="top"><img src="docs/prints/comprovante.png" alt="Comprovante com número, destino, data, foto do volume e carimbo Despachado"></td>
<td valign="top"><img src="docs/prints/enviados.png" alt="Lista de volumes enviados, com data de saída e comprovante"></td>
</tr>
</table>

## Etiqueta pronta para colar na caixa

A segunda aba monta uma etiqueta A4 com destino, responsável e lista de equipamentos. A prévia acompanha o que você digita, e a fonte diminui sozinha quando a lista é grande, para tudo caber em uma folha. Ela sai em preto e branco, para servir em qualquer impressora.

<img src="docs/prints/etiqueta.png" alt="Tela de etiquetas: formulário à esquerda e prévia da folha A4 à direita" width="900">

## Outras telas

<table>
<tr>
<td valign="top"><img src="docs/prints/cadastro.png" alt="Formulário de novo envio"></td>
<td width="24%" valign="top"><img src="docs/prints/celular.png" alt="Painel aberto no celular"></td>
</tr>
</table>

O sistema também tem:

- busca por destino, item, patrimônio ou número (tecla `/`);
- filtro por destino;
- gráfico do que ficou na prateleira nos últimos 14 dias e o tempo mediano até sair;
- atualização ao vivo: o que muda em uma tela aparece nas outras sem recarregar.

## Como funciona por dentro

```mermaid
flowchart LR
  A["Computador da TI"] -->|cadastra e acompanha| S["server.js"]
  B["Celular"] -->|fotografa e despacha| S
  S -->|atualiza ao vivo| A
  S -->|atualiza ao vivo| B
  S --> D[("envios.json + fotos")]
```

Eu queria algo que rodasse em qualquer computador da TI, sem servidor dedicado, banco de dados ou `npm install`. Por isso mantive tudo simples:

| Parte | Como foi feita |
|---|---|
| Servidor | Node.js só com módulos nativos |
| Tempo real | Server-Sent Events, com reconexão automática |
| Dados | Um arquivo JSON, gravado em um temporário e trocado no fim, para uma queda no meio não deixar o arquivo pela metade |
| Fotos | Reduzidas no celular antes do envio e salvas em disco |
| Interface | HTML, CSS e JavaScript puros |
| Gesto | Segue o dedo e termina em uma animação de mola, com velocidade e ponto de retorno |
| Acessibilidade | Gesto pelo teclado, textos para leitor de tela e respeito à opção de reduzir movimento |

## Rode no seu computador

Você precisa do [Node.js](https://nodejs.org) 18 ou mais novo.

```bash
git clone https://github.com/Caiuu3/tatuca-envios.git
cd tatuca-envios
npm run demo
```

Abra <http://localhost:8080>. A demonstração já vem com volumes inventados e recomeça do zero toda vez que você a inicia.

Para começar com a lista vazia e guardar os dados na pasta `data/`, use `npm start`. No Windows, os arquivos da pasta `windows/` iniciam o servidor com janela ou escondido, e o modo escondido o religa se ele cair.

> **Use só em rede interna.** O sistema não tem login: quem alcança o endereço consegue ver e alterar os envios. Para abrir na internet, seria preciso colocar autenticação antes.

## Quem fez

Sou o **Caio Rodrigues** e trabalho com TI. A ideia é minha, e fui eu que conduzi o projeto: levantei o que a rotina pedia, defini como cada tela devia funcionar, testei e fui pedindo mudanças até ficar do jeito certo. Programei com a ajuda do Claude Code.

---

<sub>A Tatuca não existe. Empresa, pessoas, destinos, patrimônios e fotos das telas são inventados.</sub>
