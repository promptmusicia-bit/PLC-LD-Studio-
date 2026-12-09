# PLC LD Studio v0.3.0

Plataforma web educativa de programação PLC em Ladder Diagram (LD), com editor visual, motor de simulação local, ilustração de componentes e exercícios.

## Executar
1. Extraia o ZIP.
2. Abra `index.html` num navegador moderno.
3. Para PWA/offline e publicação, sirva por `localhost` ou HTTPS.

## Publicar no GitHub Pages
1. Crie um repositório GitHub.
2. Carregue o conteúdo desta pasta na raiz do repositório.
3. Abra **Settings → Pages**.
4. Seleccione **Deploy from a branch**, ramo `main` e pasta `/ (root)`.
5. Guarde. O GitHub Pages disponibilizará o endereço do site.

## As sete evoluções reunidas na v0.3
1. **Editor Ladder gráfico:** arrastar e soltar componentes, slots de inserção, múltiplos rungs, ramificações paralelas, zoom, propriedades, remoção, Undo/Redo.
2. **Biblioteca ilustrativa:** alternância entre símbolos LD, PNG e modo misto; biblioteca de componentes e imagens.
3. **Simulação industrial 2D:** animação de contactor, motor, lâmpada, esteira, sensor, depósito e cilindro; estados sincronizados com saídas e entradas.
4. **Motor PLC educativo:** ciclos de scan, contactos NO/NC, bobinas Q, memórias M, TON, TOF, TP, CTU, CTD, CTUD simplificado, comparador e soma.
5. **Academia PLC:** exercícios progressivos com instruções e carregamento de alguns exemplos.
6. **Ferramentas de projecto:** tabela de variáveis, validação estrutural, importação/exportação JSON, exportação do diagrama SVG, impressão/PDF, novo projecto.
7. **Experiência de utilização:** interface responsiva, tema escuro, navegação por áreas, PWA básica e painel de diagnóstico.

## Editor
- Arraste um botão de componente para um espaço tracejado no rung.
- Também pode clicar num botão da barra para inserir no ramo actualmente seleccionado.
- Clique num componente para alterar endereço, identificação e parâmetros.
- Use `＋ Rung` para nova rede e `⑂ Paralelo` para adicionar um ramo OR.
- Elementos em série formam AND; ramos paralelos formam OR.
- O contacto NO conduz quando a variável é 1; NC conduz quando é 0.
- Bobinas escrevem o resultado da rede no endereço de saída/memória.
- `RUN`, `Ciclo único` e `Reset` controlam a execução didáctica.

## Instruções funcionais
- TON: acumula tempo enquanto a entrada está verdadeira e activa Q ao atingir PT.
- TOF: mantém Q activa durante PT após a entrada passar a falsa.
- TP: gera um pulso temporizado após flanco ascendente.
- CTU/CTD: incrementam/decrementam em flanco ascendente; CTUD está implementado como contador crescente/decrescente demonstrativo simplificado.
- CMP: compara A >= B; ADD soma A + B e publica o resultado no endereço configurado.

## Limitações importantes
- É um protótipo educativo, não um ambiente de engenharia certificado IEC 61131-3.
- A inserção gráfica usa slots e arrastar/soltar; não é ainda um editor livre com fios desenhados manualmente ou encaminhamento automático completo.
- A semântica de temporizadores, contadores, ordem de escrita de bobinas e actualização de memória é simplificada para formação. Não representa todas as particularidades de PLCs comerciais.
- A simulação 2D é ilustrativa; não é um modelo físico validado.
- Não existe ligação a hardware PLC, OPC UA, Modbus ou dispositivos reais.
- A exportação do diagrama é SVG; a opção PDF usa a função de impressão do navegador.

## Segurança
Nunca utilize este protótipo para comandar máquinas reais, instalações eléctricas, elevadores, sistemas de emergência ou funções de segurança. Use apenas em contexto educativo isolado.

## Licença
MIT. Consulte `LICENSE`.
