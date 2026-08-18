# 7th Sense - publicar no GitHub
# Faz commit do estado atual, renomeia o ramo para main e cria/envia o repositorio.
# Gerado automaticamente. Podes apagar este ficheiro depois de o correr uma vez.

$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath $PSScriptRoot

function Passo($t) { Write-Host ""; Write-Host "== $t" -ForegroundColor Cyan }

Passo "Pasta do projeto"
Write-Host (Get-Location).Path

if (-not (Test-Path ".git")) {
  Write-Host "ERRO: nao existe repositorio git nesta pasta." -ForegroundColor Red
  Read-Host "Enter para fechar"; exit 1
}

Passo "Identidade do git"
$nome = (git config user.name)
if ([string]::IsNullOrWhiteSpace($nome)) {
  git config user.name "Marcos"
  git config user.email "mariantemarcos@gmail.com"
  Write-Host "configurada: Marcos <mariantemarcos@gmail.com>"
} else {
  Write-Host "ja configurada: $nome"
}

Passo "Commit do estado atual"
git add -A
git -c core.safecrlf=false commit -m "correcoes de Windows no dev server e no build; normalizar finais de linha" 2>&1 | Out-Host
if ($LASTEXITCODE -ne 0) { Write-Host "(nada de novo para commitar - tudo bem)" -ForegroundColor DarkGray }

Passo "Renomear ramo para main"
git branch -M main
git log --oneline -n 5 | Out-Host

Passo "GitHub"
$gh = Get-Command gh -ErrorAction SilentlyContinue
if (-not $gh) {
  Write-Host "O GitHub CLI (gh) nao esta instalado." -ForegroundColor Yellow
  $r = Read-Host "Queres instalar agora com o winget? (s/n)"
  if ($r -eq 's' -or $r -eq 'S' -or $r -eq 'y' -or $r -eq 'Y') {
    winget install --id GitHub.cli -e --accept-source-agreements --accept-package-agreements | Out-Host
    Write-Host ""
    Write-Host "Instalado. FECHA esta janela, abre outra e corre este ficheiro de novo" -ForegroundColor Yellow
    Write-Host "(o PATH so atualiza numa janela nova)." -ForegroundColor Yellow
    Read-Host "Enter para fechar"; exit 0
  } else {
    Write-Host ""
    Write-Host "Sem o gh, faz assim:" -ForegroundColor Yellow
    Write-Host "  1. cria um repositorio vazio em https://github.com/new (sem README, sem .gitignore)"
    Write-Host "  2. corre nesta pasta:"
    Write-Host "     git remote add origin https://github.com/UTILIZADOR/7th-sense.git"
    Write-Host "     git push -u origin main"
    Read-Host "Enter para fechar"; exit 0
  }
}

gh auth status 2>&1 | Out-Host
if ($LASTEXITCODE -ne 0) {
  Passo "Autenticar no GitHub"
  Write-Host "Vai abrir o browser. Escolhe GitHub.com > HTTPS > Login with a web browser."
  gh auth login | Out-Host
  if ($LASTEXITCODE -ne 0) { Write-Host "Autenticacao falhou." -ForegroundColor Red; Read-Host "Enter para fechar"; exit 1 }
}

Passo "Criar e enviar o repositorio"
$vis = Read-Host "Repositorio publico ou privado? (pub/priv, Enter = priv)"
$flag = if ($vis -eq 'pub') { '--public' } else { '--private' }

$temRemote = (git remote) -contains 'origin'
if ($temRemote) {
  Write-Host "Ja existe um remote 'origin' - a enviar para la."
  git push -u origin main | Out-Host
} else {
  gh repo create 7th-sense $flag --source=. --remote=origin --push | Out-Host
}

if ($LASTEXITCODE -eq 0) {
  Passo "Pronto"
  $url = (gh repo view --json url --jq .url) 2>$null
  if ($url) { Write-Host $url -ForegroundColor Green; Start-Process $url }
} else {
  Write-Host "Alguma coisa falhou acima. Copia o texto e mostra-me." -ForegroundColor Red
}

Read-Host "Enter para fechar"
