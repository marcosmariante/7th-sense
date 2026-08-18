@echo off
REM Duplo clique aqui. Corre o script PowerShell ao lado, contornando a politica de execucao.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0publicar-no-github.ps1"
