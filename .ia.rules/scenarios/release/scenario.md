# Cenário Release

Extensão de `../../agents.inc.md` §17; aplicar `MN-2119`, `MN-DENS`, `MN-PRES`, `MN-API`, `MN-DEF`, `MN-OUT`, `MN-CMD`, `MN-VAL` e `MN-REF`. Aplica-se somente a repositório que publique versões; fora desse escopo NÃO DEVE carregar script, comando, workflow ou custo adicional deste cenário.

## 1. Escopo e separação

Release identifica versão de software/framework, commit, tag, asset e registro remoto. `publish`/`publicar` são exclusivos do cenário Publicação de Conteúdo e NUNCA DEVEM acionar, nomear ou especializar release. Toda entrada DEVE delegar ao orquestrador oficial `release` (`shared:lifecycle:release`) e preservar o gatilho e o workflow oficiais. Contrato público, customização e extensão DEVEM usar hooks formais. Hook insuficiente NÃO DEVE justificar fork, edição direta ou fluxo paralelo. A exceção exige autoridade e registro conforme `../governance/official-gap.md` §3.

## 2. Versão e geração

Versão explícita DEVE ser validada e usada sem inferência. Ausente, a inferência DEVE ser determinística, auditável e obedecer evidência ordenada: marcador/tag alcançável → commits posteriores compatíveis com convenção do repositório → manifesto de versão coerente. `feat` incrementa minor, `fix`/`perf` patch e quebra explícita major; pré-release, histórico ambíguo, convenção ausente, tag divergente, candidato existente ou evidência insuficiente DEVEM falhar com confirmação requerida. Algoritmo, entradas, candidato, base e motivo DEVEM constar do metadado do release.

Quando houver `package.json`, o mantenedor DEVE reconciliar os campos públicos afetados em cada mudança de projeto e antes da publicação: versão, nome, descrição, licença, seleção `files`, entradas, dependências e URLs oficiais. Deve confirmar o destino canônico no provedor mesmo com remoto local inalterado, preservar a sucessão comprovada e confrontar tag, pacote efetivo e lockfile aplicável. A projeção distribuída respeita o perfil de destino e os metadados locais do consumidor.

Build DEVE ser determinístico, validar antes/depois, gerar manifestos e notas locais em PT-BR sem dependência externa obrigatória e produzir asset versionado. Manifesto DEVE vincular versão, tag, commit, release anterior, arquivos, hash de notas e asset. Mesmo input e commit DEVEM gerar conteúdo lógico idêntico; relógio, ordem não estável, estado residual e rede NÃO DEVEM alterar o artefato.

O release da Norma DEVE materializar em `./.ia.rules/` versão atual explícita, manifesto completo de arquivos e hashes e projeção rastreável do `package.json`. Sua seleção nasce do manifesto positivo `CT-9` e mantém os perfis e destinos do cenário `scenario.constructor-operation`; path sob `src/`, extensão ou denylist não autorizam publicação. O pacote consumidor DEVE excluir automação interna, experimental ou de desenvolvimento e conservar somente metadados, dependências e scripts públicos normatizados necessários ao consumo. `builder-internal`, entrada não declarada e gerado sem autoridade são proibidos. Validação compara pacote, manifesto, dist, ZIP, update e estado real e rejeita arquivo gerenciado ausente, excedente ou divergente.

### 2.1 Seleção antes da preparação

O orquestrador DEVE resolver o perfil pelo manifesto local antes de alterar a versão. A montagem da Norma, sua matriz de runtimes e seu ZIP são exclusivos de `agentsGovernance.repositoryProfile=canonical-constructor`. No consumidor, `agentsGovernance.release.assets` DEVE listar primeiro o pacote do produto e depois os anexos adicionais. Cada item declara `source` relativo à raiz e `name` simples de publicação, com substituição opcional de `{version}`. Exemplo de item — `{"source":"out/app.zip","name":"app-v{version}.zip"}`. Use entradas prontas do build do produto. A montagem oficial acrescenta notas e documentação. A seleção NÃO DEVE incluir segredos, arquivos da Norma, nomes repetidos ou caminhos externos.

O ensaio e a execução DEVEM conferir a mesma seleção e fontes documentais. O ensaio informa o perfil e as entradas sem executar hooks, escrever, alterar Git ou acessar a rede. Antes do primeiro envio, execute a montagem e os hooks de preparo e verificação. Ausência de contrato, arquivo vazio ou divergência DEVE bloquear. No consumidor, o workflow DEVE publicar os caminhos registrados no manifesto da entrega, preservando o gatilho e o hook de confirmação. A retomada DEVE conferir versão, revisão, seleção e hashes antes de reutilizar a montagem. A confirmação exige a tag no commit publicado e os anexos íntegros do perfil.

### 2.2 Montagem diferida do consumidor

O atualizador DEVE preservar `agentsGovernance.release` local. As opções abaixo estendem §2.1. Só a fase declarada PODE diferir a exigência dos bytes. O ensaio confere declarações, caminhos, colisões e delegação sem carregar código local. Falha de fase DEVE impedir a próxima.

