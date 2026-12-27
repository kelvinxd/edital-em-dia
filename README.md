# Edital em Dia

Plano de estudos para concurso público que funciona **sem internet**. Você cola o edital, escolhe seus dias e horários, e a ferramenta monta as metas de cada dia até a prova.

É um arquivo só. Não tem instalação, conta nem servidor.

### [Baixar o Edital em Dia](https://github.com/kelvinxd/edital-em-dia/releases/latest/download/edital-em-dia.html)

Salve o arquivo `edital-em-dia.html` e abra com dois cliques, no Chrome ou no Edge.

[![Demonstração: colar o edital, excluir fins de semana, mudar horários e marcar viagem](imagens/demonstracao.gif)](imagens/demonstracao.mp4)

[Assistir ao vídeo completo (2min26, com legendas)](imagens/demonstracao.mp4)

## Como usar

1. **Cole o edital.** Copie o conteúdo programático do PDF (Ctrl+C) e cole na tela inicial (Ctrl+V). As matérias e os tópicos são separados na hora, com o tempo de teoria já estimado. Se o texto trouxer a banca e a data da prova, elas também são preenchidas.
2. **Confira e ajuste.** Renomeie, junte, divida ou exclua. Dê peso às matérias e marque o que você já domina.
3. **Defina seus dias e horários** e clique em **Gerar minhas metas**.
4. **Cumpra as metas do dia** e registre o que fez: tópico, tempo, questões feitas e acertos.

Quer ver antes de colar o seu? Clique em **Ver com um edital de exemplo**.

## Datas e horários

![Calendário com a semana padrão e o mês](imagens/calendario.png)

| Para | Faça |
|---|---|
| Mudar a data da prova | **Ajustes > Data da prova**. O plano inteiro se recalcula. |
| Não estudar no fim de semana | **Calendário > Excluir fins de semana** |
| Começar em um horário diferente a cada dia | **Calendário > Semana padrão**: hora de início e duração de cada dia, com mais de um horário se quiser |
| Mudar só um dia | Toque no dia, no calendário |
| Marcar viagem ou folga longa | **Calendário > Marcar viagem ou folga longa** |
| Folgar nos feriados | **Calendário > Folgar nos feriados nacionais**. Carnaval e Corpus Christi são uma opção à parte. |
| Começar hoje mais tarde | **Hoje > Hoje começo às** |

## Como as metas são calculadas

![Metas de hoje, com horário e motivo](imagens/hoje.png)

- O ponto de partida é o que falta do edital e o tempo que resta de hoje até a prova.
- Cada tópico passa por teoria, questões logo em seguida e revisões por questões. A revisão volta mais cedo quando o acerto está baixo.
- Matérias com mais peso recebem mais tempo.
- Meta não cumprida não vira atraso acumulado: o plano se refaz a cada dia.
- Se o edital não couber no prazo, a ferramenta avisa, encurta a teoria e mostra quais tópicos ficam de fora, começando pelos de menor peso.
- Nos últimos dias antes da prova não entra assunto novo. A véspera é leve.

O tempo de teoria de cada tópico é uma estimativa feita pelo tamanho do texto. Ajuste onde ela não combinar com você.

## Desempenho

![Acerto e horas por semana, com o resultado por matéria](imagens/desempenho.png)

Acerto por semana, por matéria e por tópico, nota líquida para provas em que o erro anula um acerto, horas planejadas e feitas, e a previsão de cobertura do edital no seu ritmo real.

## Seus dados

Ficam só no navegador do seu computador. Nada é enviado para lugar nenhum.

- **Baixe um backup toda semana**, em **Ajustes > Baixar backup**. Limpar os dados de navegação apaga o estudo.
- Para usar em outro aparelho, leve o backup e restaure lá. Não há sincronização.
- Não use em janela anônima: ela descarta tudo ao fechar.

## Uso e contribuições

Baixe e use à vontade nos seus estudos.

Este repositório é só para download: não recebe contribuições, pedidos de alteração nem relatos de problema. O código não tem licença aberta. Para publicar ou vender uma versão modificada, peça autorização ao autor.

As fontes embutidas, Gabarito e Hanken Grotesk, têm licença própria (SIL Open Font License 1.1), disponível em [`codigo/fontes`](codigo/fontes).

## Código

A pasta [`codigo`](codigo) tem os arquivos que formam o `edital-em-dia.html`. Para montar de novo: `python3 codigo/monta.py`.
