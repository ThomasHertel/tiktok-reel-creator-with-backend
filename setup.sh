#!/bin/bash

# TikTok Reel Creator - Setup Script
# Automatische Installation und Konfiguration

echo "🎬 TikTok Reel Creator - Setup wird gestartet..."
echo "================================================"

# Check Node.js version
echo "📋 Prüfe Node.js Installation..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js ist nicht installiert!"
    echo "Bitte installieren Sie Node.js 18+ von https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js Version $NODE_VERSION ist zu alt!"
    echo "Bitte aktualisieren Sie auf Node.js 18+ von https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js $(node --version) gefunden"

# Check npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm ist nicht installiert!"
    exit 1
fi

echo "✅ npm $(npm --version) gefunden"

# Install dependencies
echo ""
echo "📦 Installiere Dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Fehler bei der Installation der Dependencies!"
    exit 1
fi

echo "✅ Dependencies erfolgreich installiert"

# Run type check
echo ""
echo "🔍 Führe TypeScript Type-Check durch..."
npm run type-check

if [ $? -ne 0 ]; then
    echo "❌ TypeScript Fehler gefunden!"
    echo "Bitte prüfen Sie die Ausgabe oben."
    exit 1
fi

echo "✅ TypeScript Check erfolgreich"

# Test build
echo ""
echo "🏗️ Teste Production Build..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build-Fehler!"
    echo "Bitte prüfen Sie die Ausgabe oben."
    exit 1
fi

echo "✅ Production Build erfolgreich"

# Cleanup build files
rm -rf dist

echo ""
echo "🎉 Setup erfolgreich abgeschlossen!"
echo "================================================"
echo ""
echo "📚 Verfügbare Commands:"
echo "  npm run dev      - Development Server starten"
echo "  npm run build    - Production Build"
echo "  npm run preview  - Build Vorschau"
echo "  npm run lint     - Code-Qualität prüfen"
echo "  npm run format   - Code formatieren"
echo ""
echo "🚀 Starten Sie den Development Server mit:"
echo "  npm run dev"
echo ""
echo "📖 Dokumentation: README.md"
echo "🌐 Browser: http://localhost:3000"
echo ""
echo "Viel Erfolg beim Erstellen Ihrer TikTok Reels! 🎬✨"
