@echo off
title Servidor do Controle de Envios
cd /d "%~dp0.."
node server.js
if errorlevel 1 pause
