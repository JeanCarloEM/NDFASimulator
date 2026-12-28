# NDFASimulator

[Simulador principal](https://ndfasimulator.jcem.pro/) · [Legado 0.221](https://ndfasimulator.jcem.pro/legado.html) · [Laboratório v2](design/principal/v2/README.md) · [Marca v1](design/principal/v1/marca.html)

A edição principal é mantida, implementada e evoluída com IA. A publicação inicial usa uma cópia independente da versão de 2017. A nova interface e o núcleo em TypeScript aguardam aprovação. O legado conserva o trabalho original, criado sem qualquer ajuda de IA ou agentes.

Em um navegador com JavaScript e acesso às CDNs, escolha **Bit inicia 1 e termina 0**, informe `10` e clique no controle ao lado da palavra. Compare com `11`. Recarregue antes de trocar entre os dois modelos binários para evitar acúmulo de estados na versão atual.

The AI-assisted main edition initially ships an independent copy of the 2017 simulator. The original legacy application was developed entirely without AI or agents. Reload before switching between the two binary presets.

[RCF](RCF.md) delimita os contratos das duas edições. [AGENTS.md](AGENTS.md) orienta a manutenção com Axiotrel. Para verificar a governança, use Node.js 24+, npm e `npm run update:agents -- --check`. O site estático é servido de `master/docs`.

## Projeto original · Original project

## Português

Um [Autômato Finito](https://pt.wikipedia.org/wiki/Teoria_dos_aut%C3%B4matos) é uma [máquina de estados](https://pt.wikipedia.org/wiki/M%C3%A1quina_de_estados_finita), como a [Máquina de Turing](https://pt.wikipedia.org/wiki/M%C3%A1quina_de_Turing).

Este é um trabalho de 2017 da disciplina **Linguagens Formais e Autômatos**, do curso de Ciência da Computação. O objetivo foi construir um programa — utilizando qualquer linguagem — capaz de simular um [Autômato Finito Determinístico (AFD | DFA)](https://pt.wikipedia.org/wiki/Aut%C3%B4mato_finito_determin%C3%ADstico) e um [Autômato Finito Não Determinístico (AFND | NFA)](https://pt.wikipedia.org/wiki/M%C3%A1quina_de_estados_finitos_n%C3%A3o_determin%C3%ADstica).

O **NDFASimulator** percorre estados manualmente em JavaScript. A interface usa CSS e Zepto. Há expressões regulares auxiliares para caracteres e destinos. A decisão de aceitação resulta do percurso do autômato.

O projeto foi concebido e implementado integralmente em 2017, sem auxílio de inteligência artificial em qualquer etapa de sua criação. Por se tratar de uma implementação daquele período, sua execução pode depender da compatibilidade do navegador com os scripts e recursos utilizados.

[Veja uma demonstração online](https://ndfasimulator.jcem.pro/legado.html).

## English

A [Finite Automaton](https://en.wikipedia.org/wiki/Automata_theory) is a [state machine](https://en.wikipedia.org/wiki/Finite-state_machine), such as a [Turing Machine](https://en.wikipedia.org/wiki/Turing_machine).

This project was developed in 2017 for the **Formal Languages and Automata** course of the Computer Science program. Its objective was to build a program — using any programming language — capable of simulating a [Deterministic Finite Automaton (DFA)](https://en.wikipedia.org/wiki/Deterministic_finite_automaton) and a [Nondeterministic Finite Automaton (NFA)](https://en.wikipedia.org/wiki/Nondeterministic_finite_automaton).

**NDFASimulator** traverses states manually in JavaScript. The interface uses CSS and Zepto. Auxiliary regular expressions handle characters and destinations. The state traversal determines acceptance.

The project was entirely conceived and implemented in 2017, without artificial-intelligence assistance at any stage of its creation. As an implementation from that period, its execution may depend on browser compatibility with the scripts and features it uses.

[View the online demonstration](https://ndfasimulator.jcem.pro/legado.html).

## Licenciamento · Licensing

**Principal** — O código próprio novo segue a [Mozilla Public License 2.0 (MPL-2.0)](https://www.mozilla.org/MPL/2.0/). Consulte [P12 do RCF](_RCF/principal/RCF.md#licenciamento-da-edição-principal) e o [código-fonte](https://github.com/JeanCarloEM/NDFASimulator). A cópia transitória do simulador de 2017, os modelos históricos e os componentes de terceiros mantêm suas licenças de origem.

**Main edition** — New first-party code is licensed under MPL-2.0. The transitional copy of the 2017 simulator, historical examples and third-party components retain their original licenses.

### Legado de 2017 · 2017 legacy edition

O arquivo [LICENSE](LICENSE) contém a licença MIT dos dois arquivos históricos identificados abaixo.

**NDFASimulator** © 2017 [Jean Carlo EM](http://jeancarloem.com/).

Os arquivos *lfa.js* e *lfa.min.js* são disponibilizados nos termos da licença [MIT](https://opensource.org/licenses/MIT). Todos os demais conteúdos são disponibilizados sob as licenças [CC BY-SA 4.0+](https://creativecommons.org/licenses/by-sa/4.0/) e [LGPL 3.0+](https://www.gnu.org/licenses/lgpl-3.0.en.html), salvo indicação expressa em contrário ou conteúdo pertencente a terceiros.

The *lfa.js* and *lfa.min.js* files are distributed under the terms of the [MIT License](https://opensource.org/licenses/MIT). All other content is distributed under the [CC BY-SA 4.0+](https://creativecommons.org/licenses/by-sa/4.0/) and [LGPL 3.0+](https://www.gnu.org/licenses/lgpl-3.0.en.html) licenses, unless expressly stated otherwise or when the content belongs to third parties.
