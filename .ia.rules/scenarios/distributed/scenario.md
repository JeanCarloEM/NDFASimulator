# Comunicação entre dispositivos e segunda tela

Ative para projetar, implementar, validar ou evoluir sessões entre dispositivos, saída secundária independente ou ambas. Uma tela responsiva única ou mera menção a P2P dispensa a rota. Aplique o núcleo e o RCF local. Somente comunicação exige §2, somente saída exige §3, ambas exigem os dois. Saída em rede usa do §2 apenas os contratos necessários ao vínculo, sem impor sessão multiparticipante.

## 1. Escolha e contratos

Levante participantes, papéis, informações privadas e públicas, ações, concorrência, conectividade LAN/WAN, hardware, sistemas, acessibilidade e falhas toleráveis. Registre por operação orçamento e método de medida de capacidade, banda, latência ponta a ponta, desvio entre telas, recursos, indisponibilidade e perda aceitável. Nenhum limite do exemplo é universal.

Separe regras de negócio, estado canônico, coordenação, transporte, projeção e adaptadores. Defina mensagens versionadas com sessão, origem autorizada, revisão, sequência, tipo e carga limitada. Especifique serialização, negociação de versão, validação, idempotência, expiração e erro. Autentique as pontas, autorize por ação e destino, proteja integridade e confidencialidade com mecanismos mantidos, limite abuso e minimize dados e logs. Não use endereço de rede como identidade.

Compare bibliotecas abertas e soluções nativas, Web e híbridas por interoperabilidade real, portabilidade, licença, manutenção, maturidade, segurança, desempenho medido e operação. Registre alternativa rejeitada e condição de troca. Implemente primeiro regras e estado testáveis, depois adaptadores simulados e reais e, por fim, integração e recuperação. A troca de adaptador NÃO DEVE mudar o domínio.

## 2. Comunicação

- Compare servidor autoritativo (ordem simples, custo e dependência central), pares (caminho direto, malha crescente e disponibilidade de cada nó) e híbrido (sinalização ou retransmissão, infraestrutura adicional). Escolha por confiança, topologia e orçamento medido.
- Distinga descoberta local, como [mDNS](https://www.rfc-editor.org/rfc/rfc6762), de ingresso autenticado. Preveja convite remoto revogável, confirmação do par e recusa explícita de lotação. Teste ingressos simultâneos na última vaga. Para NAT, avalie sinalização, [ICE](https://www.rfc-editor.org/rfc/rfc8445), STUN e [TURN](https://www.rfc-editor.org/rfc/rfc8656), com custo, consentimento e alternativa quando a rota direta falhar.
- Defina entrega, ordem, conflito, descarte de duplicatas ou eventos atrasados, controle de fluxo e ressincronização por instantâneo e deltas. Compare canal direto [WebRTC](https://www.w3.org/TR/webrtc/) e conexão mediada WebSocket protegida. Dados com fusão determinística admitem convergência eventual se o negócio permitir. Operações exclusivas exigem arbitragem consistente.
- Declare quem confirma transições. Se houver migração, estabeleça eleição e mandato, quórum quando necessário, bloqueio do antigo coordenador e recuperação até a última revisão confirmada. Sob partição sem autoridade segura, suspenda escritas conflitantes. Na reconexão, reautentique, confronte revisões e reconcilie antes de retomar. Limite tentativas e informe perda ou indisponibilidade.

## 3. Segunda tela

Para cada participante, defina a projeção permitida por lista positiva **antes** da serialização. Nunca envie visão privada para ocultá-la no receptor. Pareie destino e participante com confirmação, validade curta e revogação. Vincule cada comando ao papel autorizado. Ao trocar, perder ou desconectar o destino, invalide acesso, limpe dados e tela, preserve a principal e impeça reexibição de conteúdo antigo inclusive após expirar o vínculo sem rede.

Compare monitor físico nativo ou [janela adicional](https://www.w3.org/TR/window-management/) por latência e permissão, receptor direto ou protocolo de transmissão por suporte, buffer e sincronismo, e navegador autenticado como alternativa ampla em TV, tablet ou computador compatível. Teste disponibilidade e versão reais. QR ou endereço só inicia pareamento. Ofereça ativação, alternância, recuperação e desconexão dinâmicas sem bloquear desnecessariamente a operação principal.

## 4. Aceite

O responsável DEVE cruzar casos e orçamento do §1 com SO, receptores e hardware previstos. Reproduza concorrência, versões incompatíveis, atraso, perda, duplicação, reordenação, partição, NAT restritivo, troca de rede, queda durante confirmação, coordenador antigo retornando, permissão negada, remoção física, destino trocado e acesso revogado conforme o modo. Registre cenário, carga, amostra, percentis, estado esperado e observado, recuperação e falhas. Reprove vazamento entre participantes, divergência fora do contrato ou capacidade alegada sem evidência. Revalide a matriz a cada mudança pertinente.
