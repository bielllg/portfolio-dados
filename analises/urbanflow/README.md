# UrbanFlow · Quando e como os sinistros de BH ficam fatais

Análise em Power BI sobre os **207.455 boletins de sinistros com vítima** de Belo Horizonte, de 01/01/2011 a 31/08/2026. É a parte analítica do projeto [UrbanFlow](https://github.com/bielllg/urbanflow) e usa os mesmos dados.

## Pergunta

Onde, quando e em que tipo de sinistro o risco de um boletim ser fatal é maior?

## O que os dados mostram

1. **A madrugada é pequena em volume e grande em gravidade.** Das 0h às 5h acontecem 6,3% dos sinistros e 21,5% dos fatais. São 34,3 fatais por mil boletins, contra 8,4 no restante do dia (4,1 vezes).
2. **Atropelamento de pessoa pesa quase o triplo do seu volume.** É 12,7% dos sinistros e 34,8% dos fatais.
3. **O pico de volume não é o pico de risco.** O volume se concentra entre 17h e 18h. Domingo é o dia com menos boletins e com a maior proporção de fatais.

De janeiro a agosto de 2026 houve 2,0% menos sinistros e 27,3% menos fatais que no mesmo período de 2025 (72 contra 99). São poucos casos, e um único ano não define tendência.

## Recomendação

Priorizar a proteção de pedestres e a fiscalização na madrugada. Antes de decidir onde agir, cruzar com dados de fluxo de veículos e pedestres e investigar as causas, que esta base não informa.

## Limitações

- "Fatal" é o indicador do boletim. A contagem é de boletins fatais, não de mortes.
- Não há medida de exposição (veículos ou pedestres circulando). Os achados comparam proporções entre boletins, não a chance de alguém se acidentar.
- A taxa por 10 mil habitantes usa residentes do Censo 2022 em todos os anos. A Centro-Sul recebe muita gente de fora e aparece inflada.
- Não há coordenadas de 2011 a 2015 (um boletim ou nenhum por ano). Por isso o relatório usa a regional, sem mapa.
- Os dados não dizem por que a madrugada é mais grave.

## Tratamento dos dados

| Problema | Decisão |
|---|---|
| "Hipercentro" só aparece como regional separada a partir de 2024 | Somado à Centro-Sul, para a série ser comparável |
| O mesmo tipo aparece com duas grafias (capotamento, queda de carga) | Grafias unificadas |
| O atropelamento de pessoa vem separado em "com vítima fatal" e "sem vítima fatal" | Unificado; sem isso a letalidade por tipo seria circular |
| Hora não informada em 46 boletins | Mantida vazia |
| 4.975 boletins sem regional | Mantidos como "Regional não informada" e fora da taxa por habitante |

## Modelo

Estrela com um fato (`fSinistros`, um boletim por linha) e três dimensões (`dData`, `dHora`, `dRegional`), relações de muitos para um com filtro em uma direção. As medidas DAX estão em [`fSinistros.tmdl`](UrbanFlow.SemanticModel/definition/tables/fSinistros.tmdl).

## Como abrir

1. Baixe o repositório e abra `UrbanFlow.pbip` no Power BI Desktop. Se ele não abrir, atualize o Power BI Desktop e, em Opções → Recursos de visualização, ative o formato de projeto (`.pbip`), TMDL e PBIR, caso essas opções apareçam.
2. Clique em **Atualizar**. Os dados (cerca de 39 MB) vêm direto do GitHub, numa versão fixa do repositório UrbanFlow. Se pedir credencial, escolha **Anônimo**.
3. Confira os valores abaixo, sem nenhum filtro.

## Conferência

| Onde | Valor esperado |
|---|---|
| Sinistros | 207.455 |
| Sinistros fatais | 2.070 |
| Fatais por mil | 10,0 |
| Variação de sinistros | -2,0% |
| Variação de fatais | -27,3% |
| Madrugada: % dos sinistros / % dos fatais | 6,3% / 21,5% |
| Atropelamento de pessoa: % dos sinistros / % dos fatais | 12,7% / 34,8% |
| Centro-Sul: sinistros / média anual por 10 mil | 36.907 / 89 |

Esses valores foram calculados fora do Power BI, reproduzindo a lógica das medidas. O projeto passou nos esquemas JSON da Microsoft e o modelo carregou na biblioteca TMDL, mas **ainda não foi aberto no Power BI Desktop**.

## Fonte

[Relação de ocorrências de acidentes de trânsito com vítima](https://dados.pbh.gov.br/dataset/relacao-de-ocorrencias-de-acidentes-de-transito-com-vitima) (BHTRANS) e população por bairro do Censo 2022 (Dados Abertos PBH).