- `versionFiles` lista todos os caminhos alterados, inclusive package.json e locks npm existentes. Em `.ia.rules/hooks/release.js`, use exportações síncronas `exports.projectVersion` e `exports.prepareVersion` com contexto `{event,payload}`. A primeira recebe `payload.version` e DEVE retornar sem efeitos `{files:[{path,sha256}]}` dos bytes futuros. A segunda recebe também `payload.files` e DEVE criar somente o commit local `chore: prepara release v<versão>`. O orquestrador confere revisão, caminhos, hashes, versão e limpeza antes de avançar.
- `assembly: true` exige `exports.assemble` no mesmo hook após o preparo da versão. Use `payload.version`, `payload.commit` e `payload.plan.files` para gerar as entradas de `assets`. A origem PODE usar `.ia.rules/cache/assembly/{commit}/` com a revisão completa. A montagem oficial conserva notas, documentação, manifesto e verificação. Só o orquestrador envia o gatilho.
- `ciAssets` declara os arquivos exclusivos da CI no mesmo formato de `assets`. Exige `publisher`, caminho de script Node versionado. No mesmo job, após obter todos os arquivos, execute uma vez cada comando abaixo com VERSION do gatilho. Nenhum outro passo PODE publicar. A etapa intermediária confere a seleção e chama o script com o caminho de um JSON `{schema,version,commit,trigger,assets,proof}`. Cada anexo contém `name,path,size,sha256`. O script DEVE qualificar a entrega, reutilizar rascunho e uploads íntegros, incluir a linha `proof` no corpo da release, publicar no gatilho e falhar em divergência. A prova vincula a seleção completa à versão e às duas revisões. A CI e o acompanhamento DEVEM confrontar prova, tag e anexos com o provedor.

```sh
node .ia.rules/core/runtime/scripts/repo-tools.js agent:release "$VERSION"
node .ia.rules/scenarios/release/scripts/release-hooks.js publisher "$VERSION"
node .ia.rules/scenarios/release/scripts/release-hooks.js published "$VERSION"
```

## 3. Fluxo, rastreabilidade e hooks

Toda release DEVE anexar ZIP próprio da versão com seleção exclusiva da documentação e do RCF correspondentes à revisão publicada. Gere o ZIP inclusive se o conteúdo repetir integralmente o anterior, além do pacote do produto e das notas. Identifique versão, revisão, seleção e hash. Valide o conteúdo antes da publicação e confira o anexo remoto após o upload. Uma retomada DEVE reconhecer o anexo íntegro da mesma versão e detectar conteúdo divergente. O número de ZIPs por release independe dos estados distintos do portal.

Fluxo: validar versão/estado → hook `prepare` → build/notas/metadados → hook `verify` → tag → publicar asset/release como `latest` → hook `published` → commit `release:`. Falha DEVE impedir etapa dependente e manter vínculo auditável; tag/asset/release órfão DEVE ser detectado antes de nova execução. `latest` DEVE apontar somente ao release publicado mais recente; releases anteriores DEVEM preservar tag histórica.

Antes do build, cada FT concluída correlacionada a issue em desenvolvimento DEVE receber `release=<versao>`; notas e manifesto DEVEM listar todas as identidades correlacionadas. Após publicar como `latest` e antes do commit `release:`, o workflow DEVE comentar versão e FT, marcar `agents:fixed` e fechar cada issue dessa versão, sem atingir issue de outra versão. Falha parcial bloqueia a finalização e retomada idempotente completa somente os efeitos ausentes.

Se manifesto/pacote expuser `agent:release:publish <versão>` ou alias declarado, o comando DEVE exigir versão explícita, branch de desenvolvimento e worktree limpo; DEVE preparar manifesto e artefato em commits isolados, criar commit exclusivo do gatilho `release`, enviá-lo ao remoto, aguardar workflow, comprovar tag/release e confirmar convergência na primária. `--dry-run` NÃO DEVE escrever, commitar, enviar ou acessar GitHub; `--no-watch` PODE encerrar após o envio do gatilho com estado pendente explícito. Alteração, tag ou metadado preexistente DEVE bloquear sem sobrescrita. Gatilho preexistente da mesma versão DEVE ser reutilizado idempotentemente; gatilho divergente só PODE ser substituído quando a tag da versão nele registrada comprovar publicação concluída, enquanto versão sem tag permanece conflito bloqueante. Falha anterior a tag/release PODE retomar somente versão com commit preparatorio reconhecido; deve reconstruir, revalidar e nunca reaproveitar estado parcial.

Gatilho automático, quando adotado, DEVE chamar-se `release` no root, aceitar extensão somente se o RCF autorizar, conter versão explícita validável, ser o único arquivo adicionado no commit e ser removido pelo commit `release:`. `agent:release:trigger` cria esse sinalizador; `agent:release` constrói o release local. Hook local opcional reside fora dos arquivos gerenciados, recebe evento/payload JSON, retorna efeito explícito e NÃO DEVE alterar versão, tag, asset ou metadado sem contrato declarado.

## 4. Segurança, compatibilidade e validação

Segredo NÃO DEVE aparecer em log, metadado ou asset. Git/rede DEVEM ter timeout, retry somente idempotente e confirmação para ação destrutiva. Migração de nomenclatura DEVE manter rastreabilidade; compatibilidade que permita `publish` significar release é vedada. Validar versão, tag inexistente, manifesto, ZIP, hashes, notas, hooks, limpeza do gatilho, commit `release:`, associação commit-tag-asset-release e atualização de `latest`.
